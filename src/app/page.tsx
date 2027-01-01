"use client";

import {
  type CSSProperties,
  type KeyboardEvent as ReactKeyboardEvent,
  type PointerEvent as ReactPointerEvent,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  AlertCircle,
  Check,
  CheckCircle2,
  ClipboardCheck,
  Copy,
  Edit3,
  EyeOff,
  FileText,
  Filter,
  GripVertical,
  Languages,
  Loader2,
  MessageSquareQuote,
  PanelLeft,
  RotateCcw,
  ShieldCheck,
  Square,
  Waves,
  X,
  Zap,
} from "lucide-react";
import { AlertsBanner, splitComplexityItems } from "@/components/AlertsBanner";
import { AuthHeaderControls } from "@/components/AuthHeaderControls";
import { BucketSorter } from "@/components/BucketSorter";
import { ConfirmSignInModal } from "@/components/ConfirmSignInModal";
import { EditableBriefView } from "@/components/EditableBriefView";
import { InputPanel } from "@/components/InputPanel";
import { LeftSidebar } from "@/components/LeftSidebar";
import {
  type ReadinessBreakdown,
  ReadinessMeter,
} from "@/components/ReadinessMeter";
import { SmartQuestionBuilder } from "@/components/SmartQuestionBuilder";
import { DEMO_PRESETS } from "@/data/demoPresets";
import { useAuditHistory } from "@/hooks/useAuditHistory";
import { useBriefWorkspace } from "@/hooks/useBriefWorkspace";
import { redactPII, type PiiMatchedValue } from "@/lib/piiRedactor";
import type { BriefAuditResponse, DraftBrief } from "@/lib/schema";

type DeepDiveSector =
  | "hidden_complexity"
  | "scope_breakdown"
  | "deliverables"
  | "client_reply";

interface SectorMeta {
  id: DeepDiveSector;
  title: string;
  shortLabel: string;
  subtitle: string;
  badgeText: string;
  Icon: typeof Waves;
  quadrantClasses: string;
  activeRingClass: string;
  activeBgClass: string;
  iconClass: string;
  activeIconClass: string;
  accentBarClass: string;
  openPillClass: string;
  badgeActiveClass: string;
  badgeClassOverride?: string;
}

const DEFAULT_LEFT_WIDTH = 35;
const MIN_LEFT_WIDTH = 26;
const MAX_LEFT_WIDTH = 48;

const SECTOR_ORDER: ReadonlyArray<DeepDiveSector> = [
  "hidden_complexity",
  "scope_breakdown",
  "deliverables",
  "client_reply",
];

const DRAFT_BRIEF_KEYS: ReadonlyArray<keyof DraftBrief> = [
  "projectGoal",
  "pagesOrScreens",
  "coreFeatures",
  "contentOwnership",
  "deadline",
  "budget",
  "definitionOfDone",
];

const HERO_BACKDROP_STYLE: CSSProperties = {
  backgroundImage:
    "radial-gradient(circle at 50% -10%, rgba(13, 115, 119, 0.08), transparent 55%), radial-gradient(#cbd5e1 1px, transparent 1px)",
  backgroundSize: "100% 100%, 24px 24px",
};

function getDefaultSummary(audit: BriefAuditResponse): string {
  if (audit.translatedSummary?.trim()) {
    return audit.translatedSummary.trim();
  }
  return audit.draftBrief.projectGoal.trim();
}

export default function HomePage() {
  const {
    rawInput,
    setRawInput,
    auditData,
    isLoading,
    error,
    readiness,
    runAudit,
    loadAudit,
    updateDraftBriefField,
    updateChecklistItem,
    toggleChecklistStatus,
    toggleQuestionSelection,
    resetWorkspace,
  } = useBriefWorkspace();

  const {
    isAuthConfigured,
    authReady,
    user,
    isSigningOut,
    historyItems,
    historyLoading,
    historyLoadingMore,
    historyError,
    hasMore,
    openingItemId,
    activeRecordId,
    saveStatus,
    fetchHistory,
    createSavedAudit,
    scheduleAutosave,
    retryLastSave,
    detachActiveRecord,
    loadHistoryItem,
    deleteHistoryItem,
    signInWithGoogle,
    signOut,
  } = useAuditHistory();

  // Lifted PII toggle so switching Hero <-> Audited views never resets the choice.
  const [hidePII, setHidePII] = useState<boolean>(false);
  const [isEditingInput, setIsEditingInput] = useState<boolean>(false);
  const [lastAuditPiiCount, setLastAuditPiiCount] = useState<number>(0);
  const [activeSector, setActiveSector] =
    useState<DeepDiveSector>("hidden_complexity");
  const [stageVisible, setStageVisible] = useState<boolean>(true);
  const [leftWidthPercent, setLeftWidthPercent] =
    useState<number>(DEFAULT_LEFT_WIDTH);
  const [isDragging, setIsDragging] = useState<boolean>(false);

  // Left sidebar & sign-in confirmation modal state
  const [isSidebarOpen, setIsSidebarOpen] = useState<boolean>(false);
  const [isConfirmSignInOpen, setIsConfirmSignInOpen] = useState<boolean>(false);

  // Editable Brief Summary Card state (seeded ONLY when auditSessionToken changes)
  const [auditSessionToken, setAuditSessionToken] = useState<number>(0);
  const [summaryDraft, setSummaryDraft] = useState<string>("");
  const [isEditingSummary, setIsEditingSummary] = useState<boolean>(false);
  const [summaryCopied, setSummaryCopied] = useState<boolean>(false);

  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const splitContainerRef = useRef<HTMLDivElement | null>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const summaryCopyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const prevLoadingRef = useRef<boolean>(isLoading);
  const pendingSummarySeedRef = useRef<string | null>(null);
  const seededTokenRef = useRef<number>(0);
  const sessionRedactionMatchesRef = useRef<PiiMatchedValue[]>([]);
  const sectorButtonRefs = useRef<
    Partial<Record<DeepDiveSector, HTMLButtonElement | null>>
  >({});

  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) {
        clearTimeout(toastTimerRef.current);
      }
      if (summaryCopyTimerRef.current !== null) {
        clearTimeout(summaryCopyTimerRef.current);
      }
    };
  }, []);

  const isNonEnglish =
    auditData !== null &&
    auditData.detectedLanguage.trim().toLowerCase() !== "english" &&
    Boolean(auditData.translatedSummary?.trim());

  const originalSummary = useMemo(() => {
    if (!auditData) return "";
    return getDefaultSummary(auditData);
  }, [auditData]);

  // Seed editable summary ONLY when a brand-new audit arrives or a saved history item is loaded.
  useEffect(() => {
    if (auditSessionToken === 0) {
      seededTokenRef.current = 0;
      return;
    }

    const seed = pendingSummarySeedRef.current ?? originalSummary;
    pendingSummarySeedRef.current = null;
    seededTokenRef.current = auditSessionToken;
    setSummaryDraft(seed);
    setIsEditingSummary(false);
    setSummaryCopied(false);
    // Intentionally depend ONLY on auditSessionToken so brief/checklist/question edits never overwrite summaryDraft.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [auditSessionToken]);

  // Automatically return to State B when an audit completes.
  useEffect(() => {
    if (prevLoadingRef.current && !isLoading && auditData) {
      setIsEditingInput(false);
    }
    if (!auditData) {
      setIsEditingInput(false);
    }
    prevLoadingRef.current = isLoading;
  }, [isLoading, auditData]);

  // Debounced autosave when signed in and editing an active audit session.
  useEffect(() => {
    if (!user || !auditData || auditSessionToken === 0) {
      return;
    }
    if (seededTokenRef.current !== auditSessionToken) {
      return;
    }

    const liveMatches = redactPII(rawInput).matchedValues;
    const combinedMatches = [
      ...sessionRedactionMatchesRef.current,
      ...liveMatches,
    ];

    scheduleAutosave(
      {
        message: rawInput,
        summary: summaryDraft,
        audit: auditData,
      },
      combinedMatches
    );
  }, [
    user,
    auditData,
    summaryDraft,
    rawInput,
    auditSessionToken,
    scheduleAutosave,
  ]);

  const isSummaryEdited = summaryDraft.trim() !== originalSummary.trim();

  const handleSelectSector = useCallback(
    (nextSector: DeepDiveSector) => {
      if (nextSector === activeSector) return;
      setStageVisible(false);
      setActiveSector(nextSector);
      requestAnimationFrame(() => {
        setStageVisible(true);
      });
    },
    [activeSector]
  );

  const handleSectorKeyDown = (
    event: ReactKeyboardEvent<HTMLButtonElement>,
    currentIndex: number
  ) => {
    let nextIndex = currentIndex;
    if (event.key === "ArrowRight") {
      nextIndex = (currentIndex + 1) % SECTOR_ORDER.length;
    } else if (event.key === "ArrowLeft") {
      nextIndex =
        (currentIndex - 1 + SECTOR_ORDER.length) % SECTOR_ORDER.length;
    } else if (event.key === "ArrowDown") {
      nextIndex = (currentIndex + 2) % SECTOR_ORDER.length;
    } else if (event.key === "ArrowUp") {
      nextIndex = (currentIndex - 2 + SECTOR_ORDER.length) % SECTOR_ORDER.length;
    } else {
      return;
    }

    event.preventDefault();
    const targetSector = SECTOR_ORDER[nextIndex];
    if (targetSector) {
      handleSelectSector(targetSector);
      sectorButtonRefs.current[targetSector]?.focus();
    }
  };

  // Desktop split-pane pointer drag handler.
  useEffect(() => {
    if (!isDragging) return;

    const handlePointerMove = (event: PointerEvent) => {
      const container = splitContainerRef.current;
      if (!container) return;
      const rect = container.getBoundingClientRect();
      if (rect.width <= 0) return;

      const rawPercent = ((event.clientX - rect.left) / rect.width) * 100;
      const clamped = Math.min(
        MAX_LEFT_WIDTH,
        Math.max(MIN_LEFT_WIDTH, rawPercent)
      );
      setLeftWidthPercent(clamped);
    };

    const handlePointerUp = () => {
      setIsDragging(false);
    };

    window.addEventListener("pointermove", handlePointerMove);
    window.addEventListener("pointerup", handlePointerUp);

    return () => {
      window.removeEventListener("pointermove", handlePointerMove);
      window.removeEventListener("pointerup", handlePointerUp);
    };
  }, [isDragging]);

  const handleDividerPointerDown = (
    event: ReactPointerEvent<HTMLDivElement>
  ) => {
    event.preventDefault();
    setIsDragging(true);
  };

  const showToast = useCallback((message: string) => {
    setToastMessage(message);
    if (toastTimerRef.current !== null) {
      clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = setTimeout(() => {
      setToastMessage(null);
      toastTimerRef.current = null;
    }, 2800);
  }, []);

  const dismissToast = useCallback(() => {
    if (toastTimerRef.current !== null) {
      clearTimeout(toastTimerRef.current);
      toastTimerRef.current = null;
    }
    setToastMessage(null);
  }, []);

  const handleCopySummary = async () => {
    const textToCopy = summaryDraft.trim() || originalSummary;
    if (!textToCopy) return;

    try {
      await navigator.clipboard.writeText(textToCopy);
    } catch {
      const fallback = document.createElement("textarea");
      fallback.value = textToCopy;
      fallback.style.position = "fixed";
      fallback.style.opacity = "0";
      document.body.appendChild(fallback);
      fallback.select();
      document.execCommand("copy");
      document.body.removeChild(fallback);
    }

    setSummaryCopied(true);
    showToast("Brief summary copied to clipboard.");

    if (summaryCopyTimerRef.current !== null) {
      clearTimeout(summaryCopyTimerRef.current);
    }
    summaryCopyTimerRef.current = setTimeout(() => {
      setSummaryCopied(false);
    }, 2000);
  };

  // Single audit submission helper used by Submit AND both Retry Audit buttons.
  const handleSubmitAudit = useCallback(async () => {
    const analysis = redactPII(rawInput);
    const scrubbedCount = hidePII ? analysis.maskedCount : 0;
    const textToAudit = hidePII ? analysis.redactedText : rawInput;

    setLastAuditPiiCount(scrubbedCount);
    sessionRedactionMatchesRef.current = analysis.matchedValues;

    const result = await runAudit(textToAudit);
    if (!result) {
      return;
    }

    const initialSummary = getDefaultSummary(result);
    pendingSummarySeedRef.current = initialSummary;
    setIsEditingInput(false);
    setActiveSector("hidden_complexity");
    setAuditSessionToken((prev) => prev + 1);

    if (user) {
      await createSavedAudit(
        {
          message: rawInput,
          summary: initialSummary,
          audit: result,
        },
        analysis.matchedValues
      );
    }
  }, [createSavedAudit, hidePII, rawInput, runAudit, user]);

  const handleReset = useCallback(() => {
    void detachActiveRecord();
    resetWorkspace();
    setIsEditingInput(false);
    setLastAuditPiiCount(0);
    setActiveSector("hidden_complexity");
    setLeftWidthPercent(DEFAULT_LEFT_WIDTH);
    pendingSummarySeedRef.current = null;
    seededTokenRef.current = 0;
    sessionRedactionMatchesRef.current = [];
    setAuditSessionToken(0);
    setSummaryDraft("");
    setIsEditingSummary(false);
    setSummaryCopied(false);
  }, [detachActiveRecord, resetWorkspace]);

  const handleOpenSidebar = useCallback(() => {
    setIsSidebarOpen(true);
    if (user) {
      void fetchHistory({ reset: true });
    }
  }, [fetchHistory, user]);

  const handleToggleSidebar = useCallback(() => {
    setIsSidebarOpen((prev) => {
      const next = !prev;
      if (next && user) {
        void fetchHistory({ reset: true });
      }
      return next;
    });
  }, [fetchHistory, user]);

  const handleCloseSidebar = useCallback(() => {
    setIsSidebarOpen(false);
  }, []);

  const handleNewAudit = useCallback(() => {
    handleReset();
    setIsSidebarOpen(false);
  }, [handleReset]);

  const handleSelectSamplePreset = useCallback(
    (presetText: string) => {
      void detachActiveRecord();
      resetWorkspace();
      setRawInput(presetText);
      setIsEditingInput(false);
      setLastAuditPiiCount(0);
      setActiveSector("hidden_complexity");
      setLeftWidthPercent(DEFAULT_LEFT_WIDTH);
      pendingSummarySeedRef.current = null;
      seededTokenRef.current = 0;
      sessionRedactionMatchesRef.current = [];
      setAuditSessionToken(0);
      setSummaryDraft("");
      setIsEditingSummary(false);
      setSummaryCopied(false);
      setIsSidebarOpen(false);
    },
    [detachActiveRecord, resetWorkspace, setRawInput]
  );

  const handleSelectHistoryItem = useCallback(
    async (id: string) => {
      const detail = await loadHistoryItem(id);
      if (!detail) {
        return;
      }

      const seedSummary =
        detail.summary.trim().length > 0
          ? detail.summary
          : getDefaultSummary(detail.audit);

      pendingSummarySeedRef.current = seedSummary;
      sessionRedactionMatchesRef.current = [];
      setLastAuditPiiCount(0);
      setIsEditingInput(false);
      setActiveSector("hidden_complexity");
      loadAudit({ message: detail.message, audit: detail.audit });
      setAuditSessionToken((prev) => prev + 1);
      setIsSidebarOpen(false);
    },
    [loadAudit, loadHistoryItem]
  );

  const handleDeleteHistoryItem = useCallback(
    async (id: string): Promise<boolean> => {
      const deletedActive = activeRecordId === id;
      const ok = await deleteHistoryItem(id);
      if (ok && deletedActive) {
        resetWorkspace();
        pendingSummarySeedRef.current = null;
        seededTokenRef.current = 0;
        sessionRedactionMatchesRef.current = [];
        setAuditSessionToken(0);
        setSummaryDraft("");
        setIsEditingSummary(false);
        setSummaryCopied(false);
        setLastAuditPiiCount(0);
        setIsEditingInput(false);
      }
      if (ok) {
        showToast("Saved audit deleted.");
      }
      return ok;
    },
    [activeRecordId, deleteHistoryItem, resetWorkspace, showToast]
  );

  const handleSignInClick = useCallback(() => {
    if (auditData) {
      setIsConfirmSignInOpen(true);
      return;
    }
    void signInWithGoogle();
  }, [auditData, signInWithGoogle]);

  const handleConfirmSignIn = useCallback(() => {
    setIsConfirmSignInOpen(false);
    void signInWithGoogle();
  }, [signInWithGoogle]);

  const handleSignOutClick = useCallback(async () => {
    setIsSidebarOpen(false);
    await signOut();
    resetWorkspace();
    setIsEditingInput(false);
    setLastAuditPiiCount(0);
    setActiveSector("hidden_complexity");
    pendingSummarySeedRef.current = null;
    seededTokenRef.current = 0;
    sessionRedactionMatchesRef.current = [];
    setAuditSessionToken(0);
    setSummaryDraft("");
    setIsEditingSummary(false);
    setSummaryCopied(false);
  }, [resetWorkspace, signOut]);

  const readinessBreakdown = useMemo<ReadinessBreakdown | undefined>(() => {
    if (!auditData) return undefined;
    const lockedFields = DRAFT_BRIEF_KEYS.filter(
      (key) => auditData.draftBrief[key].trim().toLowerCase() === "to be confirmed"
    ).length;

    return {
      lockedFields,
      unclearCount: auditData.unclear.length,
      conflictCount: auditData.conflicts.length,
      icebergCount: auditData.icebergWarnings.length,
    };
  }, [auditData]);

  const totalIcebergTasks = useMemo(() => {
    if (!auditData) return 0;
    return auditData.icebergWarnings.reduce((sum, warning) => {
      const count = splitComplexityItems(warning.hiddenComplexity).length;
      return sum + (count > 0 ? count : 1);
    }, 0);
  }, [auditData]);

  const sectors = useMemo<SectorMeta[]>(() => {
    if (!auditData) return [];

    const trapCount = auditData.icebergWarnings.length;
    const scopeTotal =
      auditData.confirmed.length +
      auditData.unclear.length +
      auditData.missing.length;
    const resolvedBrief = readiness?.resolvedCount ?? 0;
    const confirmedDeliverables = auditData.deliverablesChecklist.filter(
      (item) => item.status === "Confirmed"
    ).length;
    const totalDeliverables = auditData.deliverablesChecklist.length;
    const totalQuestions = auditData.questions.length;
    const selectedQuestions = auditData.questions.filter(
      (q) => q.selected
    ).length;
    const lockedFields = readinessBreakdown?.lockedFields ?? 0;
    const isScopeClean =
      auditData.unclear.length === 0 &&
      auditData.missing.length === 0 &&
      auditData.confirmed.length > 0;

    return [
      {
        id: "hidden_complexity",
        title: "Hidden Complexity",
        shortLabel: "Icebergs",
        subtitle: "Surface vs. hidden build scope",
        badgeText:
          trapCount > 0
            ? `${trapCount} ${trapCount === 1 ? "trap" : "traps"} · ${totalIcebergTasks} tasks`
            : "0 traps · Clear",
        badgeClassOverride:
          trapCount === 0
            ? "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-600/20"
            : undefined,
        Icon: Waves,
        quadrantClasses:
          "rounded-2xl sm:rounded-tl-[100px] sm:rounded-tr-2xl sm:rounded-bl-2xl sm:rounded-br-3xl sm:pl-9 sm:pr-14 sm:pt-7 sm:pb-6",
        activeRingClass: "ring-2 ring-sky-600/70 shadow-md shadow-sky-900/10",
        activeBgClass: "bg-sky-50/70",
        iconClass: "bg-sky-50 text-sky-700 ring-1 ring-sky-200/80",
        activeIconClass: "bg-[#14213D] text-sky-200 shadow-sm",
        accentBarClass: "bg-gradient-to-r from-sky-500 to-[#14213D]",
        openPillClass: "bg-sky-100 text-sky-900",
        badgeActiveClass: "bg-white text-sky-900 ring-1 ring-sky-200",
      },
      {
        id: "scope_breakdown",
        title: "Scope Breakdown",
        shortLabel: "3 Buckets",
        subtitle: "Confirmed, unclear & missing",
        badgeText: isScopeClean
          ? `${auditData.confirmed.length} verified · Clear`
          : `${scopeTotal} claims`,
        badgeClassOverride: isScopeClean
          ? "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-600/20"
          : undefined,
        Icon: Filter,
        quadrantClasses:
          "rounded-2xl sm:rounded-tr-[100px] sm:rounded-tl-2xl sm:rounded-br-2xl sm:rounded-bl-3xl sm:pl-14 sm:pr-9 sm:pt-7 sm:pb-6",
        activeRingClass:
          "ring-2 ring-emerald-600/70 shadow-md shadow-emerald-900/10",
        activeBgClass: "bg-emerald-50/60",
        iconClass: "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200/80",
        activeIconClass: "bg-emerald-600 text-white shadow-sm",
        accentBarClass:
          "bg-gradient-to-r from-emerald-500 via-amber-400 to-rose-500",
        openPillClass: "bg-emerald-100 text-emerald-900",
        badgeActiveClass: "bg-white text-emerald-800 ring-1 ring-emerald-200",
      },
      {
        id: "deliverables",
        title: "Project Brief & Deliverables",
        shortLabel: "Brief",
        subtitle: "7-field brief & sign-off checklist",
        badgeText:
          lockedFields === 0
            ? "7/7 brief · All unlocked"
            : `${resolvedBrief}/7 brief · ${confirmedDeliverables}/${totalDeliverables} tasks`,
        badgeClassOverride:
          lockedFields === 0
            ? "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-600/20"
            : undefined,
        Icon: ClipboardCheck,
        quadrantClasses:
          "rounded-2xl sm:rounded-bl-[100px] sm:rounded-tl-2xl sm:rounded-br-2xl sm:rounded-tr-3xl sm:pl-9 sm:pr-14 sm:pt-6 sm:pb-7",
        activeRingClass:
          "ring-2 ring-indigo-600/60 shadow-md shadow-indigo-900/10",
        activeBgClass: "bg-indigo-50/50",
        iconClass: "bg-indigo-50 text-[#14213D] ring-1 ring-indigo-200/80",
        activeIconClass: "bg-[#14213D] text-white shadow-sm",
        accentBarClass: "bg-gradient-to-r from-[#14213D] to-indigo-500",
        openPillClass: "bg-indigo-100 text-[#14213D]",
        badgeActiveClass: "bg-white text-[#14213D] ring-1 ring-indigo-200",
      },
      {
        id: "client_reply",
        title: "Client Reply & Questions",
        shortLabel: "Reply",
        subtitle: "Zero-leak WhatsApp / Email reply",
        badgeText:
          totalQuestions === 0
            ? "All clear"
            : `${selectedQuestions} selected`,
        badgeClassOverride:
          totalQuestions === 0
            ? "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-600/20"
            : selectedQuestions === 0
              ? "bg-amber-50 text-amber-800 ring-1 ring-amber-500/25"
              : undefined,
        Icon: MessageSquareQuote,
        quadrantClasses:
          "rounded-2xl sm:rounded-br-[100px] sm:rounded-tr-2xl sm:rounded-bl-2xl sm:rounded-tl-3xl sm:pl-14 sm:pr-9 sm:pt-6 sm:pb-7",
        activeRingClass:
          "ring-2 ring-[#0D7377]/80 shadow-md shadow-[#0D7377]/15",
        activeBgClass: "bg-[#0D7377]/[0.06]",
        iconClass: "bg-[#0D7377]/10 text-[#0D7377] ring-1 ring-[#0D7377]/20",
        activeIconClass: "bg-[#0D7377] text-white shadow-sm",
        accentBarClass: "bg-gradient-to-r from-[#0D7377] to-emerald-500",
        openPillClass: "bg-[#0D7377]/15 text-[#0D7377]",
        badgeActiveClass: "bg-white text-[#0D7377] ring-1 ring-[#0D7377]/25",
      },
    ];
  }, [auditData, readiness, readinessBreakdown, totalIcebergTasks]);

  const activeSectorMeta =
    sectors.find((sector) => sector.id === activeSector) ?? sectors[0];

  const showResetButton = Boolean(auditData) || rawInput.length > 0;
  const showStateA = !isLoading && (!auditData || isEditingInput);
  const showStateB =
    !isLoading && auditData !== null && readiness !== null && !isEditingInput;

  const splitStyle = {
    "--left-pane": `${leftWidthPercent}%`,
  } as CSSProperties;

  return (
    <div
      className={`min-h-screen overflow-x-clip bg-[#F8FAFC] text-slate-900 ${
        isAuthConfigured ? "md:pl-16" : ""
      }`}
      style={showStateA ? HERO_BACKDROP_STYLE : undefined}
    >
      <header className="sticky top-0 z-30 border-b border-white/10 bg-[#14213D] text-white shadow-sm">
        <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:px-8">
          <div className="flex min-w-0 flex-wrap items-center gap-2.5 sm:gap-3">
            {isAuthConfigured && (
              <button
                type="button"
                aria-label="Toggle navigation sidebar"
                aria-expanded={isSidebarOpen}
                onClick={handleToggleSidebar}
                className="relative inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/10 text-slate-100 ring-1 ring-white/15 transition-colors hover:bg-white/20 hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-300 md:hidden"
              >
                <PanelLeft className="h-[18px] w-[18px]" />
                {user && saveStatus === "error" && (
                  <span
                    aria-hidden="true"
                    className="absolute -right-0.5 -top-0.5 flex h-2.5 w-2.5"
                  >
                    <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-rose-400 opacity-80" />
                    <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-rose-500 ring-2 ring-[#14213D]" />
                  </span>
                )}
              </button>
            )}

            <div className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#0D7377] text-white shadow-sm ring-1 ring-white/15">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div className="flex items-baseline gap-2">
              <span className="text-lg font-bold tracking-tight text-white">
                BriefReady
              </span>
              <span className="inline-flex items-center rounded-full bg-white/10 px-2.5 py-0.5 text-[11px] font-medium text-slate-200 ring-1 ring-white/15">
                Team FourmulaX
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-end gap-2">
            {!user && (
              <div className="inline-flex items-center gap-2 rounded-full bg-emerald-500/10 px-3 py-1.5 text-xs font-medium text-emerald-200 ring-1 ring-emerald-400/25">
                <span className="relative flex h-2 w-2 shrink-0">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
                  <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-400" />
                </span>
                <span className="whitespace-nowrap">
                  Guest — nothing saved
                </span>
              </div>
            )}

            {showResetButton && (
              <button
                type="button"
                onClick={handleReset}
                className="inline-flex items-center gap-1.5 rounded-xl bg-white/10 px-3 py-1.5 text-xs font-semibold text-white ring-1 ring-white/15 transition-all duration-200 hover:bg-white/20"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Reset Workspace
              </button>
            )}

            <AuthHeaderControls
              isAuthConfigured={isAuthConfigured}
              authReady={authReady}
              user={user}
              onSignInClick={handleSignInClick}
            />
          </div>
        </div>
      </header>

      {/* INTERFACE 1: Pre-Audit Homepage Overhaul (State A) */}
      {showStateA && (
        <main className="mx-auto max-w-5xl px-4 pb-14 pt-8 sm:px-6 sm:pb-16 sm:pt-12">
          <div className="text-center">
            <span className="inline-flex items-center gap-2 rounded-full bg-white px-3.5 py-1 text-xs font-semibold text-[#14213D] shadow-sm ring-1 ring-slate-200/90">
              <span className="h-1.5 w-1.5 rounded-full bg-[#0D7377]" />
              AI Project Brief Auditor &middot; Zero Silent Assumptions
            </span>

            <h1 className="mx-auto mt-4 max-w-3xl text-3xl font-bold leading-[1.1] tracking-tight text-[#14213D] sm:text-5xl">
              Turn vague client messages into{" "}
              <span className="text-[#0D7377]">quote-verified briefs.</span>
            </h1>

            <p className="mx-auto mt-3 max-w-2xl text-base leading-relaxed text-slate-600 sm:text-lg">
              Paste any raw WhatsApp chat, email, or Hinglish note to catch scope contradictions, hidden complexity, and missing decisions before you quote.
            </p>
          </div>

          {error && (
            <div
              role="alert"
              className="mx-auto mt-6 flex max-w-4xl flex-wrap items-center justify-between gap-3 rounded-xl border-l-[3px] border-l-rose-500 bg-rose-50/90 p-4 text-sm text-rose-900 ring-1 ring-rose-200/80"
            >
              <div className="flex min-w-0 items-start gap-2.5">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
                <p className="font-medium">{error}</p>
              </div>
              <button
                type="button"
                onClick={() => {
                  void handleSubmitAudit();
                }}
                className="shrink-0 rounded-lg bg-white px-3 py-1.5 text-xs font-semibold text-rose-700 ring-1 ring-rose-200 transition-colors hover:bg-rose-100"
              >
                Retry Audit
              </button>
            </div>
          )}

          <div className="mt-7">
            <InputPanel
              variant="hero"
              rawInput={rawInput}
              setRawInput={setRawInput}
              auditData={auditData}
              isLoading={isLoading}
              hidePII={hidePII}
              setHidePII={setHidePII}
              lastAuditPiiCount={lastAuditPiiCount}
              onAuditSubmit={setLastAuditPiiCount}
              onRunAudit={() => {
                void handleSubmitAudit();
              }}
              onReset={handleReset}
              onBackToResults={
                auditData ? () => setIsEditingInput(false) : undefined
              }
              presets={DEMO_PRESETS}
              isSignedIn={Boolean(user)}
            />
          </div>

          {/* 4-Card Visual Feature Bento Showcase */}
          <section
            aria-label="Key capabilities"
            className="mx-auto mt-10 grid max-w-5xl grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4"
          >
            {/* Card 1: Live Readiness Score */}
            <div className="flex flex-col justify-between rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-200/80">
              <div className="rounded-xl bg-slate-50/90 p-3 ring-1 ring-slate-100">
                <div className="flex items-center justify-between text-xs font-bold tabular-nums">
                  <span className="text-rose-600">31%</span>
                  <span className="text-slate-400">&rarr;</span>
                  <span className="text-emerald-600">85%</span>
                </div>
                <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-200/80">
                  <div className="h-full w-[85%] rounded-full bg-gradient-to-r from-rose-500 via-amber-400 to-emerald-500" />
                </div>
                <div className="mt-2 flex items-center justify-between text-[10px] font-medium text-slate-400">
                  <span>Risky</span>
                  <span className="font-semibold text-emerald-700">
                    Safe to kick off
                  </span>
                </div>
              </div>
              <div className="mt-3.5">
                <h2 className="text-sm font-bold tracking-tight text-[#14213D]">
                  Live Readiness Score
                </h2>
                <p className="mt-1 text-xs leading-relaxed text-slate-500">
                  Updates live as you unlock fields.
                </p>
              </div>
            </div>

            {/* Card 2: Conflict & Iceberg Traps */}
            <div className="flex flex-col justify-between rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-200/80">
              <div className="flex flex-col items-center justify-center gap-1.5 rounded-xl bg-slate-50/90 p-3 ring-1 ring-slate-100">
                <div className="flex w-full items-center justify-between gap-1">
                  <span className="truncate rounded-md bg-white px-2 py-1 text-[10px] font-semibold text-slate-700 ring-1 ring-slate-200">
                    &ldquo;3-page site&rdquo;
                  </span>
                  <Zap className="h-3.5 w-3.5 shrink-0 text-rose-500" />
                  <span className="truncate rounded-md bg-rose-50 px-2 py-1 text-[10px] font-semibold text-rose-700 ring-1 ring-rose-200">
                    &ldquo;login + pay&rdquo;
                  </span>
                </div>
                <span className="text-[10px] font-medium text-slate-400">
                  Above vs. below the waterline
                </span>
              </div>
              <div className="mt-3.5">
                <h2 className="text-sm font-bold tracking-tight text-[#14213D]">
                  Conflict &amp; Iceberg Traps
                </h2>
                <p className="mt-1 text-xs leading-relaxed text-slate-500">
                  Catches clashes &amp; hidden build scope.
                </p>
              </div>
            </div>

            {/* Card 3: Code-Verified 3-Bucket Audit */}
            <div className="flex flex-col justify-between rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-200/80">
              <div className="space-y-1.5 rounded-xl bg-slate-50/90 p-3 ring-1 ring-slate-100">
                <div className="flex flex-wrap gap-1.5">
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700 ring-1 ring-emerald-600/20">
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                    Verified
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-semibold text-amber-800 ring-1 ring-amber-600/20">
                    <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
                    Vague
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-full bg-rose-50 px-2 py-0.5 text-[10px] font-semibold text-rose-700 ring-1 ring-rose-600/20">
                    <span className="h-1.5 w-1.5 rounded-full bg-rose-500" />
                    Missing
                  </span>
                </div>
                <p className="text-[10px] font-medium text-slate-400">
                  Exact substring check on source text
                </p>
              </div>
              <div className="mt-3.5">
                <h2 className="text-sm font-bold tracking-tight text-[#14213D]">
                  Code-Verified 3-Bucket Audit
                </h2>
                <p className="mt-1 text-xs leading-relaxed text-slate-500">
                  Every claim tied to an exact quote.
                </p>
              </div>
            </div>

            {/* Card 4: Zero-Leak Client Reply */}
            <div className="flex flex-col justify-between rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-200/80">
              <div className="space-y-2 rounded-xl bg-slate-50/90 p-3 ring-1 ring-slate-100">
                <div className="flex items-center gap-2 text-[10px] font-semibold text-slate-700">
                  <span className="inline-flex items-center gap-1 rounded bg-white px-2 py-0.5 ring-1 ring-slate-200">
                    <Square className="h-2.5 w-2.5 text-slate-400" />
                    You
                  </span>
                  <span className="inline-flex items-center gap-1 rounded bg-white px-2 py-0.5 ring-1 ring-slate-200">
                    <Square className="h-2.5 w-2.5 text-slate-400" />
                    Us
                  </span>
                </div>
                <span className="inline-flex items-center gap-1 rounded bg-slate-200/70 px-2 py-0.5 text-[10px] font-medium text-slate-500 line-through">
                  <EyeOff className="h-2.5 w-2.5 shrink-0" />
                  Internal risk hidden
                </span>
              </div>
              <div className="mt-3.5">
                <h2 className="text-sm font-bold tracking-tight text-[#14213D]">
                  Zero-Leak Client Reply
                </h2>
                <p className="mt-1 text-xs leading-relaxed text-slate-500">
                  30-second WhatsApp/Email replies.
                </p>
              </div>
            </div>
          </section>
        </main>
      )}

      {/* Loading State */}
      {isLoading && (
        <main
          aria-label="Auditing client brief"
          className="mx-auto max-w-4xl space-y-6 px-4 py-12 sm:px-6"
        >
          <div className="flex flex-col items-center justify-center gap-3 text-center">
            <span className="inline-flex items-center gap-2 rounded-full bg-[#0D7377]/10 px-4 py-1.5 text-sm font-semibold text-[#0D7377] ring-1 ring-[#0D7377]/20">
              <Loader2 className="h-4 w-4 animate-spin" />
              Auditing client brief…
            </span>
            <p className="text-xs text-slate-500">
              Verifying exact quotes, detecting contradictions, and scoring kickoff readiness.
            </p>
          </div>

          <div className="animate-pulse rounded-2xl bg-white p-6 shadow-sm ring-1 ring-slate-200/80">
            <div className="h-4 w-48 rounded-full bg-slate-200" />
            <div className="mt-3 h-4 w-full rounded-full bg-slate-100" />
            <div className="mt-2 h-4 w-5/6 rounded-full bg-slate-100" />
          </div>

          <div className="animate-pulse rounded-2xl bg-white p-6 shadow-sm ring-1 ring-slate-200/80">
            <div className="flex items-center gap-6">
              <div className="h-24 w-40 rounded-xl bg-slate-100" />
              <div className="flex-1 space-y-3">
                <div className="h-3 w-40 rounded-full bg-slate-200" />
                <div className="flex gap-2">
                  <div className="h-6 w-28 rounded-lg bg-slate-100" />
                  <div className="h-6 w-28 rounded-lg bg-slate-100" />
                </div>
              </div>
            </div>
          </div>

          <div className="animate-pulse rounded-2xl bg-white p-6 shadow-sm ring-1 ring-slate-200/80">
            <div className="h-4 w-52 rounded-full bg-slate-200" />
            <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="h-20 rounded-xl bg-slate-100" />
              <div className="h-20 rounded-xl bg-slate-100" />
            </div>
          </div>
        </main>
      )}

      {/* INTERFACE 2: Post-Audit Resizable Split-Screen (State B) */}
      {showStateB && auditData && readiness && (
        <main className="mx-auto max-w-[1440px] px-4 py-5 sm:px-6 lg:px-8">
          <div
            ref={splitContainerRef}
            style={splitStyle}
            className={`flex flex-col gap-6 lg:flex-row lg:items-start lg:gap-0 ${
              isDragging ? "cursor-col-resize select-none" : ""
            }`}
          >
            {/* Left Pane: Docked Full-Height 3-Layer Source Inspector Rail */}
            <div className="w-full min-w-0 lg:w-[var(--left-pane)] lg:shrink-0">
              <InputPanel
                variant="audited"
                rawInput={rawInput}
                setRawInput={setRawInput}
                auditData={auditData}
                isLoading={isLoading}
                hidePII={hidePII}
                setHidePII={setHidePII}
                lastAuditPiiCount={lastAuditPiiCount}
                onAuditSubmit={setLastAuditPiiCount}
                onRunAudit={() => {
                  void handleSubmitAudit();
                }}
                onReset={handleReset}
                onEditRequest={() => setIsEditingInput(true)}
                presets={DEMO_PRESETS}
                isSignedIn={Boolean(user)}
              />
            </div>

            {/* Adjustable Resizable Divider Bar (Desktop lg+) */}
            <div
              role="separator"
              aria-orientation="vertical"
              aria-label="Resize source and audit panels"
              aria-valuenow={Math.round(leftWidthPercent)}
              aria-valuemin={MIN_LEFT_WIDTH}
              aria-valuemax={MAX_LEFT_WIDTH}
              tabIndex={0}
              onPointerDown={handleDividerPointerDown}
              onDoubleClick={() => setLeftWidthPercent(DEFAULT_LEFT_WIDTH)}
              onKeyDown={(event) => {
                if (event.key === "ArrowLeft") {
                  event.preventDefault();
                  setLeftWidthPercent((prev) =>
                    Math.max(MIN_LEFT_WIDTH, prev - 2)
                  );
                } else if (event.key === "ArrowRight") {
                  event.preventDefault();
                  setLeftWidthPercent((prev) =>
                    Math.min(MAX_LEFT_WIDTH, prev + 2)
                  );
                } else if (event.key === "Home") {
                  event.preventDefault();
                  setLeftWidthPercent(DEFAULT_LEFT_WIDTH);
                }
              }}
              className="group relative hidden w-4 shrink-0 cursor-col-resize select-none items-center justify-center self-stretch focus:outline-none lg:flex"
            >
              <span
                className={`h-full w-[2px] rounded-full transition-colors duration-150 ${
                  isDragging
                    ? "bg-[#0D7377]"
                    : "bg-slate-200 group-hover:bg-[#0D7377]"
                }`}
              />
              <span
                className={`absolute top-40 flex h-12 w-5 items-center justify-center rounded-full bg-white shadow-sm ring-1 transition-all duration-150 ${
                  isDragging
                    ? "scale-105 text-[#0D7377] ring-[#0D7377]"
                    : "text-slate-400 ring-slate-200 group-hover:text-[#0D7377] group-hover:ring-[#0D7377]/50"
                }`}
              >
                <GripVertical className="h-3.5 w-3.5" />
              </span>
              <span
                role="tooltip"
                className="pointer-events-none invisible absolute left-1/2 top-28 z-30 -translate-x-1/2 whitespace-nowrap rounded-lg bg-[#14213D] px-2.5 py-1.5 text-[11px] font-medium text-white opacity-0 shadow-lg transition-opacity duration-150 group-hover:visible group-hover:opacity-100"
              >
                Drag to resize &bull; Double-click to reset
              </span>
            </div>

            {/* Right Pane: ONLY 3 Always-Visible Priority Cards + 4-Sector Explorer */}
            <div className="min-w-0 flex-1 space-y-5 lg:pl-2">
              {error && (
                <div
                  role="alert"
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl border-l-[3px] border-l-rose-500 bg-rose-50/90 p-4 text-sm text-rose-900 ring-1 ring-rose-200/80"
                >
                  <div className="flex min-w-0 items-start gap-2.5">
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
                    <p className="font-medium">{error}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      void handleSubmitAudit();
                    }}
                    className="shrink-0 rounded-lg bg-white px-3 py-1.5 text-xs font-semibold text-rose-700 ring-1 ring-rose-200 transition-colors hover:bg-rose-100"
                  >
                    Retry Audit
                  </button>
                </div>
              )}

              {/* Priority Item 1: Enlarged Editable & Copyable Translated/Executive Summary Card */}
              <section
                aria-label={
                  isNonEnglish
                    ? "Translated brief summary"
                    : "Executive brief summary"
                }
                className="overflow-hidden rounded-2xl border-l-4 border-l-[#0D7377] bg-white shadow-sm ring-1 ring-slate-200/90"
              >
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 pb-3 pt-5 sm:px-6">
                  <div className="flex min-w-0 flex-wrap items-center gap-2.5">
                    <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#0D7377]/10 text-[#0D7377]">
                      {isNonEnglish ? (
                        <Languages className="h-4 w-4" />
                      ) : (
                        <FileText className="h-4 w-4" />
                      )}
                    </span>
                    <h1 className="text-lg font-bold tracking-tight text-[#14213D] sm:text-xl">
                      {isNonEnglish
                        ? "Translated Brief Summary"
                        : "Executive Brief Summary"}
                    </h1>
                    {isNonEnglish && (
                      <span className="inline-flex items-center rounded-full bg-[#0D7377]/10 px-2.5 py-0.5 text-[11px] font-semibold text-[#0D7377] ring-1 ring-[#0D7377]/20">
                        {auditData.detectedLanguage.split(" ")[0]} &rarr;
                        English
                      </span>
                    )}
                    {isSummaryEdited && (
                      <span className="inline-flex items-center rounded-full bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-800 ring-1 ring-amber-600/20">
                        Edited
                      </span>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {isSummaryEdited && (
                      <button
                        type="button"
                        onClick={() => {
                          setSummaryDraft(originalSummary);
                          setIsEditingSummary(false);
                        }}
                        className="rounded-lg px-2.5 py-1.5 text-xs font-semibold text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-800"
                      >
                        Reset
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => setIsEditingSummary((prev) => !prev)}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-700 ring-1 ring-slate-200/80 transition-colors hover:bg-slate-200/80 hover:text-slate-900"
                    >
                      {isEditingSummary ? (
                        <>
                          <Check className="h-3.5 w-3.5 text-emerald-600" />
                          Done
                        </>
                      ) : (
                        <>
                          <Edit3 className="h-3.5 w-3.5" />
                          Edit
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        void handleCopySummary();
                      }}
                      className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold text-white shadow-sm transition-all duration-200 ${
                        summaryCopied
                          ? "bg-emerald-600"
                          : "bg-[#14213D] hover:bg-[#1e3159]"
                      }`}
                    >
                      {summaryCopied ? (
                        <>
                          <Check className="h-4 w-4" />
                          Copied!
                        </>
                      ) : (
                        <>
                          <Copy className="h-4 w-4" />
                          Copy Summary
                        </>
                      )}
                    </button>
                  </div>
                </div>

                <div className="px-5 py-4 sm:px-6 sm:py-5">
                  {isEditingSummary ? (
                    <textarea
                      aria-label="Edit brief summary"
                      autoFocus
                      rows={3}
                      value={summaryDraft}
                      onChange={(e) => setSummaryDraft(e.target.value)}
                      className="w-full resize-y rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-base leading-relaxed text-slate-800 focus:border-[#0D7377] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0D7377]/20 sm:text-[17px]"
                    />
                  ) : (
                    <p
                      onClick={() => setIsEditingSummary(true)}
                      className="cursor-text rounded-lg text-base leading-relaxed text-slate-800 transition-colors hover:bg-slate-50/70 sm:text-[17px]"
                    >
                      {summaryDraft || originalSummary}
                    </p>
                  )}
                </div>
              </section>

              {/* Priority Item 2: Kickoff Readiness Diagnostic Card */}
              <ReadinessMeter
                readiness={readiness}
                breakdown={readinessBreakdown}
              />

              {/* Priority Item 3: Red Conflict Clash Card */}
              <AlertsBanner
                conflicts={auditData.conflicts}
                icebergWarnings={[]}
                mode="conflicts"
              />

              {/* Interactive 4-Sector Elliptical Deep-Dive Explorer */}
              <section
                aria-label="Deep-dive audit explorer"
                className="border-t border-slate-200/80 pt-7"
              >
                <div className="text-center">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-[#0D7377]">
                    Deep-Dive Audit Explorer
                  </p>
                  <h2 className="mt-1.5 text-xl font-bold tracking-tight text-[#14213D] sm:text-2xl">
                    Want to inspect the details behind this score?
                  </h2>
                  <p className="mt-1 text-sm text-slate-500">
                    Click any sector of the dial to open its interactive workspace below.
                  </p>
                </div>

                {/* 4-Sector Ellipse Dial */}
                <div className="relative mx-auto mt-6 max-w-2xl sm:rounded-[9999px] sm:bg-gradient-to-b sm:from-slate-100/90 sm:to-white sm:p-3 sm:shadow-inner sm:ring-1 sm:ring-slate-200/90">
                  <div
                    role="tablist"
                    aria-label="Audit workspace sectors"
                    className="grid grid-cols-2 gap-2.5 sm:gap-3"
                  >
                    {sectors.map((sector, index) => {
                      const isActive = sector.id === activeSector;
                      const SectorIcon = sector.Icon;

                      return (
                        <button
                          key={sector.id}
                          ref={(el) => {
                            sectorButtonRefs.current[sector.id] = el;
                          }}
                          type="button"
                          role="tab"
                          id={`sector-tab-${sector.id}`}
                          aria-selected={isActive}
                          aria-controls={`sector-panel-${sector.id}`}
                          onClick={() => handleSelectSector(sector.id)}
                          onKeyDown={(event) =>
                            handleSectorKeyDown(event, index)
                          }
                          className={`group relative flex min-w-0 flex-col items-start p-3.5 text-left transition-all duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0D7377] focus-visible:ring-offset-2 ${sector.quadrantClasses} ${
                            isActive
                              ? `${sector.activeBgClass} ${sector.activeRingClass}`
                              : "bg-white ring-1 ring-slate-200/80 hover:-translate-y-0.5 hover:bg-slate-50/90 hover:shadow-md hover:ring-slate-300"
                          }`}
                        >
                          <span
                            className={`inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl transition-all duration-200 sm:h-9 sm:w-9 ${
                              isActive
                                ? sector.activeIconClass
                                : sector.iconClass
                            }`}
                          >
                            <SectorIcon className="h-4 w-4" />
                          </span>

                          <span className="mt-2.5 block w-full break-words text-xs font-bold leading-snug tracking-tight text-[#14213D] sm:text-sm">
                            {sector.title}
                          </span>

                          <span className="mt-0.5 hidden w-full text-[11px] leading-snug text-slate-500 sm:block">
                            {sector.subtitle}
                          </span>

                          <div className="mt-2.5 flex w-full flex-wrap items-center gap-1.5">
                            <span
                              className={`inline-flex max-w-full items-center rounded-full px-2 py-0.5 text-[10px] font-semibold tabular-nums sm:px-2.5 sm:text-[11px] ${
                                sector.badgeClassOverride ??
                                (isActive
                                  ? sector.badgeActiveClass
                                  : "bg-slate-100 text-slate-600 ring-1 ring-slate-200/70")
                              }`}
                            >
                              <span className="truncate">{sector.badgeText}</span>
                            </span>

                            {isActive && (
                              <span
                                className={`inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide ${sector.openPillClass}`}
                              >
                                Open
                              </span>
                            )}
                          </div>
                        </button>
                      );
                    })}
                  </div>

                  {/* Center Core Medallion (sm+ only) */}
                  {activeSectorMeta && (
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute left-1/2 top-1/2 z-10 hidden h-24 w-24 -translate-x-1/2 -translate-y-1/2 flex-col items-center justify-center rounded-full bg-[#14213D] px-2 text-center text-white shadow-lg ring-4 ring-white transition-all duration-200 sm:flex"
                    >
                      <activeSectorMeta.Icon className="h-5 w-5 text-teal-300" />
                      <span className="mt-1 text-[9px] font-semibold uppercase tracking-wider text-slate-300">
                        Active View
                      </span>
                      <span className="mt-0.5 text-[11px] font-bold leading-none text-white">
                        {activeSectorMeta.shortLabel}
                      </span>
                    </div>
                  )}
                </div>

                {/* Unified Active Feature Stage — Zero Duplicate Nav / Header */}
                {activeSectorMeta && (
                  <div
                    id={`sector-panel-${activeSectorMeta.id}`}
                    role="tabpanel"
                    aria-labelledby={`sector-tab-${activeSectorMeta.id}`}
                    className="mt-6 overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-slate-200/90"
                  >
                    <div
                      className={`h-[3px] w-full transition-all duration-300 ${activeSectorMeta.accentBarClass}`}
                    />

                    <div
                      className={`p-5 transition-all duration-200 ease-out sm:p-6 ${
                        stageVisible
                          ? "translate-y-0 opacity-100"
                          : "translate-y-1 opacity-0"
                      }`}
                    >
                      {activeSector === "hidden_complexity" && (
                        <AlertsBanner
                          conflicts={[]}
                          icebergWarnings={auditData.icebergWarnings}
                          mode="icebergs"
                        />
                      )}

                      {activeSector === "scope_breakdown" && (
                        <BucketSorter
                          confirmed={auditData.confirmed}
                          unclear={auditData.unclear}
                          missing={auditData.missing}
                          embedded
                        />
                      )}

                      {activeSector === "deliverables" && (
                        <EditableBriefView
                          auditData={auditData}
                          section="all"
                          onUpdateBriefField={updateDraftBriefField}
                          onUpdateChecklistItem={updateChecklistItem}
                          onToggleChecklistStatus={toggleChecklistStatus}
                          onCopied={showToast}
                        />
                      )}

                      {activeSector === "client_reply" && (
                        <SmartQuestionBuilder
                          auditData={auditData}
                          onToggleQuestion={toggleQuestionSelection}
                          onCopied={showToast}
                        />
                      )}
                    </div>
                  </div>
                )}
              </section>
            </div>
          </div>
        </main>
      )}

      {isAuthConfigured && (
        <LeftSidebar
          isOpen={isSidebarOpen}
          onOpen={handleOpenSidebar}
          onClose={handleCloseSidebar}
          hidePII={hidePII}
          onToggleHidePII={() => setHidePII((prev) => !prev)}
          user={user}
          saveStatus={saveStatus}
          isSigningOut={isSigningOut}
          presets={DEMO_PRESETS}
          items={historyItems}
          activeRecordId={activeRecordId}
          isLoading={historyLoading}
          isLoadingMore={historyLoadingMore}
          error={historyError}
          hasMore={hasMore}
          isOpeningItemId={openingItemId}
          onSignInClick={handleSignInClick}
          onSignOutClick={() => {
            void handleSignOutClick();
          }}
          onNewAudit={handleNewAudit}
          onSelectPreset={handleSelectSamplePreset}
          onSelectItem={(id) => {
            void handleSelectHistoryItem(id);
          }}
          onDeleteItem={handleDeleteHistoryItem}
          onLoadMore={() => {
            void fetchHistory({ reset: false });
          }}
          onRetryHistory={() => {
            void fetchHistory({ reset: true });
          }}
          onRetrySave={() => {
            void retryLastSave();
          }}
        />
      )}

      <ConfirmSignInModal
        isOpen={isConfirmSignInOpen}
        onConfirm={handleConfirmSignIn}
        onCancel={() => setIsConfirmSignInOpen(false)}
      />

      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-4 right-4 z-50 flex max-w-[calc(100vw-2rem)] items-center gap-2.5 rounded-xl bg-[#14213D] px-4 py-3 text-xs font-medium text-white shadow-xl ring-1 ring-white/15 transition-all duration-300 ease-out sm:bottom-5 sm:right-5 sm:text-sm"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
          <span className="min-w-0 break-words">{toastMessage}</span>
          <button
            type="button"
            onClick={dismissToast}
            aria-label="Dismiss notification"
            className="ml-1 shrink-0 rounded-md p-0.5 text-slate-300 transition-colors hover:bg-white/10 hover:text-white"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}
    </div>
  );
}
