import type { BriefAuditResponse, DraftBrief } from "@/lib/schema";

const DRAFT_BRIEF_FIELDS: ReadonlyArray<{
  key: keyof DraftBrief;
  label: string;
}> = [
  { key: "projectGoal", label: "Project Goal" },
  { key: "pagesOrScreens", label: "Pages or Screens" },
  { key: "coreFeatures", label: "Core Features" },
  { key: "contentOwnership", label: "Content Ownership" },
  { key: "deadline", label: "Deadline" },
  { key: "budget", label: "Budget" },
  { key: "definitionOfDone", label: "Definition of Done" },
];

const CLIENT_REPLY_OPENER =
  "Hi! Thanks for sharing the project details. To make sure we quote accurately and build exactly what you need, could you quickly tick/reply to these?";

export function formatInternalBrief(audit: BriefAuditResponse): string {
  const briefLines = DRAFT_BRIEF_FIELDS.map(({ key, label }) => {
    const rawValue = audit.draftBrief[key].trim();
    const displayValue = rawValue.length > 0 ? rawValue : "To be confirmed";
    return `- **${label}:** ${displayValue}`;
  });

  const checklistLines =
    audit.deliverablesChecklist.length > 0
      ? audit.deliverablesChecklist.map((item) => {
          const marker = item.status === "Confirmed" ? "[x]" : "[ ]";
          return `- ${marker} ${item.item.trim()}`;
        })
      : ["- [ ] To be confirmed"];

  const sections: string[] = [
    "# Internal Brief Draft",
    "",
    "## Draft Brief",
    ...briefLines,
    "",
    "## Deliverables Checklist",
    ...checklistLines,
  ];

  return sections.join("\n");
}

export function formatClientReply(audit: BriefAuditResponse): string {
  const selectedQuestions = audit.questions.filter(
    (question) => question.selected === true
  );

  if (selectedQuestions.length === 0) {
    return `${CLIENT_REPLY_OPENER}\n\nNo open questions selected at the moment.`;
  }

  const formattedQuestions = selectedQuestions.map((question, index) => {
    const optionLines = question.fillInTheBlankOptions.map(
      (option) => `   [ ] ${option.trim()}`
    );

    return [`${index + 1}. ${question.questionText.trim()}`, ...optionLines].join(
      "\n"
    );
  });

  return [CLIENT_REPLY_OPENER, "", formattedQuestions.join("\n\n")].join("\n");
}
