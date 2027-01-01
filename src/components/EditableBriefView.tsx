"use client";

import { useEffect, useRef, useState } from "react";
import {
  Check,
  CheckCircle2,
  ClipboardCheck,
  ClipboardList,
  Copy,
  Lock,
} from "lucide-react";
import { formatInternalBrief } from "@/lib/copyFormatter";
import type { BriefAuditResponse, DraftBrief } from "@/lib/schema";

export type EditableBriefSection = "all" | "brief" | "checklist";

export interface EditableBriefViewProps {
  auditData: BriefAuditResponse;
  onUpdateBriefField: (field: keyof DraftBrief, value: string) => void;
  onUpdateChecklistItem: (id: string, text: string) => void;
  onToggleChecklistStatus: (id: string) => void;
  onCopied?: (message: string) => void;
  section?: EditableBriefSection;
}

const BRIEF_FIELD_CONFIG: ReadonlyArray<{
  key: keyof DraftBrief;
  label: string;
  placeholder: string;
  fullWidth?: boolean;
}> = [
  {
    key: "projectGoal",
    label: "Project Goal",
    placeholder: "Define the business outcome or primary user goal...",
    fullWidth: true,
  },
  {
    key: "pagesOrScreens",
    label: "Pages or Screens",
    placeholder: "List exact pages, routes, or app screens in scope...",
  },
  {
    key: "coreFeatures",
    label: "Core Features",
    placeholder: "Specify key flows, integrations, and v1 boundaries...",
  },
  {
    key: "contentOwnership",
    label: "Content Ownership",
    placeholder: "Who delivers copy, photos, logo & by when?",
  },
  {
    key: "deadline",
    label: "Deadline",
    placeholder: "Exact launch date, milestones, and timezone...",
  },
  {
    key: "budget",
    label: "Budget",
    placeholder: "Confirmed fee, taxes, and third-party cost ownership...",
  },
  {
    key: "definitionOfDone",
    label: "Definition of Done",
    placeholder: "Acceptance criteria, QA sign-off, revision cap & handover...",
  },
];

function isLockedValue(value: string): boolean {
  return value.trim().toLowerCase() === "to be confirmed";
}

export function EditableBriefView({
  auditData,
  onUpdateBriefField,
  onUpdateChecklistItem,
  onToggleChecklistStatus,
  onCopied,
  section = "all",
}: EditableBriefViewProps) {
  const [copied, setCopied] = useState<boolean>(false);
  const copyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) {
        clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  const lockedCount = BRIEF_FIELD_CONFIG.filter(({ key }) =>
    isLockedValue(auditData.draftBrief[key])
  ).length;

  const totalChecklistCount = auditData.deliverablesChecklist.length;
  const confirmedChecklistCount = auditData.deliverablesChecklist.filter(
    (item) => item.status === "Confirmed"
  ).length;
  const checklistProgress =
    totalChecklistCount > 0
      ? Math.round((confirmedChecklistCount / totalChecklistCount) * 100)
      : 0;

  const handleCopy = async () => {
    const formatted = formatInternalBrief(auditData);
    try {
      await navigator.clipboard.writeText(formatted);
    } catch {
      const fallback = document.createElement("textarea");
      fallback.value = formatted;
      fallback.style.position = "fixed";
      fallback.style.opacity = "0";
      document.body.appendChild(fallback);
      fallback.select();
      document.execCommand("copy");
      document.body.removeChild(fallback);
    }

    setCopied(true);
    onCopied?.("Full Brief & Deliverables copied to clipboard.");

    if (copyTimerRef.current !== null) {
      clearTimeout(copyTimerRef.current);
    }
    copyTimerRef.current = setTimeout(() => {
      setCopied(false);
    }, 2000);
  };

  const showBrief = section === "all" || section === "brief";
  const showChecklist = section === "all" || section === "checklist";

  const [goalField, ...gridFields] = BRIEF_FIELD_CONFIG;

  const renderSpecCell = (field: (typeof BRIEF_FIELD_CONFIG)[number]) => {
    const value = auditData.draftBrief[field.key];
    const isLocked = isLockedValue(value);
    const isEmpty = value.trim().length === 0;
    const isConfirmed = !isLocked && !isEmpty;

    return (
      <div
        key={field.key}
        className={`p-4 transition-colors sm:p-5 ${
          field.fullWidth ? "md:col-span-2" : ""
        } ${
          isLocked
            ? "border-l-[3px] border-l-amber-400 bg-amber-50/75"
            : "bg-white"
        }`}
      >
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
          <label
            htmlFor={`brief-field-${field.key}`}
            className="text-[11px] font-semibold uppercase tracking-wider text-slate-500"
          >
            {field.label}
          </label>

          {isLocked ? (
            <span className="inline-flex items-center gap-1 rounded-full bg-amber-100/90 px-2.5 py-0.5 text-[11px] font-semibold text-amber-800 ring-1 ring-amber-400/50">
              <Lock className="h-3 w-3" />
              Locked — Awaiting Client
            </span>
          ) : isConfirmed ? (
            <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700">
              <Check className="h-3.5 w-3.5" />
              Confirmed
            </span>
          ) : (
            <span className="text-[11px] font-medium text-slate-400">
              Empty
            </span>
          )}
        </div>

        <textarea
          id={`brief-field-${field.key}`}
          rows={field.fullWidth ? 2 : 3}
          value={value}
          placeholder={field.placeholder}
          onChange={(e) => onUpdateBriefField(field.key, e.target.value)}
          className={`w-full resize-y rounded-lg border px-2.5 py-1.5 text-sm leading-relaxed text-slate-900 placeholder:text-slate-400 transition-colors focus:border-[#0D7377]/40 focus:outline-none focus:ring-2 focus:ring-[#0D7377]/20 ${
            isLocked
              ? "border-amber-200/80 bg-white/85 hover:bg-white focus:bg-white"
              : "border-transparent bg-transparent hover:bg-slate-50/80 focus:bg-white"
          }`}
        />
      </div>
    );
  };

  return (
    <div className="space-y-6">
      {/* Unified Header */}
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 pb-5">
        <div className="min-w-0">
          <div className="flex items-center gap-2.5">
            <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#14213D]/10 text-[#14213D]">
              <ClipboardCheck className="h-4 w-4" />
            </span>
            <h3 className="text-lg font-bold tracking-tight text-[#14213D]">
              Project Brief &amp; Deliverables
            </h3>
          </div>
          <p className="mt-1.5 text-sm text-slate-600 tabular-nums">
            {lockedCount > 0
              ? `${lockedCount} locked · `
              : "All 7 brief fields confirmed · "}
            {confirmedChecklistCount}/{totalChecklistCount} deliverables signed
            off
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            void handleCopy();
          }}
          className={`inline-flex shrink-0 items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold shadow-sm transition-all duration-200 ${
            copied
              ? "bg-emerald-600 text-white"
              : "bg-[#14213D] text-white hover:bg-[#1e3159]"
          }`}
        >
          {copied ? (
            <>
              <Check className="h-4 w-4" />
              Copied!
            </>
          ) : (
            <>
              <Copy className="h-4 w-4" />
              Copy Full Brief &amp; Deliverables
            </>
          )}
        </button>
      </div>

      {/* Part 1: Structured Project Brief Spec-Sheet Grid */}
      {showBrief && (
        <div className="space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              Structured Project Brief (7 Fields)
            </p>
            <span className="text-[11px] text-slate-400">
              Editing unlocked fields updates Readiness Score live
            </span>
          </div>

          <div className="grid grid-cols-1 gap-px overflow-hidden rounded-2xl border border-slate-300/80 bg-slate-200/90 md:grid-cols-2">
            {renderSpecCell(goalField)}
            {gridFields.map((field) => renderSpecCell(field))}
          </div>
        </div>
      )}

      {/* Part 2: Deliverables Checklist */}
      {showChecklist && (
        <div
          className={
            showBrief ? "mt-6 space-y-3 border-t border-slate-200 pt-6" : "space-y-3"
          }
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              Deliverables Checklist
            </p>
            {totalChecklistCount > 0 ? (
              <span className="text-xs font-semibold text-[#0D7377] tabular-nums">
                {confirmedChecklistCount} / {totalChecklistCount} confirmed (
                {checklistProgress}%)
              </span>
            ) : (
              <span className="text-xs font-medium text-slate-400 tabular-nums">
                0 deliverables
              </span>
            )}
          </div>

          {totalChecklistCount === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50/70 p-6 text-center">
              <span className="mx-auto inline-flex h-10 w-10 items-center justify-center rounded-xl bg-white text-slate-400 ring-1 ring-slate-200/90">
                <ClipboardList className="h-5 w-5" />
              </span>
              <h4 className="mt-3 text-sm font-bold tracking-tight text-[#14213D]">
                No Concrete Deliverables Extracted Yet
              </h4>
              <p className="mx-auto mt-1.5 max-w-md text-xs leading-relaxed text-slate-500">
                BriefReady refuses to invent deliverables from vague requests. Once the client answers your follow-up questions, update the locked brief fields above.
              </p>
            </div>
          ) : (
            <>
              <div
                role="progressbar"
                aria-valuenow={checklistProgress}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-label="Deliverables sign-off progress"
                className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100"
              >
                <div
                  className="h-full rounded-full bg-gradient-to-r from-[#0D7377] to-emerald-500 transition-all duration-500 ease-out"
                  style={{ width: `${checklistProgress}%` }}
                />
              </div>

              <ul className="divide-y divide-slate-200/80 overflow-hidden rounded-xl border border-slate-200/90 bg-white">
                {auditData.deliverablesChecklist.map((item) => {
                  const isItemConfirmed = item.status === "Confirmed";

                  return (
                    <li
                      key={item.id}
                      className="flex flex-wrap items-center gap-2.5 px-3.5 py-2.5 transition-colors hover:bg-slate-50/70 sm:flex-nowrap sm:px-4"
                    >
                      <input
                        type="text"
                        value={item.item}
                        aria-label={`Deliverable item ${item.id}`}
                        onChange={(e) =>
                          onUpdateChecklistItem(item.id, e.target.value)
                        }
                        className="min-w-0 flex-1 rounded-md border border-transparent bg-transparent px-2 py-1.5 text-sm text-slate-800 transition-colors focus:border-slate-200 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0D7377]/20"
                      />

                      <button
                        type="button"
                        onClick={() => onToggleChecklistStatus(item.id)}
                        className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-3 py-1 text-xs font-semibold transition-colors ${
                          isItemConfirmed
                            ? "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-600/20 hover:bg-emerald-100"
                            : "bg-amber-50 text-amber-800 ring-1 ring-amber-600/20 hover:bg-amber-100"
                        }`}
                      >
                        {isItemConfirmed ? (
                          <>
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            Confirmed
                          </>
                        ) : (
                          <>
                            <Lock className="h-3 w-3" />
                            Pending
                          </>
                        )}
                      </button>
                    </li>
                  );
                })}
              </ul>
            </>
          )}
        </div>
      )}
    </div>
  );
}
