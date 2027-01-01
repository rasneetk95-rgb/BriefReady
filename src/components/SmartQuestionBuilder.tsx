"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  Check,
  CheckCheck,
  CheckCircle2,
  ChevronDown,
  Copy,
  EyeOff,
  ListChecks,
  Mail,
  MessageCircle,
  ShieldCheck,
  Square,
} from "lucide-react";
import { formatClientReply } from "@/lib/copyFormatter";
import type { BriefAuditResponse } from "@/lib/schema";

type ClarificationQuestion = BriefAuditResponse["questions"][number];
type QuestionPriority = ClarificationQuestion["priority"];

export interface SmartQuestionBuilderProps {
  auditData: BriefAuditResponse;
  onToggleQuestion: (id: string) => void;
  onCopied?: (message: string) => void;
}

type PreviewFormat = "whatsapp" | "email";

const PRIORITY_BADGES: Record<QuestionPriority, string> = {
  High: "bg-rose-50 text-rose-700 ring-1 ring-rose-600/15",
  Medium: "bg-amber-50 text-amber-800 ring-1 ring-amber-600/15",
  Low: "bg-slate-100 text-slate-600 ring-1 ring-slate-300/60",
};

interface QuestionRowProps {
  question: ClarificationQuestion;
  onToggle: (id: string) => void;
}

function QuestionRow({ question, onToggle }: QuestionRowProps) {
  return (
    <div
      className={`p-4 transition-colors ${
        question.selected ? "bg-[#0D7377]/[0.025]" : "bg-white hover:bg-slate-50/60"
      }`}
    >
      <label className="flex cursor-pointer items-start gap-3">
        <span className="relative mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center">
          <input
            type="checkbox"
            checked={question.selected}
            onChange={() => onToggle(question.id)}
            className="peer sr-only"
          />
          <span className="flex h-4 w-4 items-center justify-center rounded-[5px] border border-slate-300 bg-white transition-all duration-150 peer-checked:border-[#0D7377] peer-checked:bg-[#0D7377] peer-focus-visible:ring-2 peer-focus-visible:ring-[#0D7377]/30 peer-focus-visible:ring-offset-1">
            {question.selected && (
              <Check className="h-3 w-3 stroke-[3] text-white" />
            )}
          </span>
        </span>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span
              className={`inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-semibold ${PRIORITY_BADGES[question.priority]}`}
            >
              {question.priority}
            </span>
            <span
              className={`text-[11px] font-medium ${
                question.selected ? "text-[#0D7377]" : "text-slate-400"
              }`}
            >
              {question.selected ? "Included" : "Skipped"}
            </span>
          </div>

          <p className="mt-1.5 text-sm font-medium leading-relaxed text-slate-900">
            {question.questionText}
          </p>

          {question.fillInTheBlankOptions.length > 0 && (
            <ul className="mt-2 flex flex-wrap gap-1.5">
              {question.fillInTheBlankOptions.map((option) => (
                <li
                  key={option}
                  className="inline-flex max-w-full items-start gap-1.5 rounded-md bg-slate-50 px-2.5 py-1 text-[11px] font-medium text-slate-700 ring-1 ring-slate-200/80"
                >
                  <Square className="mt-[2px] h-3 w-3 shrink-0 text-slate-400" />
                  <span className="break-words">{option}</span>
                </li>
              ))}
            </ul>
          )}

          <p className="mt-2.5 flex items-start gap-1.5 text-[11px] leading-relaxed text-slate-500">
            <EyeOff className="mt-0.5 h-3 w-3 shrink-0 text-slate-400" />
            <span className="min-w-0 break-words">
              <strong className="font-semibold text-slate-600">
                Risk if skipped:
              </strong>{" "}
              {question.riskIfSkipped}{" "}
              <span className="text-slate-400">(Not copied to client)</span>
            </span>
          </p>
        </div>
      </label>
    </div>
  );
}

export function SmartQuestionBuilder({
  auditData,
  onToggleQuestion,
  onCopied,
}: SmartQuestionBuilderProps) {
  const [secondaryOpen, setSecondaryOpen] = useState<boolean>(false);
  const [previewFormat, setPreviewFormat] =
    useState<PreviewFormat>("whatsapp");
  const [copied, setCopied] = useState<boolean>(false);
  const copyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) {
        clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  const primaryQuestions = useMemo(
    () => auditData.questions.filter((q) => q.group === "primary"),
    [auditData.questions]
  );

  const quickSuggestions = useMemo(
    () => auditData.questions.filter((q) => q.group === "quick_suggestion"),
    [auditData.questions]
  );

  const secondaryQuestions = useMemo(
    () =>
      auditData.questions.filter((q) => q.group === "secondary_questionnaire"),
    [auditData.questions]
  );

  const selectedSecondaryCount = useMemo(
    () => secondaryQuestions.filter((q) => q.selected).length,
    [secondaryQuestions]
  );

  const totalSelectedCount = useMemo(
    () => auditData.questions.filter((q) => q.selected).length,
    [auditData.questions]
  );

  const formattedReply = useMemo(
    () => formatClientReply(auditData),
    [auditData]
  );

  const handleCopyReply = async () => {
    try {
      await navigator.clipboard.writeText(formattedReply);
    } catch {
      const fallback = document.createElement("textarea");
      fallback.value = formattedReply;
      fallback.style.position = "fixed";
      fallback.style.opacity = "0";
      document.body.appendChild(fallback);
      fallback.select();
      document.execCommand("copy");
      document.body.removeChild(fallback);
    }

    setCopied(true);
    onCopied?.("Client reply copied — internal coaching notes excluded.");

    if (copyTimerRef.current !== null) {
      clearTimeout(copyTimerRef.current);
    }
    copyTimerRef.current = setTimeout(() => {
      setCopied(false);
    }, 2000);
  };

  if (auditData.questions.length === 0) {
    return (
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-lg font-bold tracking-tight text-[#14213D]">
            Client Reply &amp; Questions
          </h3>
          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700 ring-1 ring-emerald-600/20">
            <CheckCircle2 className="h-3.5 w-3.5" />
            All clear
          </span>
        </div>

        <div className="rounded-2xl border border-emerald-200/80 bg-emerald-50/60 p-6 text-center sm:p-7">
          <span className="mx-auto inline-flex h-11 w-11 items-center justify-center rounded-xl bg-white text-emerald-600 ring-1 ring-emerald-200">
            <CheckCircle2 className="h-6 w-6" />
          </span>
          <h4 className="mt-3 text-base font-bold tracking-tight text-[#14213D]">
            No Blocking Follow-Up Questions Needed
          </h4>
          <p className="mx-auto mt-1.5 max-w-lg text-sm leading-relaxed text-slate-600">
            This brief already contains enough clarity to proceed without sending a clarification questionnaire. You can copy the Project Brief directly from the Brief &amp; Deliverables sector.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header + Section 1: Prioritized Client Questions */}
      <div className="space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-lg font-bold tracking-tight text-[#14213D]">
            Client Reply &amp; Questions
          </h3>
          <span
            className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold tabular-nums ${
              totalSelectedCount === 0
                ? "bg-amber-50 text-amber-800 ring-1 ring-amber-500/25"
                : "bg-[#0D7377]/10 text-[#0D7377] ring-1 ring-[#0D7377]/20"
            }`}
          >
            {totalSelectedCount} selected
          </span>
        </div>

        {primaryQuestions.length > 0 && (
          <>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              Prioritized Client Questions ({primaryQuestions.length})
            </p>

            <div className="divide-y divide-slate-100 overflow-hidden rounded-xl border border-slate-200/90 bg-white">
              {primaryQuestions.map((question) => (
                <QuestionRow
                  key={question.id}
                  question={question}
                  onToggle={onToggleQuestion}
                />
              ))}
            </div>
          </>
        )}
      </div>

      {/* Section 2: Quick-Add Suggestions */}
      {quickSuggestions.length > 0 && (
        <div className="space-y-2.5">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            Quick-Add Suggestions ({quickSuggestions.length})
          </p>
          <div className="divide-y divide-slate-100 overflow-hidden rounded-xl border border-slate-200/90 bg-white">
            {quickSuggestions.map((question) => (
              <QuestionRow
                key={question.id}
                question={question}
                onToggle={onToggleQuestion}
              />
            ))}
          </div>
        </div>
      )}

      {/* Section 3: Collapsible Second Questionnaire */}
      {secondaryQuestions.length > 0 && (
        <div className="overflow-hidden rounded-xl border border-slate-200/90 bg-white">
          <button
            type="button"
            aria-expanded={secondaryOpen}
            onClick={() => setSecondaryOpen((prev) => !prev)}
            className="flex w-full items-center justify-between gap-3 bg-slate-50/70 px-4 py-3 text-left transition-colors hover:bg-slate-100/70"
          >
            <div className="flex min-w-0 flex-wrap items-center gap-2">
              <span className="text-sm font-semibold tracking-tight text-slate-800">
                Second Questionnaire (Deeper Scoping)
              </span>
              <span className="inline-flex items-center rounded-full bg-white px-2.5 py-0.5 text-[11px] font-semibold text-slate-600 ring-1 ring-slate-200/90 tabular-nums">
                {selectedSecondaryCount} / {secondaryQuestions.length} selected
              </span>
            </div>
            <ChevronDown
              className={`h-4 w-4 shrink-0 text-slate-500 transition-transform duration-200 ${
                secondaryOpen ? "rotate-180" : ""
              }`}
            />
          </button>

          {secondaryOpen && (
            <div className="divide-y divide-slate-100 border-t border-slate-200/80">
              {secondaryQuestions.map((question) => (
                <QuestionRow
                  key={question.id}
                  question={question}
                  onToggle={onToggleQuestion}
                />
              ))}
            </div>
          )}
        </div>
      )}

      {/* Live Client Message Preview & Copy Bar */}
      <div className="space-y-3 rounded-2xl border border-slate-200/90 bg-slate-50/60 p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="inline-flex items-center rounded-lg bg-slate-200/70 p-0.5">
            <button
              type="button"
              onClick={() => setPreviewFormat("whatsapp")}
              className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-semibold transition-all ${
                previewFormat === "whatsapp"
                  ? "bg-white text-slate-900 shadow-sm"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <MessageCircle className="h-3.5 w-3.5 text-emerald-600" />
              WhatsApp
            </button>
            <button
              type="button"
              onClick={() => setPreviewFormat("email")}
              className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-semibold transition-all ${
                previewFormat === "email"
                  ? "bg-white text-slate-900 shadow-sm"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <Mail className="h-3.5 w-3.5 text-[#0D7377]" />
              Email
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700 ring-1 ring-emerald-600/20">
              <ShieldCheck className="h-3 w-3" />
              Zero internal notes leaked
            </span>
            <span className="rounded-full bg-white px-2.5 py-0.5 text-[11px] font-semibold text-slate-600 ring-1 ring-slate-200/80 tabular-nums">
              {totalSelectedCount}{" "}
              {totalSelectedCount === 1 ? "question" : "questions"}
            </span>
          </div>
        </div>

        {totalSelectedCount === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-300 bg-white p-6 text-center">
            <span className="mx-auto inline-flex h-10 w-10 items-center justify-center rounded-xl bg-slate-100 text-slate-400">
              <ListChecks className="h-5 w-5" />
            </span>
            <h4 className="mt-3 text-sm font-bold tracking-tight text-[#14213D]">
              No Questions Selected Yet
            </h4>
            <p className="mx-auto mt-1 max-w-md text-xs leading-relaxed text-slate-500">
              Select one or more questions above to build a polite, zero-leak WhatsApp or Email reply.
            </p>
          </div>
        ) : previewFormat === "whatsapp" ? (
          <div className="rounded-xl bg-[#EFEAE2]/70 p-4">
            <div className="max-w-full rounded-2xl rounded-tl-sm bg-white p-4 shadow-sm ring-1 ring-black/[0.04]">
              <pre className="whitespace-pre-wrap break-words font-sans text-xs leading-relaxed text-slate-800 sm:text-sm">
                {formattedReply}
              </pre>
              <div className="mt-2 flex items-center justify-end gap-1 text-[10px] text-slate-400">
                <span>Draft</span>
                <CheckCheck className="h-3.5 w-3.5 text-sky-500" />
              </div>
            </div>
          </div>
        ) : (
          <div className="overflow-hidden rounded-xl border border-slate-200/90 bg-white">
            <div className="border-b border-slate-100 bg-slate-50/70 px-4 py-2.5 text-xs text-slate-600">
              <span className="font-semibold text-slate-500">Subject:</span>{" "}
              <span className="font-medium text-slate-800">
                Quick questions before we finalize your quote
              </span>
            </div>
            <div className="p-4">
              <pre className="whitespace-pre-wrap break-words font-sans text-xs leading-relaxed text-slate-800 sm:text-sm">
                {formattedReply}
              </pre>
            </div>
          </div>
        )}

        <button
          type="button"
          disabled={totalSelectedCount === 0}
          onClick={() => {
            void handleCopyReply();
          }}
          className={`inline-flex w-full items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-semibold text-white shadow-sm transition-all duration-200 disabled:cursor-not-allowed disabled:bg-slate-300 disabled:text-slate-600 disabled:shadow-none ${
            copied
              ? "bg-emerald-600 hover:bg-emerald-600"
              : "bg-[#0D7377] hover:bg-[#095d60] hover:shadow active:scale-[0.99]"
          }`}
        >
          {totalSelectedCount === 0 ? (
            "Select at least 1 question to copy"
          ) : copied ? (
            <>
              <Check className="h-4 w-4" />
              Copied Client Reply!
            </>
          ) : (
            <>
              <Copy className="h-4 w-4" />
              Copy Client Reply (WhatsApp / Email)
            </>
          )}
        </button>

        <p className="text-center text-[11px] text-slate-500">
          Draft only — BriefReady never sends messages automatically. Review and paste into WhatsApp or Email.
        </p>
      </div>
    </div>
  );
}
