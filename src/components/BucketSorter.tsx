"use client";

import { useState } from "react";
import {
  FileSearch,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import type { BriefAuditResponse } from "@/lib/schema";

type ConfirmedItem = BriefAuditResponse["confirmed"][number];
type UnclearItem = BriefAuditResponse["unclear"][number];
type MissingItem = BriefAuditResponse["missing"][number];

export interface BucketSorterProps {
  confirmed: ConfirmedItem[];
  unclear: UnclearItem[];
  missing: MissingItem[];
  embedded?: boolean;
}

type BucketFilter = "all" | "confirmed" | "unclear" | "missing";

interface FilterTabConfig {
  id: BucketFilter;
  label: string;
  count: number;
  activeBadgeClass: string;
}

export function BucketSorter({
  confirmed,
  unclear,
  missing,
  embedded = false,
}: BucketSorterProps) {
  const [filter, setFilter] = useState<BucketFilter>("all");

  const totalCount = confirmed.length + unclear.length + missing.length;
  const verifiedCount = confirmed.filter((item) => item.quote_verified).length;

  const confirmedPct =
    totalCount > 0 ? (confirmed.length / totalCount) * 100 : 0;
  const unclearPct = totalCount > 0 ? (unclear.length / totalCount) * 100 : 0;
  const missingPct = totalCount > 0 ? (missing.length / totalCount) * 100 : 0;

  const tabs: FilterTabConfig[] = [
    {
      id: "all",
      label: "All",
      count: totalCount,
      activeBadgeClass: "bg-slate-200/90 text-slate-800",
    },
    {
      id: "confirmed",
      label: "Confirmed",
      count: confirmed.length,
      activeBadgeClass: "bg-emerald-100 text-emerald-800",
    },
    {
      id: "unclear",
      label: "Unclear",
      count: unclear.length,
      activeBadgeClass: "bg-amber-100 text-amber-800",
    },
    {
      id: "missing",
      label: "Missing",
      count: missing.length,
      activeBadgeClass: "bg-rose-100 text-rose-800",
    },
  ];

  const showConfirmed = filter === "all" || filter === "confirmed";
  const showUnclear = filter === "all" || filter === "unclear";
  const showMissing = filter === "all" || filter === "missing";

  const visibleCount =
    (showConfirmed ? confirmed.length : 0) +
    (showUnclear ? unclear.length : 0) +
    (showMissing ? missing.length : 0);

  const verifiedBadgeClass =
    confirmed.length === 0
      ? "bg-slate-100 text-slate-600 ring-1 ring-slate-200/90"
      : verifiedCount === confirmed.length
        ? "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-600/20"
        : "bg-amber-50 text-amber-800 ring-1 ring-amber-500/25";

  const showAllEmpty = totalCount === 0;

  return (
    <section
      aria-label="Scope breakdown"
      className={
        embedded
          ? "space-y-5"
          : "space-y-5 rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200/90 sm:p-6"
      }
    >
      {/* Header + Code-Verified Proof */}
      <div className="space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <h3 className="text-lg font-bold tracking-tight text-[#14213D]">
              Scope Breakdown
            </h3>
            <p className="mt-1 text-sm text-slate-600">
              Every claim tied back to the original client message and sorted by clarity.
            </p>
          </div>

          <span
            className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold tabular-nums ${verifiedBadgeClass}`}
          >
            {confirmed.length === 0 ? (
              "0 confirmed quotes"
            ) : verifiedCount === confirmed.length ? (
              <>
                <ShieldCheck className="h-3.5 w-3.5 shrink-0" />
                {verifiedCount}/{confirmed.length} quotes code-verified
              </>
            ) : (
              <>
                <ShieldAlert className="h-3.5 w-3.5 shrink-0" />
                {verifiedCount}/{confirmed.length} quotes code-verified
              </>
            )}
          </span>
        </div>

        {/* Proportional 3-Color Composition Bar (safe for 0 total claims) */}
        <div className="space-y-2">
          {totalCount > 0 ? (
            <div
              role="img"
              aria-label={`${confirmed.length} confirmed, ${unclear.length} unclear, ${missing.length} missing`}
              className="flex h-2 w-full overflow-hidden rounded-full bg-slate-100"
            >
              {confirmedPct > 0 && (
                <div
                  className="h-full bg-emerald-500 transition-all duration-300"
                  style={{ width: `${confirmedPct}%` }}
                />
              )}
              {unclearPct > 0 && (
                <div
                  className="h-full bg-amber-400 transition-all duration-300"
                  style={{ width: `${unclearPct}%` }}
                />
              )}
              {missingPct > 0 && (
                <div
                  className="h-full bg-rose-500 transition-all duration-300"
                  style={{ width: `${missingPct}%` }}
                />
              )}
            </div>
          ) : (
            <div className="flex items-center gap-3">
              <div className="h-2 flex-1 rounded-full bg-slate-200/70" />
              <span className="text-[11px] font-medium text-slate-400 tabular-nums">
                0 claims
              </span>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div
              role="tablist"
              aria-label="Filter scope claims"
              className="inline-flex max-w-full flex-wrap items-center gap-1 rounded-xl bg-slate-100/90 p-1 ring-1 ring-slate-200/70"
            >
              {tabs.map((tab) => {
                const isActive = filter === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => setFilter(tab.id)}
                    className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-semibold transition-all duration-150 ${
                      isActive
                        ? "bg-white text-slate-900 shadow-sm ring-1 ring-slate-200/80"
                        : "text-slate-600 hover:text-slate-900"
                    }`}
                  >
                    <span>{tab.label}</span>
                    <span
                      className={`inline-flex min-w-[1.25rem] items-center justify-center rounded-full px-1.5 py-0.5 text-[11px] font-semibold tabular-nums ${
                        isActive
                          ? tab.activeBadgeClass
                          : "bg-slate-200/70 text-slate-600"
                      }`}
                    >
                      {tab.count}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Linear-Style Unified Hairline Rows + Tailored Zero-States */}
      {showAllEmpty ? (
        <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50/70 p-6 text-center">
          <span className="mx-auto inline-flex h-10 w-10 items-center justify-center rounded-xl bg-white text-slate-400 ring-1 ring-slate-200/90">
            <FileSearch className="h-5 w-5" />
          </span>
          <h4 className="mt-3 text-sm font-bold tracking-tight text-[#14213D]">
            No Scope Claims Extracted Yet
          </h4>
          <p className="mx-auto mt-1.5 max-w-md text-xs leading-relaxed text-slate-500">
            Expand the client message with deliverables, timeline, or budget details—or load one of the sample briefs to inspect a full 3-bucket audit.
          </p>
        </div>
      ) : visibleCount === 0 && filter === "unclear" ? (
        <div className="rounded-xl border border-emerald-200/80 bg-emerald-50/60 p-6 text-center">
          <span className="mx-auto inline-flex h-10 w-10 items-center justify-center rounded-xl bg-white text-emerald-600 ring-1 ring-emerald-200">
            <Sparkles className="h-5 w-5" />
          </span>
          <h4 className="mt-3 text-sm font-bold tracking-tight text-[#14213D]">
            Crystal Clear Wording — 0 Vague Phrases
          </h4>
          <p className="mx-auto mt-1.5 max-w-md text-xs leading-relaxed text-slate-600">
            No subjective buzzwords like &lsquo;modern&rsquo;, &lsquo;simple&rsquo;, or &lsquo;ASAP&rsquo; need clarification.
          </p>
          <button
            type="button"
            onClick={() => setFilter("all")}
            className="mt-4 inline-flex items-center rounded-lg bg-white px-3.5 py-1.5 text-xs font-semibold text-emerald-700 ring-1 ring-emerald-300/80 transition-colors hover:bg-emerald-50"
          >
            View All Claims
          </button>
        </div>
      ) : visibleCount === 0 && filter === "missing" ? (
        <div className="rounded-xl border border-emerald-200/80 bg-emerald-50/60 p-6 text-center">
          <span className="mx-auto inline-flex h-10 w-10 items-center justify-center rounded-xl bg-white text-emerald-600 ring-1 ring-emerald-200">
            <ShieldCheck className="h-5 w-5" />
          </span>
          <h4 className="mt-3 text-sm font-bold tracking-tight text-[#14213D]">
            Zero Critical Gaps — All Key Decisions Covered
          </h4>
          <p className="mx-auto mt-1.5 max-w-md text-xs leading-relaxed text-slate-600">
            Every core scoping dimension was mentioned in the client&rsquo;s brief.
          </p>
          <button
            type="button"
            onClick={() => setFilter("all")}
            className="mt-4 inline-flex items-center rounded-lg bg-white px-3.5 py-1.5 text-xs font-semibold text-emerald-700 ring-1 ring-emerald-300/80 transition-colors hover:bg-emerald-50"
          >
            View All Claims
          </button>
        </div>
      ) : visibleCount === 0 && filter === "confirmed" ? (
        <div className="rounded-xl border border-amber-200/80 bg-amber-50/60 p-6 text-center">
          <span className="mx-auto inline-flex h-10 w-10 items-center justify-center rounded-xl bg-white text-amber-600 ring-1 ring-amber-200">
            <FileSearch className="h-5 w-5" />
          </span>
          <h4 className="mt-3 text-sm font-bold tracking-tight text-[#14213D]">
            No Verbatim Confirmed Facts Yet
          </h4>
          <p className="mx-auto mt-1.5 max-w-md text-xs leading-relaxed text-slate-600">
            The client message did not lock down concrete specs yet. Use Client Reply &amp; Questions to gather specifics without guessing.
          </p>
        </div>
      ) : (
        <div className="space-y-5">
          {showConfirmed && confirmed.length > 0 && (
            <div className="space-y-2">
              <h4 className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                Confirmed Facts ({confirmed.length})
              </h4>
              <div className="divide-y divide-slate-100 overflow-hidden rounded-xl border border-slate-200/90 bg-white">
                {confirmed.map((item, index) => (
                  <article
                    key={`confirmed-${item.category}-${index}`}
                    className="border-l-[3px] border-l-emerald-500 p-4 transition-colors hover:bg-slate-50/70"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                        {item.category}
                      </span>

                      {item.quote_verified ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700 ring-1 ring-emerald-600/20">
                          <ShieldCheck className="h-3 w-3" />
                          Quote Verified
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-0.5 text-[11px] font-semibold text-amber-800 ring-1 ring-amber-600/20">
                          <ShieldAlert className="h-3 w-3" />
                          Needs Check
                        </span>
                      )}
                    </div>

                    <p className="mt-1.5 text-sm font-medium leading-relaxed text-slate-900">
                      {item.statement}
                    </p>

                    <p className="mt-2 break-words rounded-lg bg-slate-50 px-3 py-1.5 text-xs italic leading-relaxed text-slate-600">
                      &ldquo;{item.source_quote}&rdquo;
                    </p>
                  </article>
                ))}
              </div>
            </div>
          )}

          {showUnclear && unclear.length > 0 && (
            <div className="space-y-2">
              <h4 className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                Unclear &amp; Vague Phrases ({unclear.length})
              </h4>
              <div className="divide-y divide-slate-100 overflow-hidden rounded-xl border border-slate-200/90 bg-white">
                {unclear.map((item, index) => (
                  <article
                    key={`unclear-${item.phrase}-${index}`}
                    className="border-l-[3px] border-l-amber-400 p-4 transition-colors hover:bg-slate-50/70"
                  >
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="inline-flex items-center rounded-md bg-amber-50 px-2 py-0.5 text-xs font-semibold text-amber-900 ring-1 ring-amber-500/25">
                        &ldquo;{item.phrase}&rdquo;
                      </span>
                      <span className="text-[11px] font-medium text-slate-400">
                        Needs concrete definition
                      </span>
                    </div>

                    <p className="mt-2 text-sm leading-relaxed text-slate-800">
                      {item.reason}
                    </p>

                    <p className="mt-2 break-words rounded-lg bg-slate-50 px-3 py-1.5 text-xs italic leading-relaxed text-slate-600">
                      &ldquo;{item.source_quote}&rdquo;
                    </p>
                  </article>
                ))}
              </div>
            </div>
          )}

          {showMissing && missing.length > 0 && (
            <div className="space-y-2">
              <h4 className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                Missing Critical Decisions ({missing.length})
              </h4>
              <div className="divide-y divide-slate-100 overflow-hidden rounded-xl border border-slate-200/90 bg-white">
                {missing.map((item, index) => (
                  <article
                    key={`missing-${item.field}-${index}`}
                    className="border-l-[3px] border-l-rose-500 p-4 transition-colors hover:bg-slate-50/70"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h5 className="text-sm font-bold tracking-tight text-slate-900">
                        {item.field}
                      </h5>
                      <span className="inline-flex items-center rounded-full bg-rose-50 px-2.5 py-0.5 text-[11px] font-semibold text-rose-700 ring-1 ring-rose-600/20">
                        Missing
                      </span>
                    </div>

                    <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
                      {item.whyItMatters}
                    </p>
                  </article>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
