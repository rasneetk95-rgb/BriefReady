"use client";

import { useState } from "react";
import {
  AlertTriangle,
  ArrowDown,
  Check,
  CheckCircle2,
  ShieldCheck,
  Snowflake,
  Waves,
} from "lucide-react";
import type { BriefAuditResponse } from "@/lib/schema";

type ConflictItem = BriefAuditResponse["conflicts"][number];
type IcebergWarning = BriefAuditResponse["icebergWarnings"][number];

export type AlertsBannerMode = "all" | "conflicts" | "icebergs";

export interface AlertsBannerProps {
  conflicts: ConflictItem[];
  icebergWarnings: IcebergWarning[];
  mode?: AlertsBannerMode;
}

const CONFLICT_CHECKS: ReadonlyArray<{
  id: string;
  label: string;
  detail: string;
}> = [
  {
    id: "timeline",
    label: "Timeline vs. Scope",
    detail:
      "No clash found between requested delivery speed and technical build scope.",
  },
  {
    id: "budget",
    label: "Budget vs. Features",
    detail:
      "Requested feature complexity does not contradict the stated budget range.",
  },
  {
    id: "pages",
    label: "Page Count vs. Complexity",
    detail:
      "Listed page or screen count aligns consistently with the described user flows.",
  },
];

const ICEBERG_SCANS: ReadonlyArray<{
  id: string;
  label: string;
  detail: string;
}> = [
  {
    id: "auth",
    label: "Authentication & Roles",
    detail:
      "Scans for casual asks like 'add login', signup, OTP, or role permissions that require backend auth and security.",
  },
  {
    id: "payments",
    label: "Payment Gateways",
    detail:
      "Flags checkout, subscriptions, refunds, GST invoices, and webhook handling hidden behind 'take payments'.",
  },
  {
    id: "admin",
    label: "Admin Dashboards",
    detail:
      "Watches for 'simple dashboard' or CMS phrases that imply CRUD panels, analytics, and moderation tools.",
  },
  {
    id: "integrations",
    label: "Third-Party Integrations",
    detail:
      "Catches WhatsApp, CRM, Maps, or inventory sync asks carrying API quotas, approvals, and ongoing maintenance.",
  },
];

export function splitComplexityItems(
  rawInput: string | ReadonlyArray<string>
): string[] {
  if (Array.isArray(rawInput)) {
    const entries = rawInput
      .map((entry) => entry.trim().replace(/\.$/, ""))
      .filter((entry) => entry.length > 0);
    if (entries.length === 1) {
      return splitComplexityItems(entries[0]);
    }
    return entries.map((item) => item.charAt(0).toUpperCase() + item.slice(1));
  }

  const cleaned = (typeof rawInput === "string" ? rawInput : "").trim().replace(/\.$/, "");
  if (!cleaned) return [];

  const impliesIndex = cleaned.toLowerCase().indexOf(" implies ");
  const body =
    impliesIndex !== -1
      ? cleaned.slice(impliesIndex + " implies ".length)
      : cleaned;

  const parts: string[] = [];
  let buffer = "";
  let parenDepth = 0;

  for (let i = 0; i < body.length; i += 1) {
    const char = body[i];
    if (char === "(") {
      parenDepth += 1;
      buffer += char;
    } else if (char === ")") {
      parenDepth = Math.max(0, parenDepth - 1);
      buffer += char;
    } else if ((char === "," || char === ";") && parenDepth === 0) {
      const item = buffer.trim().replace(/^and\s+/i, "");
      if (item) parts.push(item);
      buffer = "";
    } else {
      buffer += char;
    }
  }

  const tail = buffer.trim().replace(/^and\s+/i, "");
  if (tail) parts.push(tail);

  return parts.map((item) => item.charAt(0).toUpperCase() + item.slice(1));
}

export function AlertsBanner({
  conflicts,
  icebergWarnings,
  mode = "all",
}: AlertsBannerProps) {
  const [activeConflictCheck, setActiveConflictCheck] = useState<string | null>(
    null
  );
  const [activeIcebergScan, setActiveIcebergScan] = useState<string | null>(
    null
  );

  const showConflicts = mode === "all" || mode === "conflicts";
  const showIcebergs = mode === "all" || mode === "icebergs";

  if (mode === "all" && conflicts.length === 0 && icebergWarnings.length === 0) {
    return null;
  }

  const selectedConflictDetail = CONFLICT_CHECKS.find(
    (c) => c.id === activeConflictCheck
  );
  const selectedIcebergDetail = ICEBERG_SCANS.find(
    (s) => s.id === activeIcebergScan
  );

  return (
    <div className="space-y-4">
      {showConflicts &&
        (conflicts.length === 0 && mode === "conflicts" ? (
          <article className="overflow-hidden rounded-2xl border-l-4 border-l-emerald-500 bg-white shadow-sm ring-1 ring-emerald-200/90">
            <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4">
              <div className="flex min-w-0 items-center gap-3">
                <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 ring-1 ring-emerald-600/20">
                  <ShieldCheck className="h-5 w-5" />
                </span>
                <div className="min-w-0">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-emerald-700">
                    Conflict &amp; Trap Check &middot; Passed
                  </p>
                  <h3 className="text-base font-bold tracking-tight text-[#14213D]">
                    No Scope Contradictions Detected
                  </h3>
                </div>
              </div>

              <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700 ring-1 ring-emerald-600/20 tabular-nums">
                <CheckCircle2 className="h-3.5 w-3.5" />0 Conflicts &middot;
                Aligned
              </span>
            </div>

            <p className="px-5 pb-3 text-sm text-slate-600">
              Timeline, budget, and feature requests align cleanly without clashing commitments.
            </p>

            <div className="space-y-2.5 px-5 pb-4">
              <div className="flex flex-wrap gap-2">
                {CONFLICT_CHECKS.map((check) => {
                  const isOpen = activeConflictCheck === check.id;
                  return (
                    <button
                      key={check.id}
                      type="button"
                      aria-expanded={isOpen}
                      onClick={() =>
                        setActiveConflictCheck((prev) =>
                          prev === check.id ? null : check.id
                        )
                      }
                      className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold transition-all ${
                        isOpen
                          ? "bg-emerald-600 text-white shadow-sm"
                          : "bg-emerald-50/70 text-emerald-800 ring-1 ring-emerald-600/20 hover:bg-emerald-100/80"
                      }`}
                    >
                      <Check className="h-3 w-3 shrink-0" />
                      {check.label}
                    </button>
                  );
                })}
              </div>

              {selectedConflictDetail && (
                <p className="rounded-lg border border-emerald-200/70 bg-emerald-50/50 px-3.5 py-2 text-xs leading-relaxed text-emerald-900">
                  {selectedConflictDetail.detail}
                </p>
              )}
            </div>
          </article>
        ) : (
          conflicts.map((conflict, index) => (
          <article
            key={`conflict-${conflict.title}-${index}`}
            className="overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-rose-200/90"
          >
            {/* Header Bar */}
            <div className="flex flex-wrap items-center gap-3 border-b border-rose-100 bg-rose-50/80 px-5 py-3.5">
              <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-rose-600 text-white shadow-sm">
                <AlertTriangle className="h-4 w-4" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-rose-700">
                  Red Conflict Alert
                </p>
                <h3 className="mt-0.5 text-base font-bold tracking-tight text-[#14213D]">
                  {conflict.title}
                </h3>
              </div>
            </div>

            {/* Visual Clash Comparison */}
            <div className="p-5">
              <div className="relative grid grid-cols-1 items-stretch gap-3 sm:grid-cols-2 sm:gap-5">
                <div className="min-w-0 rounded-xl border border-slate-200/80 border-l-[3px] border-l-rose-400 bg-slate-50/90 p-4">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                    Client Statement A
                  </p>
                  <p className="mt-1.5 break-words text-sm italic leading-relaxed text-slate-800">
                    &ldquo;{conflict.quoteA}&rdquo;
                  </p>
                </div>

                <div className="flex items-center justify-center sm:hidden">
                  <span className="inline-flex h-7 items-center justify-center rounded-full bg-rose-600 px-3 text-[11px] font-bold tracking-wide text-white shadow-sm">
                    VS
                  </span>
                </div>

                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute left-1/2 top-1/2 z-10 hidden h-9 w-9 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-rose-600 text-[11px] font-bold text-white shadow-sm ring-4 ring-white sm:flex"
                >
                  VS
                </span>

                <div className="min-w-0 rounded-xl border border-slate-200/80 border-l-[3px] border-l-rose-600 bg-slate-50/90 p-4">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-rose-700">
                    Clashes With Statement B
                  </p>
                  <p className="mt-1.5 break-words text-sm italic leading-relaxed text-slate-800">
                    &ldquo;{conflict.quoteB}&rdquo;
                  </p>
                </div>
              </div>
            </div>

            {/* Resolution Takeaway Strip */}
            <div className="px-5 pb-5">
              <p className="rounded-xl border border-rose-100 bg-rose-50/40 px-4 py-3 text-sm leading-relaxed text-slate-700">
                {conflict.explanation}
              </p>
            </div>
          </article>
          ))
        ))}

      {showIcebergs && (
        <div className="space-y-4">
          {mode === "icebergs" && (
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0">
                <div className="flex items-center gap-2.5">
                  <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-sky-50 text-[#0D7377] ring-1 ring-sky-200/80">
                    <Waves className="h-4 w-4" />
                  </span>
                  <h3 className="text-lg font-bold tracking-tight text-[#14213D]">
                    Hidden Complexity (Iceberg Scope Traps)
                  </h3>
                </div>
                <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
                  Casual phrases that sound simple to a client, but unlock major unseen engineering work.
                </p>
              </div>
            </div>
          )}

          {icebergWarnings.length === 0 ? (
            mode === "icebergs" && (
              <div className="overflow-hidden rounded-2xl border border-sky-200/80 bg-white shadow-sm">
                <div className="bg-gradient-to-b from-sky-50/85 to-white p-5 sm:p-6">
                  <div className="flex flex-wrap items-start gap-3">
                    <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 ring-1 ring-emerald-600/20">
                      <ShieldCheck className="h-5 w-5" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <h4 className="text-base font-bold tracking-tight text-[#14213D] sm:text-lg">
                        Clear Waters — No Hidden Complexity Traps
                      </h4>
                      <p className="mt-1 text-sm leading-relaxed text-slate-600">
                        No deceptively simple phrases (like &lsquo;add login&rsquo; or &lsquo;add payments&rsquo;) were detected in this brief.
                      </p>
                    </div>
                  </div>
                </div>

                <svg
                  viewBox="0 0 1200 24"
                  preserveAspectRatio="none"
                  aria-hidden="true"
                  className="block h-4 w-full text-sky-100/80"
                >
                  <path
                    d="M0,12 C200,24 400,0 600,12 C800,24 1000,0 1200,12 L1200,24 L0,24 Z"
                    fill="currentColor"
                  />
                </svg>

                <div className="space-y-3 bg-sky-50/40 px-5 pb-5 pt-3 sm:px-6">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                    Scope Bombs Scanned (Click to inspect)
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {ICEBERG_SCANS.map((scan) => {
                      const isOpen = activeIcebergScan === scan.id;
                      return (
                        <button
                          key={scan.id}
                          type="button"
                          aria-expanded={isOpen}
                          onClick={() =>
                            setActiveIcebergScan((prev) =>
                              prev === scan.id ? null : scan.id
                            )
                          }
                          className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold transition-all ${
                            isOpen
                              ? "bg-[#14213D] text-white shadow-sm"
                              : "bg-white text-slate-700 ring-1 ring-slate-200/90 hover:bg-emerald-50 hover:text-emerald-800 hover:ring-emerald-300"
                          }`}
                        >
                          <Check
                            className={`h-3 w-3 shrink-0 ${
                              isOpen ? "text-emerald-300" : "text-emerald-600"
                            }`}
                          />
                          {scan.label}
                        </button>
                      );
                    })}
                  </div>

                  {selectedIcebergDetail && (
                    <p className="rounded-lg border border-sky-200/80 bg-white px-3.5 py-2.5 text-xs leading-relaxed text-slate-700">
                      <strong className="font-semibold text-[#14213D]">
                        {selectedIcebergDetail.label}:
                      </strong>{" "}
                      {selectedIcebergDetail.detail}
                    </p>
                  )}
                </div>
              </div>
            )
          ) : (
            <div className="space-y-5">
              {icebergWarnings.map((warning, index) => {
                const complexityItems = splitComplexityItems(
                  warning.hiddenComplexity
                );
                const taskCount =
                  complexityItems.length > 0 ? complexityItems.length : 1;

                return (
                  <article
                    key={`iceberg-${warning.triggerPhrase}-${index}`}
                    className="overflow-hidden rounded-2xl border border-slate-200/90 shadow-sm"
                  >
                    <div className="bg-gradient-to-b from-sky-50/80 to-white p-5 sm:p-6">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-sky-100/80 px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wider text-sky-900 ring-1 ring-sky-200/80">
                          <Snowflake className="h-3 w-3 text-[#0D7377]" />
                          Above the Surface &middot; Casual Client Ask
                        </span>

                        <span className="inline-flex items-center rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-semibold text-amber-800 ring-1 ring-amber-600/20 tabular-nums">
                          {taskCount} hidden build{" "}
                          {taskCount === 1 ? "task" : "tasks"}
                        </span>
                      </div>

                      <h4 className="mt-3 text-xl font-bold tracking-tight text-[#14213D]">
                        &ldquo;{warning.triggerPhrase}&rdquo;
                      </h4>
                      <p className="mt-1 text-sm leading-relaxed text-slate-600">
                        Builders routinely underquote this phrase because the full implementation sits below the surface.
                      </p>
                    </div>

                    <div className="relative bg-white">
                      <svg
                        viewBox="0 0 1200 32"
                        preserveAspectRatio="none"
                        aria-hidden="true"
                        className="block h-5 w-full text-[#14213D]"
                      >
                        <path
                          d="M0,16 C150,30 300,2 450,16 C600,30 750,2 900,16 C1050,30 1150,8 1200,14 L1200,32 L0,32 Z"
                          fill="currentColor"
                        />
                      </svg>
                      <div className="relative flex items-center justify-center bg-[#14213D] px-4 pb-2 pt-1">
                        <div className="absolute inset-x-0 top-1/2 h-[1px] -translate-y-1/2 bg-gradient-to-r from-sky-400/20 via-[#0D7377] to-sky-400/20" />
                        <span className="relative inline-flex items-center gap-1.5 rounded-full bg-[#0D7377] px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-white shadow-sm ring-1 ring-teal-300/30 sm:text-[11px]">
                          <ArrowDown className="h-3 w-3" />
                          Below the Surface &mdash; Actual Engineering Scope
                          <ArrowDown className="h-3 w-3" />
                        </span>
                      </div>
                    </div>

                    <div className="bg-gradient-to-b from-[#14213D] to-[#0c162b] p-5 text-white sm:p-6">
                      {complexityItems.length > 1 ? (
                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                          {complexityItems.map((item, itemIdx) => (
                            <div
                              key={`${item}-${itemIdx}`}
                              className="flex min-w-0 items-start gap-3 rounded-xl border border-white/10 bg-white/[0.06] px-4 py-3"
                            >
                              <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-[#0D7377]/50 text-[11px] font-bold text-teal-200 ring-1 ring-teal-300/25 tabular-nums">
                                {String(itemIdx + 1).padStart(2, "0")}
                              </span>
                              <p className="min-w-0 break-words pt-0.5 text-sm leading-snug text-slate-100">
                                {item}
                              </p>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <div className="rounded-xl border border-white/10 bg-white/[0.06] p-4">
                          <p className="text-sm leading-relaxed text-slate-100">
                            {complexityItems[0] ??
                              warning.hiddenComplexity.join(", ")}
                          </p>
                        </div>
                      )}

                      <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-amber-300/20 bg-amber-400/10 px-4 py-3 text-xs leading-relaxed text-amber-100 sm:text-sm">
                        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" />
                        <p>
                          <strong className="font-semibold text-amber-200">
                            Recommendation:
                          </strong>{" "}
                          Quote these line items explicitly or defer them to Phase 2 before locking your price and deadline.
                        </p>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
