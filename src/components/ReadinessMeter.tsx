"use client";

import { AlertCircle, AlertTriangle, CheckCircle2 } from "lucide-react";
import { calculateReadiness } from "@/lib/readiness";

type ReadinessResult = ReturnType<typeof calculateReadiness>;
type ReadinessColor = ReadinessResult["color"];

export interface ReadinessBreakdown {
  lockedFields: number;
  unclearCount: number;
  conflictCount: number;
  icebergCount: number;
}

export interface ReadinessMeterProps {
  readiness: ReadinessResult;
  breakdown?: ReadinessBreakdown;
}

interface MeterTheme {
  badge: string;
  stroke: string;
  scoreText: string;
  barFill: string;
  Icon: typeof AlertTriangle;
}

const METER_THEMES: Record<ReadinessColor, MeterTheme> = {
  red: {
    badge: "bg-rose-50 text-rose-700 ring-1 ring-rose-600/20",
    stroke: "#e11d48",
    scoreText: "text-rose-600",
    barFill: "bg-rose-500",
    Icon: AlertTriangle,
  },
  amber: {
    badge: "bg-amber-50 text-amber-800 ring-1 ring-amber-600/20",
    stroke: "#d97706",
    scoreText: "text-amber-600",
    barFill: "bg-amber-500",
    Icon: AlertCircle,
  },
  green: {
    badge: "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-600/20",
    stroke: "#059669",
    scoreText: "text-emerald-600",
    barFill: "bg-emerald-500",
    Icon: CheckCircle2,
  },
};

const ARC_LENGTH = Math.PI * 62;

export function ReadinessMeter({ readiness, breakdown }: ReadinessMeterProps) {
  const { score, status, color, resolvedCount, totalBriefFields } = readiness;
  const clampedScore = Math.min(100, Math.max(0, score));
  const theme = METER_THEMES[color];
  const StatusIcon = theme.Icon;
  const dashOffset = ARC_LENGTH * (1 - clampedScore / 100);
  const fieldsProgress =
    totalBriefFields > 0
      ? Math.round((resolvedCount / totalBriefFields) * 100)
      : 0;

  const hasBlockers =
    breakdown !== undefined &&
    (breakdown.lockedFields > 0 ||
      breakdown.unclearCount > 0 ||
      breakdown.conflictCount > 0 ||
      breakdown.icebergCount > 0);

  return (
    <section
      aria-label="Kickoff readiness diagnostic"
      className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200/90 sm:p-6"
    >
      <div className="flex flex-col items-center gap-5 sm:flex-row sm:items-center sm:gap-7">
        {/* Left Zone: Inline SVG Radial Semi-Circle Gauge */}
        <div className="flex shrink-0 flex-col items-center">
          <div className="relative h-[95px] w-[160px]">
            <svg
              viewBox="0 0 160 95"
              className="h-full w-full"
              role="img"
              aria-label={`Readiness score ${clampedScore} percent`}
            >
              <path
                d="M 18 82 A 62 62 0 0 1 142 82"
                fill="none"
                stroke="#e2e8f0"
                strokeWidth="12"
                strokeLinecap="round"
              />
              <path
                d="M 18 82 A 62 62 0 0 1 142 82"
                fill="none"
                stroke={theme.stroke}
                strokeWidth="12"
                strokeLinecap="round"
                strokeDasharray={ARC_LENGTH}
                strokeDashoffset={dashOffset}
                className="transition-all duration-500 ease-out"
              />
            </svg>
            <div className="absolute inset-x-0 bottom-1.5 flex flex-col items-center">
              <span
                className={`text-3xl font-bold leading-none tracking-tight tabular-nums ${theme.scoreText}`}
              >
                {clampedScore}%
              </span>
            </div>
          </div>

          <span
            className={`mt-1 inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${theme.badge}`}
          >
            <StatusIcon className="h-3.5 w-3.5 shrink-0" />
            {status}
          </span>
        </div>

        {/* Right Zone: Live Score Breakdown & Resolution Tracker */}
        <div className="w-full min-w-0 flex-1 space-y-4 sm:border-l sm:border-slate-100 sm:pl-7">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              Kickoff Readiness Diagnostic
            </p>
            <div className="inline-flex items-center gap-2 rounded-full bg-slate-100/90 px-3 py-1 text-xs font-semibold text-slate-700 ring-1 ring-slate-200/80 tabular-nums">
              <span>
                {resolvedCount}/{totalBriefFields} brief fields confirmed
              </span>
              <span className="h-1.5 w-10 overflow-hidden rounded-full bg-slate-200">
                <span
                  className={`block h-full rounded-full transition-all duration-500 ease-out ${theme.barFill}`}
                  style={{ width: `${fieldsProgress}%` }}
                />
              </span>
            </div>
          </div>

          {breakdown && (
            <div className="flex flex-wrap gap-2">
              {hasBlockers ? (
                <>
                  {breakdown.conflictCount > 0 && (
                    <span className="inline-flex items-center rounded-lg bg-rose-50 px-2.5 py-1 text-xs font-semibold text-rose-700 ring-1 ring-rose-600/15 tabular-nums">
                      {breakdown.conflictCount} scope{" "}
                      {breakdown.conflictCount === 1 ? "conflict" : "conflicts"}{" "}
                      (-{breakdown.conflictCount * 15})
                    </span>
                  )}
                  {breakdown.lockedFields > 0 && (
                    <span className="inline-flex items-center rounded-lg bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-800 ring-1 ring-amber-600/15 tabular-nums">
                      {breakdown.lockedFields} locked{" "}
                      {breakdown.lockedFields === 1 ? "field" : "fields"} (-
                      {breakdown.lockedFields * 12})
                    </span>
                  )}
                  {breakdown.unclearCount > 0 && (
                    <span className="inline-flex items-center rounded-lg bg-amber-50/70 px-2.5 py-1 text-xs font-semibold text-amber-800 ring-1 ring-amber-500/15 tabular-nums">
                      {breakdown.unclearCount} vague{" "}
                      {breakdown.unclearCount === 1 ? "phrase" : "phrases"} (-
                      {breakdown.unclearCount * 8})
                    </span>
                  )}
                  {breakdown.icebergCount > 0 && (
                    <span className="inline-flex items-center rounded-lg bg-sky-50 px-2.5 py-1 text-xs font-semibold text-sky-900 ring-1 ring-sky-600/15 tabular-nums">
                      {breakdown.icebergCount} iceberg{" "}
                      {breakdown.icebergCount === 1 ? "trap" : "traps"} (-
                      {breakdown.icebergCount * 6})
                    </span>
                  )}
                </>
              ) : (
                <span className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700 ring-1 ring-emerald-600/20">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Zero blockers — ready for kickoff!
                </span>
              )}
            </div>
          )}

          <p className="text-xs leading-relaxed text-slate-500">
            Resolve locked fields in Project Brief &amp; Deliverables below to watch this score jump live.
          </p>
        </div>
      </div>
    </section>
  );
}
