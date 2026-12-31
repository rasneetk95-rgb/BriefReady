import { z } from "zod";

/**
 * Shared Data Contract for BriefReady.
 * This file defines the "Source of Truth" for all project data.
 */

// 1. Request Schema - What the user sends from the frontend
export const AuditRequestSchema = z.object({
  message: z
    .string()
    .trim()
    .min(5, "Message must be at least 5 characters long")
    .max(8000, "Message is too long (max 8000 chars)"),
});

// Infer the TypeScript type from the schema
export type AuditRequest = z.infer<typeof AuditRequestSchema>;

// 2. Sub-schemas for the Audit Response

export const DeliverableStatusSchema = z.enum(["Confirmed", "To be confirmed"]);

export const QuestionPrioritySchema = z.enum(["High", "Medium", "Low"]);

export const QuestionGroupSchema = z.enum([
  "primary",
  "quick_suggestion",
  "secondary_questionnaire",
]);

export const DraftBriefSchema = z.object({
  projectGoal: z.string().default("To be confirmed"),
  pagesOrScreens: z.string().default("To be confirmed"),
  coreFeatures: z.string().default("To be confirmed"),
  contentOwnership: z.string().default("To be confirmed"),
  deadline: z.string().default("To be confirmed"),
  budget: z.string().default("To be confirmed"),
  definitionOfDone: z.string().default("To be confirmed"),
});

export type DraftBrief = z.infer<typeof DraftBriefSchema>;

// 3. Main Audit Response Schema
export const BriefAuditResponseSchema = z.object({
  originalMessage: z.string(),
  detectedLanguage: z.enum(["English", "Hinglish", "Mixed"]),
  translatedSummary: z.string().optional(),

  // What the LLM found and verified in the quotes
  confirmed: z.array(
    z.object({
      id: z.string(),
      category: z.string(),
      statement: z.string(),
      source_quote: z.string(),
      quote_verified: z.boolean(),
    })
  ),

  // Phrases that are vague or open to interpretation
  unclear: z.array(
    z.object({
      id: z.string(),
      phrase: z.string(),
      reason: z.string(),
      source_quote: z.string(),
      quote_verified: z.boolean(),
    })
  ),

  // Critical info missing from the message
  missing: z.array(
    z.object({
      id: z.string(),
      field: z.string(),
      whyItMatters: z.string(),
    })
  ),

  // Contradictions in the client's message
  conflicts: z.array(
    z.object({
      id: z.string(),
      title: z.string(),
      quoteA: z.string(),
      quoteB: z.string(),
      explanation: z.string(),
    })
  ),

  // Potential scope creep or technical complexity
  icebergWarnings: z.array(
    z.object({
      id: z.string(),
      triggerPhrase: z.string(),
      hiddenComplexity: z.array(z.string()),
    })
  ),

  // The editable project brief skeleton
  draftBrief: DraftBriefSchema,

  // A checklist of what needs to be delivered
  deliverablesChecklist: z.array(
    z.object({
      id: z.string(),
      item: z.string(),
      status: DeliverableStatusSchema,
      source_quote: z.string().optional(),
    })
  ),

  // Smart questions to clarify the project
  questions: z.array(
    z.object({
      id: z.string(),
      priority: QuestionPrioritySchema,
      questionText: z.string(),
      fillInTheBlankOptions: z.array(z.string()),
      riskIfSkipped: z.string(),
      selected: z.boolean(),
      group: QuestionGroupSchema,
    })
  ),
});

export type BriefAuditResponse = z.infer<typeof BriefAuditResponseSchema>;
