"use client";

import { useEffect, useRef, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  ChevronDown,
  ChevronsUpDown,
  Clock,
  History,
  Loader2,
  LogIn,
  PanelLeft,
  PanelLeftClose,
  RefreshCw,
  Shield,
  ShieldCheck,
  Sparkles,
  SquarePen,
  Trash2,
} from "lucide-react";
import { AccountPopover, UserAvatar } from "@/components/AccountPopover";
import { GoogleMark } from "@/components/AuthHeaderControls";
import type { DemoPreset } from "@/data/demoPresets";
import type {
  AuditHistoryItem,
  AuthUserProfile,
  SaveStatus,
} from "@/lib/historyTypes";

export interface LeftSidebarProps {
  isOpen: boolean;
  onOpen: () => void;
  onClose: () => void;
  openPresetsSignal?: number;
  hidePII: boolean;
  onToggleHidePII: () => void;
  user: AuthUserProfile | null;
  saveStatus: SaveStatus;
  isSigningOut?: boolean;
  presets: DemoPreset[];
  items: AuditHistoryItem[];
  activeRecordId: string | null;
  isLoading: boolean;
  isLoadingMore: boolean;
  error: string | null;
  hasMore: boolean;
  isOpeningItemId: string | null;
  onSignInClick: () => void;
  onSignOutClick: () => void;
  onNewAudit: () => void;
  onSelectPreset: (text: string) => void;
  onSelectItem: (id: string) => void;
  onDeleteItem: (id: string) => Promise<boolean>;
  onLoadMore: () => void;
  onRetryHistory: () => void;
  onRetrySave: () => void;
}

function formatTimestamp(isoString: string): string {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) {
    return "";
  }

  return new Intl.DateTimeFormat(undefined, {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(date);
}

function RailTooltip({ text, hidden = false }: { text: string; hidden?: boolean }) {
  if (hidden) return null;

  return (
    <span
      role="tooltip"
      className="pointer-events-none invisible absolute left-full top-1/2 z-[60] ml-3 -translate-y-1/2 whitespace-nowrap rounded-lg bg-[#14213D] px-2.5 py-1.5 text-xs font-medium text-white opacity-0 shadow-lg ring-1 ring-white/10 transition-all duration-150 group-hover:visible group-hover:opacity-100 group-focus-visible:visible group-focus-visible:opacity-100"
    >
      {text}
    </span>
  );
}

export function LeftSidebar({
  isOpen,
  onOpen,
  onClose,
  openPresetsSignal = 0,
  hidePII,
  onToggleHidePII,
  user,
  saveStatus,
  isSigningOut = false,
  presets,
  items,
  activeRecordId,
  isLoading,
  isLoadingMore,
  error,
  hasMore,
  isOpeningItemId,
  onSignInClick,
  onSignOutClick,
  onNewAudit,
  onSelectPreset,
  onSelectItem,
  onDeleteItem,
  onLoadMore,
  onRetryHistory,
  onRetrySave,
}: LeftSidebarProps) {
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [isPresetsOpen, setIsPresetsOpen] = useState<boolean>(false);
  const [isExpandedAccountOpen, setIsExpandedAccountOpen] =
    useState<boolean>(false);
  const [isRailAccountOpen, setIsRailAccountOpen] = useState<boolean>(false);

  const expandedProfileTriggerRef = useRef<HTMLButtonElement | null>(null);
  const railProfileTriggerRef = useRef<HTMLButtonElement | null>(null);

  // Open the Quick Sample Briefs accordion automatically when triggered from the mini rail.
  useEffect(() => {
    if (openPresetsSignal > 0) {
      setIsPresetsOpen(true);
    }
  }, [openPresetsSignal]);

  // Close rail popover when sidebar expands, and close expanded popover when sidebar closes.
  useEffect(() => {
    if (isOpen) {
      setIsRailAccountOpen(false);
    } else {
      setConfirmDeleteId(null);
      setIsExpandedAccountOpen(false);
    }
  }, [isOpen]);

  // Close popovers if user signs out.
  useEffect(() => {
    if (!user) {
      setIsRailAccountOpen(false);
      setIsExpandedAccountOpen(false);
    }
  }, [user]);

  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onClose();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  const handleOpenWithPresets = () => {
    setIsPresetsOpen(true);
    onOpen();
  };

  const handleConfirmDelete = async (id: string) => {
    setDeletingId(id);
    try {
      const ok = await onDeleteItem(id);
      if (ok) {
        setConfirmDeleteId(null);
      }
    } finally {
      setDeletingId(null);
    }
  };

  const piiTooltip = hidePII
    ? "PII Shield: ON (click to toggle)"
    : "PII Shield: OFF (click to toggle)";

  return (
    <>
      {/* Desktop Persistent Mini Icon Rail (64px) */}
      <nav
        aria-label="Quick navigation rail"
        className="fixed inset-y-0 left-0 z-40 hidden w-16 flex-col md:flex"
      >
        {/* Top Cap matching main header height */}
        <div className="flex h-[61px] shrink-0 items-center justify-center border-b border-white/10 bg-[#14213D]">
          <button
            type="button"
            aria-label="Expand sidebar"
            aria-expanded={isOpen}
            onClick={onOpen}
            className="group relative inline-flex h-10 w-10 items-center justify-center rounded-xl text-slate-200 transition-colors hover:bg-white/10 hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-300"
          >
            <PanelLeft className="h-[18px] w-[18px]" />
            {user && saveStatus === "error" && (
              <span
                aria-hidden="true"
                className="absolute right-1.5 top-1.5 flex h-2 w-2"
              >
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-rose-400 opacity-80" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-rose-500 ring-1 ring-[#14213D]" />
              </span>
            )}
            <RailTooltip text="Expand sidebar" />
          </button>
        </div>

        {/* Rail Body */}
        <div className="flex flex-1 flex-col justify-between border-r border-slate-200/90 bg-white">
          {/* Upper Icon Stack */}
          <div className="flex flex-col items-center gap-2 pt-3">
            {user ? (
              <>
                <button
                  type="button"
                  aria-label="New audit"
                  onClick={onNewAudit}
                  className="group relative inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[#0D7377]/10 text-[#0D7377] transition-all duration-150 hover:bg-[#0D7377] hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0D7377]"
                >
                  <SquarePen className="h-[18px] w-[18px]" />
                  <RailTooltip text="New audit" />
                </button>

                <button
                  type="button"
                  aria-label="Quick Sample Briefs"
                  onClick={handleOpenWithPresets}
                  className="group relative inline-flex h-10 w-10 items-center justify-center rounded-xl text-slate-600 transition-colors hover:bg-slate-100 hover:text-[#14213D] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0D7377]"
                >
                  <Sparkles className="h-[18px] w-[18px]" />
                  <RailTooltip text="Quick Sample Briefs" />
                </button>

                <button
                  type="button"
                  aria-label="Recent Audits"
                  onClick={onOpen}
                  className="group relative inline-flex h-10 w-10 items-center justify-center rounded-xl text-slate-600 transition-colors hover:bg-slate-100 hover:text-[#14213D] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0D7377]"
                >
                  <History className="h-[18px] w-[18px]" />
                  {items.length > 0 && (
                    <span
                      aria-hidden="true"
                      className="absolute right-2 top-2 h-1.5 w-1.5 rounded-full bg-[#0D7377]"
                    />
                  )}
                  <RailTooltip
                    text={
                      items.length > 0
                        ? `Recent Audits (${items.length}${hasMore ? "+" : ""})`
                        : "Recent Audits"
                    }
                  />
                </button>

                <button
                  type="button"
                  aria-label={piiTooltip}
                  aria-pressed={hidePII}
                  onClick={onToggleHidePII}
                  className={`group relative inline-flex h-10 w-10 items-center justify-center rounded-xl transition-all duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0D7377] ${
                    hidePII
                      ? "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200 hover:bg-emerald-100"
                      : "text-slate-500 hover:bg-slate-100 hover:text-[#14213D]"
                  }`}
                >
                  {hidePII ? (
                    <ShieldCheck className="h-[18px] w-[18px]" />
                  ) : (
                    <Shield className="h-[18px] w-[18px]" />
                  )}
                  <RailTooltip text={piiTooltip} />
                </button>
              </>
            ) : (
              <>
                <button
                  type="button"
                  aria-label="New audit"
                  onClick={onNewAudit}
                  className="group relative inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[#0D7377]/10 text-[#0D7377] transition-all duration-150 hover:bg-[#0D7377] hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0D7377]"
                >
                  <SquarePen className="h-[18px] w-[18px]" />
                  <RailTooltip text="New audit" />
                </button>

                <button
                  type="button"
                  aria-label={piiTooltip}
                  aria-pressed={hidePII}
                  onClick={onToggleHidePII}
                  className={`group relative inline-flex h-10 w-10 items-center justify-center rounded-xl transition-all duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0D7377] ${
                    hidePII
                      ? "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200 hover:bg-emerald-100"
                      : "text-slate-500 hover:bg-slate-100 hover:text-[#14213D]"
                  }`}
                >
                  {hidePII ? (
                    <ShieldCheck className="h-[18px] w-[18px]" />
                  ) : (
                    <Shield className="h-[18px] w-[18px]" />
                  )}
                  <RailTooltip text={hidePII ? "PII Shield: ON" : "PII Shield: OFF"} />
                </button>

                <button
                  type="button"
                  aria-label="Sign in for saved history"
                  onClick={onOpen}
                  className="group relative inline-flex h-10 w-10 items-center justify-center rounded-xl text-slate-600 transition-colors hover:bg-slate-100 hover:text-[#14213D] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0D7377]"
                >
                  <History className="h-[18px] w-[18px]" />
                  <RailTooltip text="Sign in for saved history" />
                </button>
              </>
            )}
          </div>

          {/* Pinned Bottom Zone */}
          <div className="flex flex-col items-center gap-2.5 pb-4 pt-2">
            {user ? (
              <>
                <div className="w-8 border-t border-slate-200/80" />

                {saveStatus === "saving" ? (
                  <div
                    role="status"
                    aria-label="Saving changes"
                    className="group relative inline-flex h-9 w-9 items-center justify-center rounded-xl text-[#0D7377]"
                  >
                    <Loader2 className="h-[18px] w-[18px] animate-spin" />
                    <RailTooltip text="Saving changes…" />
                  </div>
                ) : saveStatus === "error" ? (
                  <button
                    type="button"
                    aria-label="Save failed, click to retry"
                    onClick={onRetrySave}
                    className="group relative inline-flex h-9 w-9 items-center justify-center rounded-xl bg-rose-50 text-rose-600 ring-1 ring-rose-200 transition-colors hover:bg-rose-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-rose-500"
                  >
                    <AlertCircle className="h-[18px] w-[18px] animate-pulse" />
                    <RailTooltip text="Save failed — click to retry" />
                  </button>
                ) : (
                  <div
                    role="status"
                    aria-label="All edits saved"
                    className="group relative inline-flex h-9 w-9 items-center justify-center rounded-xl text-emerald-600"
                  >
                    <CheckCircle2 className="h-[18px] w-[18px]" />
                    <RailTooltip text="All edits saved · PII masked" />
                  </div>
                )}

                <div className="relative flex justify-center">
                  <button
                    ref={railProfileTriggerRef}
                    type="button"
                    aria-haspopup="dialog"
                    aria-expanded={isRailAccountOpen}
                    aria-label={`${user.displayName} account menu`}
                    onClick={() => setIsRailAccountOpen((prev) => !prev)}
                    className={`group relative inline-flex rounded-full transition-all duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0D7377] ${
                      isRailAccountOpen
                        ? "ring-2 ring-[#0D7377]/50"
                        : "hover:ring-2 hover:ring-[#0D7377]/40"
                    }`}
                  >
                    <UserAvatar
                      name={user.displayName}
                      avatarUrl={user.avatarUrl}
                      sizeClassName="h-9 w-9"
                      textClassName="text-xs"
                      ringClassName="ring-1 ring-slate-200"
                    />
                    <RailTooltip
                      text={`${user.displayName} · Account`}
                      hidden={isRailAccountOpen}
                    />
                  </button>

                  <AccountPopover
                    isOpen={isRailAccountOpen}
                    onClose={() => setIsRailAccountOpen(false)}
                    user={user}
                    onSignOut={() => {
                      setIsRailAccountOpen(false);
                      onSignOutClick();
                    }}
                    isSigningOut={isSigningOut}
                    placement="right-end"
                    triggerRef={railProfileTriggerRef}
                  />
                </div>
              </>
            ) : (
              <button
                type="button"
                aria-label="Sign in with Google"
                onClick={onOpen}
                className="group relative inline-flex h-10 w-10 items-center justify-center rounded-full bg-[#14213D]/5 text-[#14213D] ring-1 ring-slate-200 transition-colors hover:bg-[#0D7377]/10 hover:text-[#0D7377] hover:ring-[#0D7377]/30 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0D7377]"
              >
                <LogIn className="h-[18px] w-[18px]" />
                <RailTooltip text="Sign in with Google" />
              </button>
            )}
          </div>
        </div>
      </nav>

      {/* Expanded Slide-Over Sidebar Overlay */}
      <div
        aria-hidden={!isOpen}
        className={`fixed inset-0 z-50 transition-[visibility] duration-300 ${
          isOpen ? "visible" : "pointer-events-none invisible"
        }`}
      >
        {/* Backdrop Scrim */}
        <button
          type="button"
          aria-label="Close workspace sidebar"
          tabIndex={isOpen ? 0 : -1}
          onClick={onClose}
          className={`fixed inset-0 bg-slate-950/35 backdrop-blur-[2px] transition-opacity duration-300 ${
            isOpen ? "opacity-100" : "opacity-0"
          }`}
        />

        {/* Slide-Over Sidebar Panel */}
        <aside
          role={isOpen ? "dialog" : undefined}
          aria-modal={isOpen ? true : undefined}
          aria-label="Workspace sidebar"
          className={`fixed bottom-0 left-0 top-0 z-10 flex w-[88vw] max-w-[320px] flex-col border-r border-slate-200/90 bg-white shadow-2xl transition-transform duration-300 ease-out sm:w-[300px] ${
            isOpen ? "translate-x-0" : "-translate-x-full"
          }`}
        >
          {/* Sidebar Top Bar */}
          <div className="flex h-[61px] shrink-0 items-center justify-between gap-2 border-b border-white/10 bg-[#14213D] px-4 text-white">
            <div className="flex min-w-0 items-center gap-2.5">
              <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#0D7377] text-white shadow-sm ring-1 ring-white/15">
                <ShieldCheck className="h-4 w-4" />
              </span>
              <span className="truncate text-base font-bold tracking-tight text-white">
                BriefReady
              </span>
            </div>

            <button
              type="button"
              onClick={onClose}
              tabIndex={isOpen ? 0 : -1}
              aria-label="Collapse navigation sidebar"
              className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-slate-200 transition-colors hover:bg-white/15 hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-300"
            >
              <PanelLeftClose className="h-4 w-4" />
            </button>
          </div>

          {!user ? (
            /* Guest Mode View */
            <div className="flex flex-1 flex-col overflow-y-auto p-4">
              <div className="rounded-2xl border border-slate-200/90 bg-gradient-to-b from-[#0D7377]/[0.07] via-white to-slate-50/70 p-5 shadow-sm">
                <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-[#0D7377]/10 text-[#0D7377] ring-1 ring-[#0D7377]/20">
                  <Sparkles className="h-5 w-5" />
                </span>

                <h2 className="mt-4 text-lg font-bold leading-snug tracking-tight text-[#14213D]">
                  Save &amp; revisit every brief
                </h2>

                <p className="mt-2 text-[13px] leading-relaxed text-slate-600">
                  You&apos;re currently in Guest Mode — your audit clears when you leave. Sign in with Google to automatically save PII-masked briefs, sync edits across sessions, and pick up right where you left off.
                </p>

                <ul className="mt-5 space-y-3">
                  <li className="flex items-start gap-2.5 text-xs text-slate-700">
                    <span className="mt-0.5 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-white text-[#0D7377] ring-1 ring-slate-200/80">
                      <History className="h-3.5 w-3.5" />
                    </span>
                    <span className="pt-1 font-medium leading-snug">
                      Unlimited auto-saved audit history
                    </span>
                  </li>
                  <li className="flex items-start gap-2.5 text-xs text-slate-700">
                    <span className="mt-0.5 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-white text-[#0D7377] ring-1 ring-slate-200/80">
                      <ShieldCheck className="h-3.5 w-3.5" />
                    </span>
                    <span className="pt-1 font-medium leading-snug">
                      Personal details masked before storage
                    </span>
                  </li>
                  <li className="flex items-start gap-2.5 text-xs text-slate-700">
                    <span className="mt-0.5 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-white text-[#0D7377] ring-1 ring-slate-200/80">
                      <RefreshCw className="h-3.5 w-3.5" />
                    </span>
                    <span className="pt-1 font-medium leading-snug">
                      Resume &amp; edit briefs across devices
                    </span>
                  </li>
                </ul>

                <button
                  type="button"
                  tabIndex={isOpen ? 0 : -1}
                  onClick={() => {
                    onClose();
                    onSignInClick();
                  }}
                  className="mt-6 inline-flex w-full items-center justify-center gap-2.5 rounded-xl bg-[#14213D] px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition-all duration-150 hover:bg-[#1e3159] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0D7377] focus-visible:ring-offset-2"
                >
                  <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-white p-0.5">
                    <GoogleMark />
                  </span>
                  <span>Sign in with Google</span>
                </button>
              </div>
            </div>
          ) : (
            /* Signed-In View: 3 Vertical Zones */
            <div className="flex min-h-0 flex-1 flex-col">
              {/* Zone 1: Top Action Group */}
              <div className="shrink-0 space-y-1.5 border-b border-slate-100 p-3">
                <button
                  type="button"
                  tabIndex={isOpen ? 0 : -1}
                  onClick={onNewAudit}
                  className="inline-flex w-full items-center gap-2.5 rounded-xl bg-[#0D7377] px-3.5 py-2.5 text-sm font-semibold text-white shadow-sm shadow-[#0D7377]/20 transition-all duration-150 hover:-translate-y-px hover:bg-[#095d60] hover:shadow-md focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0D7377] focus-visible:ring-offset-2"
                >
                  <SquarePen className="h-4 w-4 shrink-0" />
                  <span>New audit</span>
                </button>

                <div className="rounded-xl border border-slate-200/70 bg-slate-50/70">
                  <button
                    type="button"
                    tabIndex={isOpen ? 0 : -1}
                    aria-expanded={isPresetsOpen}
                    onClick={() => setIsPresetsOpen((prev) => !prev)}
                    className="flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2 text-left text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-100 hover:text-[#14213D] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0D7377]"
                  >
                    <span className="flex min-w-0 items-center gap-2">
                      <Sparkles className="h-3.5 w-3.5 shrink-0 text-[#0D7377]" />
                      <span className="truncate">Quick Sample Briefs</span>
                    </span>
                    <ChevronDown
                      className={`h-3.5 w-3.5 shrink-0 text-slate-400 transition-transform duration-200 ${
                        isPresetsOpen ? "rotate-180" : ""
                      }`}
                    />
                  </button>

                  {isPresetsOpen && (
                    <ul className="space-y-1 border-t border-slate-200/60 p-1.5">
                      {presets.map((preset) => (
                        <li key={preset.id}>
                          <button
                            type="button"
                            tabIndex={isOpen ? 0 : -1}
                            onClick={() => onSelectPreset(preset.text)}
                            className="flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left text-xs font-medium text-slate-700 transition-colors hover:bg-white hover:text-[#0D7377] hover:shadow-sm focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0D7377]"
                          >
                            <span className="truncate">{preset.label}</span>
                            <span className="shrink-0 rounded-full bg-slate-200/70 px-2 py-0.5 text-[10px] font-semibold text-slate-600">
                              {preset.badge}
                            </span>
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                {/* PII Privacy Shield Quick-Toggle Row (1-to-1 with collapsed rail) */}
                <button
                  type="button"
                  role="switch"
                  aria-checked={hidePII}
                  tabIndex={isOpen ? 0 : -1}
                  onClick={onToggleHidePII}
                  className="flex w-full items-center justify-between gap-2 rounded-xl border border-slate-200/70 bg-slate-50/70 px-3 py-2 text-left text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-100 hover:text-[#14213D] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0D7377]"
                >
                  <span className="flex min-w-0 items-center gap-2">
                    {hidePII ? (
                      <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
                    ) : (
                      <Shield className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                    )}
                    <span className="truncate">PII Privacy Shield</span>
                  </span>
                  <span
                    className={`inline-flex shrink-0 items-center rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide ${
                      hidePII
                        ? "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200"
                        : "bg-slate-200/80 text-slate-600"
                    }`}
                  >
                    {hidePII ? "ON" : "OFF"}
                  </span>
                </button>
              </div>

              {/* Zone 2: Scrollable Recent Audits History */}
              <div className="flex min-h-0 flex-1 flex-col">
                <div className="flex shrink-0 items-center justify-between px-4 pb-2 pt-3">
                  <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                    <History className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                    <span>Recent Audits</span>
                  </div>
                  <span className="inline-flex items-center rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold tabular-nums text-slate-600 ring-1 ring-slate-200/70">
                    {items.length}
                    {hasMore ? "+" : ""}
                  </span>
                </div>

                <div className="flex-1 overflow-y-auto px-3 pb-3">
                  {error && (
                    <div
                      role="alert"
                      className="mb-2.5 flex flex-wrap items-center justify-between gap-2 rounded-xl border-l-[3px] border-l-rose-500 bg-rose-50 p-3 text-xs text-rose-900 ring-1 ring-rose-200/80"
                    >
                      <div className="flex min-w-0 items-start gap-2">
                        <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-rose-600" />
                        <span className="font-medium">{error}</span>
                      </div>
                      <button
                        type="button"
                        tabIndex={isOpen ? 0 : -1}
                        onClick={onRetryHistory}
                        className="shrink-0 rounded-md bg-white px-2.5 py-1 text-[11px] font-semibold text-rose-700 ring-1 ring-rose-200 transition-colors hover:bg-rose-100"
                      >
                        Retry
                      </button>
                    </div>
                  )}

                  {isLoading ? (
                    <div className="space-y-2" aria-label="Loading history">
                      {[0, 1, 2, 3, 4].map((idx) => (
                        <div
                          key={idx}
                          className="animate-pulse rounded-xl border border-slate-200/70 bg-slate-50 p-3"
                        >
                          <div className="h-3.5 w-4/5 rounded bg-slate-200" />
                          <div className="mt-2 h-2.5 w-1/3 rounded bg-slate-200/80" />
                        </div>
                      ))}
                    </div>
                  ) : items.length === 0 ? (
                    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-200 bg-slate-50/70 px-4 py-10 text-center">
                      <span className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-white text-[#0D7377] shadow-sm ring-1 ring-slate-200">
                        <History className="h-4 w-4" />
                      </span>
                      <p className="mt-3 text-sm font-bold text-[#14213D]">
                        No saved audits yet
                      </p>
                      <p className="mt-1 text-xs leading-relaxed text-slate-500">
                        Run an audit while signed in and it will appear here automatically.
                      </p>
                    </div>
                  ) : (
                    <ul className="space-y-1.5">
                      {items.map((item) => {
                        const isActive = item.id === activeRecordId;
                        const isConfirming = confirmDeleteId === item.id;
                        const isDeleting = deletingId === item.id;
                        const isOpening = isOpeningItemId === item.id;

                        return (
                          <li
                            key={item.id}
                            className={`group relative overflow-hidden rounded-xl border transition-all ${
                              isActive
                                ? "border-[#0D7377]/35 border-l-[3px] border-l-[#0D7377] bg-[#0D7377]/[0.07] shadow-sm"
                                : "border-transparent bg-white hover:border-slate-200/90 hover:bg-slate-50/90"
                            }`}
                          >
                            <div className="flex items-start gap-1.5 p-2.5">
                              <button
                                type="button"
                                tabIndex={isOpen ? 0 : -1}
                                disabled={isOpening || isDeleting}
                                onClick={() => onSelectItem(item.id)}
                                className="min-w-0 flex-1 text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0D7377] focus-visible:ring-offset-1 disabled:opacity-60"
                              >
                                <p
                                  className={`line-clamp-2 text-[13px] font-semibold leading-snug ${
                                    isActive
                                      ? "text-[#14213D]"
                                      : "text-slate-800"
                                  }`}
                                >
                                  {item.title}
                                </p>
                                <div className="mt-1 flex items-center gap-1.5 text-[11px] font-medium text-slate-500">
                                  {isOpening ? (
                                    <>
                                      <Loader2 className="h-3 w-3 animate-spin text-[#0D7377]" />
                                      <span>Opening…</span>
                                    </>
                                  ) : (
                                    <>
                                      <Clock className="h-3 w-3 shrink-0 text-slate-400" />
                                      <span>{formatTimestamp(item.created_at)}</span>
                                    </>
                                  )}
                                </div>
                              </button>

                              {!isConfirming && (
                                <button
                                  type="button"
                                  tabIndex={isOpen ? 0 : -1}
                                  onClick={() => setConfirmDeleteId(item.id)}
                                  aria-label={`Delete audit ${item.title}`}
                                  className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-rose-50 hover:text-rose-600 focus:outline-none focus-visible:ring-2 focus-visible:ring-rose-500"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              )}
                            </div>

                            {isConfirming && (
                              <div className="flex items-center justify-between gap-2 border-t border-rose-100 bg-rose-50/80 px-3 py-2">
                                <span className="text-[11px] font-semibold text-rose-800">
                                  Delete?
                                </span>
                                <div className="flex items-center gap-1.5">
                                  <button
                                    type="button"
                                    tabIndex={isOpen ? 0 : -1}
                                    disabled={isDeleting}
                                    onClick={() => {
                                      void handleConfirmDelete(item.id);
                                    }}
                                    className="inline-flex items-center gap-1 rounded-md bg-rose-600 px-2.5 py-1 text-[11px] font-semibold text-white transition-colors hover:bg-rose-700 disabled:opacity-60"
                                  >
                                    {isDeleting && (
                                      <Loader2 className="h-3 w-3 animate-spin" />
                                    )}
                                    Confirm
                                  </button>
                                  <button
                                    type="button"
                                    tabIndex={isOpen ? 0 : -1}
                                    disabled={isDeleting}
                                    onClick={() => setConfirmDeleteId(null)}
                                    className="rounded-md bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-600 ring-1 ring-slate-200 transition-colors hover:bg-slate-100 disabled:opacity-60"
                                  >
                                    Cancel
                                  </button>
                                </div>
                              </div>
                            )}
                          </li>
                        );
                      })}
                    </ul>
                  )}

                  {hasMore && !isLoading && (
                    <div className="mt-3 flex justify-center">
                      <button
                        type="button"
                        tabIndex={isOpen ? 0 : -1}
                        disabled={isLoadingMore}
                        onClick={onLoadMore}
                        className="inline-flex items-center gap-2 rounded-xl bg-slate-100 px-4 py-2 text-xs font-semibold text-[#14213D] ring-1 ring-slate-200 transition-colors hover:bg-slate-200/80 disabled:opacity-60"
                      >
                        {isLoadingMore && (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        )}
                        Load more
                      </button>
                    </div>
                  )}
                </div>
              </div>

              {/* Zone 3: Pinned Sync Status Card + Clickable Profile Footer */}
              <div className="shrink-0 bg-white">
                <div className="mx-3 mb-2.5 rounded-xl border border-slate-200/80 bg-slate-50/80 px-3 py-2.5">
                  <div className="flex items-center gap-2 text-xs font-medium">
                    {saveStatus === "saving" ? (
                      <>
                        <Loader2 className="h-3.5 w-3.5 shrink-0 animate-spin text-[#0D7377]" />
                        <span className="text-slate-700">Saving changes…</span>
                      </>
                    ) : saveStatus === "error" ? (
                      <button
                        type="button"
                        tabIndex={isOpen ? 0 : -1}
                        onClick={onRetrySave}
                        className="inline-flex items-center gap-1.5 font-semibold text-rose-700 transition-colors hover:text-rose-800 focus:outline-none focus-visible:underline"
                      >
                        <AlertCircle className="h-3.5 w-3.5 shrink-0 text-rose-600" />
                        <span>Save failed — Retry</span>
                      </button>
                    ) : (
                      <>
                        <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
                        <span className="text-slate-700">All edits saved</span>
                      </>
                    )}
                  </div>

                  <div className="mt-1.5 flex items-center gap-1.5 text-[11px] font-medium text-slate-500">
                    <ShieldCheck className="h-3 w-3 shrink-0 text-[#0D7377]" />
                    <span>Saved to history &middot; PII masked</span>
                  </div>
                </div>

                <div className="relative border-t border-slate-200/80 p-2.5">
                  <AccountPopover
                    isOpen={isExpandedAccountOpen}
                    onClose={() => setIsExpandedAccountOpen(false)}
                    user={user}
                    onSignOut={() => {
                      setIsExpandedAccountOpen(false);
                      onSignOutClick();
                    }}
                    isSigningOut={isSigningOut}
                    placement="top-start"
                    triggerRef={expandedProfileTriggerRef}
                  />

                  <button
                    ref={expandedProfileTriggerRef}
                    type="button"
                    tabIndex={isOpen ? 0 : -1}
                    aria-haspopup="dialog"
                    aria-expanded={isExpandedAccountOpen}
                    onClick={() => setIsExpandedAccountOpen((prev) => !prev)}
                    className={`flex w-full items-center gap-2.5 rounded-xl px-2 py-2 text-left transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0D7377] ${
                      isExpandedAccountOpen
                        ? "bg-slate-100"
                        : "hover:bg-slate-100/80"
                    }`}
                  >
                    <UserAvatar
                      name={user.displayName}
                      avatarUrl={user.avatarUrl}
                      sizeClassName="h-8 w-8"
                      textClassName="text-xs"
                      ringClassName="ring-1 ring-slate-200"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-bold text-[#14213D]">
                        {user.displayName}
                      </p>
                      {user.email && (
                        <p className="truncate text-[11px] text-slate-500">
                          {user.email}
                        </p>
                      )}
                    </div>
                    <ChevronsUpDown className="h-4 w-4 shrink-0 text-slate-400" />
                  </button>
                </div>
              </div>
            </div>
          )}
        </aside>
      </div>
    </>
  );
}
