"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  AlertCircle,
  ArrowLeft,
  Edit3,
  Loader2,
  Lock,
  Mic,
  MicOff,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { redactPII } from "@/lib/piiRedactor";
import type { BriefAuditResponse } from "@/lib/schema";

interface SpeechRecognitionAlternativeLike {
  transcript: string;
}

interface SpeechRecognitionResultLike {
  isFinal: boolean;
  0: SpeechRecognitionAlternativeLike;
}

interface SpeechRecognitionEventLike {
  resultIndex: number;
  results: ArrayLike<SpeechRecognitionResultLike>;
}

interface SpeechRecognitionErrorEventLike {
  error: string;
}

interface SpeechRecognitionInstanceLike {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: SpeechRecognitionErrorEventLike) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

type SpeechRecognitionConstructorLike = new () => SpeechRecognitionInstanceLike;

interface WindowWithSpeechRecognition extends Window {
  SpeechRecognition?: SpeechRecognitionConstructorLike;
  webkitSpeechRecognition?: SpeechRecognitionConstructorLike;
}

export interface InputPreset {
  label: string;
  text: string;
}

export type InputPanelVariant = "hero" | "audited";

export interface InputPanelProps {
  rawInput: string;
  setRawInput: (value: string) => void;
  auditData: BriefAuditResponse | null;
  isLoading: boolean;
  hidePII: boolean;
  setHidePII: (next: boolean | ((prev: boolean) => boolean)) => void;
  onRunAudit: (text?: string) => void;
  onReset: () => void;
  presets?: InputPreset[];
  variant?: InputPanelVariant;
  onEditRequest?: () => void;
  onBackToResults?: () => void;
  lastAuditPiiCount?: number;
  onAuditSubmit?: (maskedCount: number) => void;
  isSignedIn?: boolean;
}

type HighlightKind = "conflict" | "unclear" | "confirmed";

interface HighlightCandidate {
  id: string;
  kind: HighlightKind;
  quote: string;
  label: string;
  explanation: string;
  priority: number;
}

interface HighlightSegment {
  text: string;
  candidate?: HighlightCandidate;
}

const PRIORITY_MAP: Record<HighlightKind, number> = {
  conflict: 3,
  unclear: 2,
  confirmed: 1,
};

function buildHighlightSegments(
  sourceText: string,
  candidates: HighlightCandidate[]
): { segments: HighlightSegment[]; matchedIds: Set<string> } {
  if (!sourceText || candidates.length === 0) {
    return { segments: [{ text: sourceText }], matchedIds: new Set<string>() };
  }

  const lowerSource = sourceText.toLowerCase();

  // Conflict > Unclear > Confirmed, then longest quote first.
  const ordered = [...candidates]
    .filter((c) => c.quote.trim().length > 0)
    .sort((a, b) => {
      if (b.priority !== a.priority) return b.priority - a.priority;
      return b.quote.trim().length - a.quote.trim().length;
    });

  interface MatchRange {
    start: number;
    end: number;
    candidate: HighlightCandidate;
  }

  const ranges: MatchRange[] = [];
  const matchedIds = new Set<string>();

  for (const candidate of ordered) {
    const needle = candidate.quote.trim().toLowerCase();
    let searchFrom = 0;

    while (searchFrom < lowerSource.length) {
      const idx = lowerSource.indexOf(needle, searchFrom);
      if (idx === -1) break;

      const end = idx + needle.length;
      const overlaps = ranges.some((r) => idx < r.end && end > r.start);
      if (!overlaps) {
        ranges.push({ start: idx, end, candidate });
        matchedIds.add(candidate.id);
      }
      searchFrom = end;
    }
  }

  if (ranges.length === 0) {
    return { segments: [{ text: sourceText }], matchedIds };
  }

  ranges.sort((a, b) => a.start - b.start);

  const segments: HighlightSegment[] = [];
  let cursor = 0;

  for (const range of ranges) {
    if (range.start > cursor) {
      segments.push({ text: sourceText.slice(cursor, range.start) });
    }
    segments.push({
      text: sourceText.slice(range.start, range.end),
      candidate: range.candidate,
    });
    cursor = range.end;
  }

  if (cursor < sourceText.length) {
    segments.push({ text: sourceText.slice(cursor) });
  }

  return { segments, matchedIds };
}

function getSpeechConstructor(): SpeechRecognitionConstructorLike | null {
  if (typeof window === "undefined") return null;
  const win = window as WindowWithSpeechRecognition;
  return win.SpeechRecognition ?? win.webkitSpeechRecognition ?? null;
}

const MARK_BASE_CLASSES: Record<HighlightKind, string> = {
  conflict:
    "bg-rose-100/95 text-rose-950 border-b-2 border-rose-500 hover:bg-rose-200/90",
  unclear:
    "bg-amber-100/95 text-amber-950 border-b-2 border-amber-400 hover:bg-amber-200/90",
  confirmed:
    "bg-emerald-100/90 text-emerald-950 border-b-2 border-emerald-500 hover:bg-emerald-200/90",
};

const MARK_ACTIVE_CLASSES: Record<HighlightKind, string> = {
  conflict: "ring-2 ring-rose-500 ring-offset-1 bg-rose-200",
  unclear: "ring-2 ring-amber-500 ring-offset-1 bg-amber-200",
  confirmed: "ring-2 ring-emerald-500 ring-offset-1 bg-emerald-200",
};

export function InputPanel({
  rawInput,
  setRawInput,
  auditData,
  isLoading,
  hidePII,
  setHidePII,
  onRunAudit,
  onReset,
  presets,
  variant,
  onEditRequest,
  onBackToResults,
  lastAuditPiiCount = 0,
  onAuditSubmit,
  isSignedIn = false,
}: InputPanelProps) {
  const [isLocalEditing, setIsLocalEditing] = useState<boolean>(false);
  const [speechSupported, setSpeechSupported] = useState<boolean>(false);
  const [isListening, setIsListening] = useState<boolean>(false);
  const [voiceError, setVoiceError] = useState<string | null>(null);

  // Source Inspector Rail highlight layer toggles
  const [showUnclear, setShowUnclear] = useState<boolean>(true);
  const [showConfirmed, setShowConfirmed] = useState<boolean>(false);
  const [showConflicts, setShowConflicts] = useState<boolean>(false);
  const [activeEvidenceId, setActiveEvidenceId] = useState<string | null>(null);

  const recognitionRef = useRef<SpeechRecognitionInstanceLike | null>(null);
  const rawInputRef = useRef<string>(rawInput);
  const prevLoadingRef = useRef<boolean>(isLoading);
  const markRefs = useRef<Record<string, HTMLElement | null>>({});

  useEffect(() => {
    rawInputRef.current = rawInput;
  }, [rawInput]);

  useEffect(() => {
    setSpeechSupported(getSpeechConstructor() !== null);
    return () => {
      recognitionRef.current?.stop();
      recognitionRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (prevLoadingRef.current && !isLoading && auditData) {
      setIsLocalEditing(false);
    }
    if (!auditData) {
      setIsLocalEditing(false);
      setActiveEvidenceId(null);
    }
    prevLoadingRef.current = isLoading;
  }, [isLoading, auditData]);

  const piiAnalysis = useMemo(() => redactPII(rawInput), [rawInput]);

  const allCandidates = useMemo<HighlightCandidate[]>(() => {
    if (!auditData) return [];

    const items: HighlightCandidate[] = [];

    if (showConflicts) {
      auditData.conflicts.forEach((conflict, index) => {
        items.push({
          id: `conflict-${index}-a`,
          kind: "conflict",
          quote: conflict.quoteA,
          label: `${conflict.title} (A)`,
          explanation: conflict.explanation,
          priority: PRIORITY_MAP.conflict,
        });
        items.push({
          id: `conflict-${index}-b`,
          kind: "conflict",
          quote: conflict.quoteB,
          label: `${conflict.title} (B)`,
          explanation: conflict.explanation,
          priority: PRIORITY_MAP.conflict,
        });
      });
    }

    if (showUnclear) {
      auditData.unclear.forEach((item, index) => {
        items.push({
          id: `unclear-${index}`,
          kind: "unclear",
          quote: item.source_quote,
          label: item.phrase,
          explanation: item.reason,
          priority: PRIORITY_MAP.unclear,
        });
      });
    }

    if (showConfirmed) {
      auditData.confirmed.forEach((item, index) => {
        items.push({
          id: `confirmed-${index}`,
          kind: "confirmed",
          quote: item.source_quote,
          label: item.category,
          explanation: item.statement,
          priority: PRIORITY_MAP.confirmed,
        });
      });
    }

    return items;
  }, [auditData, showConflicts, showConfirmed, showUnclear]);

  const highlightResult = useMemo(
    () => buildHighlightSegments(rawInput, allCandidates),
    [rawInput, allCandidates]
  );

  const inspectorItems = useMemo<HighlightCandidate[]>(() => {
    if (!auditData) return [];

    const list: HighlightCandidate[] = [];

    if (showConflicts) {
      auditData.conflicts.forEach((conflict, index) => {
        list.push({
          id: `conflict-${index}-a`,
          kind: "conflict",
          quote: conflict.quoteA,
          label: "Conflict Quote A",
          explanation: conflict.title,
          priority: PRIORITY_MAP.conflict,
        });
        list.push({
          id: `conflict-${index}-b`,
          kind: "conflict",
          quote: conflict.quoteB,
          label: "Conflict Quote B",
          explanation: conflict.title,
          priority: PRIORITY_MAP.conflict,
        });
      });
    }

    auditData.unclear.forEach((item, index) => {
      list.push({
        id: `unclear-${index}`,
        kind: "unclear",
        quote: item.source_quote,
        label: item.phrase,
        explanation: item.reason,
        priority: PRIORITY_MAP.unclear,
      });
    });

    return list;
  }, [auditData, showConflicts]);

  const handleToggleVoice = () => {
    setVoiceError(null);

    if (isListening && recognitionRef.current) {
      recognitionRef.current.stop();
      return;
    }

    const SpeechCtor = getSpeechConstructor();
    if (!SpeechCtor) return;

    const recognition = new SpeechCtor();
    recognition.continuous = true;
    recognition.interimResults = false;
    recognition.lang = "en-IN";

    recognition.onresult = (event: SpeechRecognitionEventLike) => {
      let appended = "";
      for (let i = event.resultIndex; i < event.results.length; i += 1) {
        const result = event.results[i];
        if (result?.isFinal && result[0]?.transcript) {
          appended += `${result[0].transcript} `;
        }
      }
      const trimmedAppend = appended.trim();
      if (trimmedAppend) {
        const current = rawInputRef.current;
        const separator = current.trim().length > 0 ? " " : "";
        setRawInput(`${current}${separator}${trimmedAppend}`);
      }
    };

    recognition.onerror = (event: SpeechRecognitionErrorEventLike) => {
      if (event.error !== "aborted") {
        setVoiceError("Voice input stopped. Check microphone permissions.");
      }
      setIsListening(false);
      recognitionRef.current = null;
    };

    recognition.onend = () => {
      setIsListening(false);
      recognitionRef.current = null;
    };

    recognitionRef.current = recognition;
    setIsListening(true);

    try {
      recognition.start();
    } catch {
      setVoiceError("Could not start voice capture in this browser.");
      setIsListening(false);
      recognitionRef.current = null;
    }
  };

  const handleSubmit = () => {
    if (isListening && recognitionRef.current) {
      recognitionRef.current.stop();
    }
    const scrubbedCount = hidePII ? piiAnalysis.maskedCount : 0;
    onAuditSubmit?.(scrubbedCount);
    onRunAudit();
  };

  const handleFocusEvidence = (item: HighlightCandidate) => {
    if (item.kind === "unclear" && !showUnclear) {
      setShowUnclear(true);
    }
    setActiveEvidenceId(item.id);
    requestAnimationFrame(() => {
      const node = markRefs.current[item.id];
      node?.scrollIntoView({ behavior: "smooth", block: "nearest" });
    });
  };

  const showAuditedView =
    variant === "audited"
      ? Boolean(auditData)
      : variant === "hero"
        ? false
        : Boolean(auditData) && !isLocalEditing;

  const isVeryShort =
    rawInput.trim().length > 0 && rawInput.trim().length < 15;

  // STATE B: Docked 3-Layer Source Inspector Rail
  if (showAuditedView && auditData) {
    const verifiedQuotesCount = auditData.confirmed.filter(
      (item) => item.quote_verified
    ).length;
    const totalConfirmedQuotes = auditData.confirmed.length;

    return (
      <section
        aria-label="Source inspector rail"
        className="flex flex-col overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-slate-200/90 lg:sticky lg:top-[76px] lg:h-[calc(100vh-96px)]"
      >
        {/* Layer 1: Header & Multi-Type Highlight Filter Strip */}
        <div className="shrink-0 border-b border-slate-200/80 bg-white px-4 py-3.5 sm:px-5">
          <div className="flex items-center justify-between gap-2">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              Audited Source Message
            </p>
            <button
              type="button"
              onClick={() => {
                if (onEditRequest) {
                  onEditRequest();
                } else {
                  setIsLocalEditing(true);
                }
              }}
              className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg bg-slate-100 px-2.5 py-1.5 text-xs font-semibold text-slate-700 ring-1 ring-slate-200/80 transition-colors hover:bg-slate-200/80 hover:text-slate-900"
            >
              <Edit3 className="h-3.5 w-3.5" />
              Edit / New
            </button>
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              aria-pressed={showUnclear}
              onClick={() => setShowUnclear((prev) => !prev)}
              className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold tabular-nums transition-all ${
                showUnclear
                  ? "bg-amber-50 text-amber-800 ring-1 ring-amber-400/70"
                  : "bg-slate-100 text-slate-500 ring-1 ring-transparent hover:bg-slate-200/70"
              }`}
            >
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  showUnclear ? "bg-amber-500" : "bg-slate-400"
                }`}
              />
              Unclear ({auditData.unclear.length})
            </button>

            <button
              type="button"
              aria-pressed={showConfirmed}
              onClick={() => setShowConfirmed((prev) => !prev)}
              className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold tabular-nums transition-all ${
                showConfirmed
                  ? "bg-emerald-50 text-emerald-800 ring-1 ring-emerald-400/70"
                  : "bg-slate-100 text-slate-500 ring-1 ring-transparent hover:bg-slate-200/70"
              }`}
            >
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  showConfirmed ? "bg-emerald-500" : "bg-slate-400"
                }`}
              />
              Confirmed ({auditData.confirmed.length})
            </button>

            <button
              type="button"
              aria-pressed={showConflicts}
              onClick={() => setShowConflicts((prev) => !prev)}
              className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold tabular-nums transition-all ${
                showConflicts
                  ? "bg-rose-50 text-rose-800 ring-1 ring-rose-400/70"
                  : "bg-slate-100 text-slate-500 ring-1 ring-transparent hover:bg-slate-200/70"
              }`}
            >
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  showConflicts ? "bg-rose-500" : "bg-slate-400"
                }`}
              />
              Conflicts ({auditData.conflicts.length})
            </button>
          </div>
        </div>

        {/* Layer 2: Scrollable Message + Interactive Flagged Evidence Inspector */}
        <div className="flex-1 divide-y divide-slate-100 overflow-y-auto">
          <div className="bg-slate-50/50 p-4 sm:p-5">
            <div className="whitespace-pre-wrap break-words text-sm leading-relaxed text-slate-800">
              {highlightResult.segments.map((segment, index) => {
                if (!segment.candidate) {
                  return <span key={`txt-${index}`}>{segment.text}</span>;
                }

                const cand = segment.candidate;
                const isActive = activeEvidenceId === cand.id;

                return (
                  <mark
                    key={`mark-${cand.id}-${index}`}
                    ref={(el) => {
                      if (el) {
                        markRefs.current[cand.id] = el;
                      } else {
                        delete markRefs.current[cand.id];
                      }
                    }}
                    tabIndex={0}
                    onMouseEnter={() => setActiveEvidenceId(cand.id)}
                    onMouseLeave={() =>
                      setActiveEvidenceId((curr) =>
                        curr === cand.id ? null : curr
                      )
                    }
                    onClick={() => setActiveEvidenceId(cand.id)}
                    onFocus={() => setActiveEvidenceId(cand.id)}
                    className={`cursor-pointer rounded-sm px-1 py-0.5 transition-all duration-150 focus:outline-none ${
                      MARK_BASE_CLASSES[cand.kind]
                    } ${isActive ? MARK_ACTIVE_CLASSES[cand.kind] : ""}`}
                  >
                    {segment.text}
                  </mark>
                );
              })}
            </div>
          </div>

          <div className="bg-white">
            <div className="flex items-center justify-between px-4 pb-2 pt-4 sm:px-5">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                Flagged Phrases in This Message
              </p>
              <span className="text-[11px] font-medium text-slate-400 tabular-nums">
                {inspectorItems.length} flagged
              </span>
            </div>

            {inspectorItems.length === 0 ? (
              <div className="px-4 pb-5 sm:px-5">
                <div className="flex items-start gap-2.5 rounded-xl border border-emerald-200/80 bg-emerald-50/60 p-4">
                  <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                  <div className="min-w-0">
                    <p className="text-xs font-bold tracking-tight text-[#14213D]">
                      Clean Source Text
                    </p>
                    <p className="mt-0.5 text-xs leading-relaxed text-slate-600">
                      Zero vague or subjective phrases were flagged in the client&rsquo;s original wording.
                    </p>
                  </div>
                </div>
              </div>
            ) : (
              <ul className="divide-y divide-slate-100">
                {inspectorItems.map((item) => {
                  const isActive = activeEvidenceId === item.id;
                  const isConflict = item.kind === "conflict";
                  const isMatched = highlightResult.matchedIds.has(item.id);

                  return (
                    <li key={`ev-${item.id}`}>
                      <button
                        type="button"
                        onMouseEnter={() => setActiveEvidenceId(item.id)}
                        onMouseLeave={() =>
                          setActiveEvidenceId((curr) =>
                            curr === item.id ? null : curr
                          )
                        }
                        onClick={() => handleFocusEvidence(item)}
                        className={`w-full border-l-[3px] px-4 py-3 text-left transition-colors sm:px-5 ${
                          isConflict
                            ? isActive
                              ? "border-l-rose-500 bg-rose-50/70"
                              : "border-l-rose-400 bg-white hover:bg-rose-50/40"
                            : isActive
                              ? "border-l-amber-500 bg-amber-50/70"
                              : "border-l-amber-300 bg-white hover:bg-slate-50"
                        }`}
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span
                            className={`inline-flex items-center rounded-md px-2 py-0.5 text-[11px] font-semibold ${
                              isConflict
                                ? "bg-rose-50 text-rose-700 ring-1 ring-rose-600/15"
                                : "bg-amber-50 text-amber-800 ring-1 ring-amber-600/15"
                            }`}
                          >
                            &ldquo;{item.label}&rdquo;
                          </span>
                          {!isMatched && (
                            <span className="text-[10px] font-medium text-slate-400">
                              Paraphrased
                            </span>
                          )}
                        </div>
                        <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-slate-600">
                          {item.explanation}
                        </p>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </div>

        {/* Layer 3: Pinned Audit & Privacy Telemetry Footer */}
        <div className="shrink-0 space-y-2.5 border-t border-slate-200/80 bg-slate-50/90 px-4 py-3 sm:px-5">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="inline-flex items-center rounded-full bg-white px-2.5 py-0.5 text-[11px] font-semibold text-slate-700 ring-1 ring-slate-200/90">
              {auditData.detectedLanguage.split(" ")[0]}
            </span>

            <span
              className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold tabular-nums ${
                totalConfirmedQuotes === 0
                  ? "bg-white text-slate-600 ring-1 ring-slate-200/90"
                  : verifiedQuotesCount === totalConfirmedQuotes
                    ? "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-600/20"
                    : "bg-amber-50 text-amber-800 ring-1 ring-amber-500/25"
              }`}
            >
              {totalConfirmedQuotes === 0 ? (
                "0 confirmed quotes"
              ) : verifiedQuotesCount === totalConfirmedQuotes ? (
                <>
                  <ShieldCheck className="h-3 w-3 shrink-0" />
                  {verifiedQuotesCount}/{totalConfirmedQuotes} quotes
                  code-verified
                </>
              ) : (
                <>
                  <ShieldAlert className="h-3 w-3 shrink-0" />
                  {verifiedQuotesCount}/{totalConfirmedQuotes} quotes
                  code-verified
                </>
              )}
            </span>

            {lastAuditPiiCount > 0 ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700 ring-1 ring-emerald-600/20 tabular-nums">
                <Lock className="h-3 w-3 shrink-0" />
                {lastAuditPiiCount}{" "}
                {lastAuditPiiCount === 1 ? "detail" : "details"} scrubbed
                locally
              </span>
            ) : isSignedIn ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-[#0D7377]/10 px-2.5 py-0.5 text-[11px] font-medium text-[#0D7377] ring-1 ring-[#0D7377]/20">
                Saved to history &middot; PII masked
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 rounded-full bg-white px-2.5 py-0.5 text-[11px] font-medium text-slate-500 ring-1 ring-slate-200/80">
                Guest &middot; Nothing saved
              </span>
            )}
          </div>

          <div className="flex items-center justify-between text-xs text-slate-500">
            <span className="tabular-nums">{rawInput.length} chars</span>
            <button
              type="button"
              onClick={onReset}
              className="inline-flex items-center gap-1.5 rounded-md px-2 py-1 font-medium text-slate-500 transition-colors hover:bg-slate-200/60 hover:text-slate-800"
            >
              <RotateCcw className="h-3 w-3" />
              Clear Workspace
            </button>
          </div>
        </div>
      </section>
    );
  }

  // STATE A: Command Composer Centerpiece (variant="hero")
  return (
    <section
      aria-label="Client brief composer"
      className="mx-auto max-w-4xl overflow-hidden rounded-2xl bg-white shadow-xl shadow-slate-200/60 ring-1 ring-slate-200/90"
    >
      {/* Top Utility Strip */}
      <div className="flex flex-col gap-2.5 border-b border-slate-200/80 bg-slate-50/90 px-4 py-3 sm:px-5 md:flex-row md:items-center md:justify-between">
        <div className="flex min-w-0 flex-1 flex-wrap items-center gap-1.5 lg:gap-2">
          <span className="mr-0.5 whitespace-nowrap text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            Load a sample brief:
          </span>
          {presets?.map((preset) => {
            const isSelected =
              rawInput.trim().length > 0 &&
              rawInput.trim() === preset.text.trim();
            return (
              <button
                key={preset.label}
                type="button"
                onClick={() => {
                  setRawInput(preset.text);
                  setVoiceError(null);
                }}
                className={`rounded-full px-2.5 py-1 text-[11px] font-semibold transition-all duration-150 lg:px-3 ${
                  isSelected
                    ? "bg-[#14213D] text-white shadow-sm ring-1 ring-[#14213D]"
                    : "bg-white text-slate-700 ring-1 ring-slate-200/90 hover:-translate-y-0.5 hover:border-[#0D7377]/40 hover:text-[#0D7377] hover:shadow-sm"
                }`}
              >
                {preset.label}
              </button>
            );
          })}
        </div>

        <div className="flex shrink-0 items-center justify-end gap-2">
          {auditData && (onBackToResults || isLocalEditing) && (
            <button
              type="button"
              onClick={() => {
                if (onBackToResults) {
                  onBackToResults();
                } else {
                  setIsLocalEditing(false);
                }
              }}
              className="inline-flex items-center gap-1 whitespace-nowrap rounded-full bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700 ring-1 ring-slate-200/90 transition-colors hover:bg-slate-100 hover:text-[#14213D]"
            >
              <ArrowLeft className="h-3 w-3" />
              Back to Audit Results
            </button>
          )}
          <span className="whitespace-nowrap text-[11px] font-medium text-slate-500 tabular-nums">
            {rawInput.length} chars
          </span>
        </div>
      </div>

      {/* Spacious Writing Canvas */}
      <div className="relative bg-white">
        <textarea
          id="brief-raw-input"
          value={rawInput}
          onChange={(e) => setRawInput(e.target.value)}
          placeholder="Paste a client WhatsApp message, email, or Hinglish note here — e.g. 'Need a modern simple website by next Friday, budget around 35k, also add login...'"
          rows={7}
          className="min-h-[180px] w-full resize-y bg-white px-5 py-5 pr-16 text-[15px] leading-relaxed text-slate-800 placeholder:text-slate-400 focus:outline-none sm:min-h-[200px] sm:px-6 sm:text-base"
        />

        {speechSupported && (
          <button
            type="button"
            onClick={handleToggleVoice}
            aria-label={isListening ? "Stop voice input" : "Start voice input"}
            className={`absolute bottom-4 right-4 inline-flex h-10 w-10 items-center justify-center rounded-xl transition-all duration-200 ${
              isListening
                ? "bg-rose-500 text-white shadow-sm ring-4 ring-rose-500/20"
                : "bg-slate-50 text-slate-500 ring-1 ring-slate-200 hover:bg-white hover:text-[#0D7377] hover:ring-[#0D7377]/40"
            }`}
          >
            {isListening && (
              <span className="absolute -right-0.5 -top-0.5 flex h-2.5 w-2.5">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-rose-400 opacity-80" />
                <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-rose-600 ring-1 ring-white" />
              </span>
            )}
            {isListening ? (
              <MicOff className="h-4 w-4" />
            ) : (
              <Mic className="h-4 w-4" />
            )}
          </button>
        )}
      </div>

      {isListening && (
        <div className="flex items-center gap-2 border-t border-rose-100 bg-rose-50/70 px-5 py-2 text-xs font-medium text-rose-700 sm:px-6">
          <span className="h-2 w-2 animate-pulse rounded-full bg-rose-500" />
          Listening… speak clearly to append to your brief.
        </div>
      )}

      {voiceError && (
        <div className="border-t border-rose-100 bg-rose-50/70 px-5 py-2 text-xs font-medium text-rose-700 sm:px-6">
          {voiceError}
        </div>
      )}

      {isVeryShort && (
        <div className="flex items-start gap-2 border-t border-amber-200/70 bg-amber-50/80 px-5 py-2.5 text-xs text-amber-900 sm:px-6">
          <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-600" />
          <span>
            Very short input — add a sentence about deliverables, deadline, or budget for a sharper audit, or click a sample brief above.
          </span>
        </div>
      )}

      {/* Docked Bottom Action Toolbar */}
      <div className="flex flex-col items-stretch justify-between gap-3 border-t border-slate-200/80 bg-slate-50/70 px-4 py-3.5 sm:flex-row sm:items-center sm:px-6">
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            role="switch"
            aria-checked={hidePII}
            aria-label="Hide Personal Details (PII)"
            onClick={() => setHidePII((prev) => !prev)}
            className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-[#0D7377]/30 focus:ring-offset-1 ${
              hidePII ? "bg-[#0D7377]" : "bg-slate-300"
            }`}
          >
            <span
              className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white shadow-sm transition-transform duration-200 ${
                hidePII ? "translate-x-[18px]" : "translate-x-[3px]"
              }`}
            />
          </button>

          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-800">
            <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-[#0D7377]" />
            Hide Personal Details (PII)
          </span>

          {piiAnalysis.maskedCount > 0 ? (
            hidePII ? (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700 ring-1 ring-emerald-600/20 tabular-nums">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                {piiAnalysis.maskedCount} personal{" "}
                {piiAnalysis.maskedCount === 1 ? "detail" : "details"} will be
                scrubbed locally
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-2.5 py-0.5 text-[11px] font-semibold text-amber-800 ring-1 ring-amber-600/20 tabular-nums">
                <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
                {piiAnalysis.maskedCount} personal{" "}
                {piiAnalysis.maskedCount === 1 ? "detail" : "details"} detected
                (unmasked)
              </span>
            )
          ) : (
            <span className="text-[11px] text-slate-500">
              Local browser PII shield ready
            </span>
          )}
        </div>

        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          {rawInput.trim().length > 0 && !isLoading && (
            <button
              type="button"
              onClick={() => {
                setVoiceError(null);
                onReset();
              }}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl px-3.5 py-2.5 text-xs font-semibold text-slate-600 transition-colors hover:bg-slate-200/70 hover:text-slate-900"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Clear
            </button>
          )}

          <button
            type="button"
            disabled={isLoading || rawInput.trim().length === 0}
            onClick={handleSubmit}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#0D7377] px-6 py-3 text-sm font-semibold text-white shadow-md shadow-[#0D7377]/20 transition-all duration-200 hover:bg-[#095d60] hover:shadow-lg hover:shadow-[#0D7377]/25 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-50 disabled:shadow-none disabled:hover:bg-[#0D7377]"
          >
            {isLoading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Auditing client brief…
              </>
            ) : (
              <>
                <Sparkles className="h-4 w-4" />
                Audit Project Brief
              </>
            )}
          </button>
        </div>
      </div>
    </section>
  );
}
