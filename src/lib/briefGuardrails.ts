import { BriefAuditResponseSchema, type BriefAuditResponse } from "./schema";

/**
 * Values that count as "blank / unknown" and should be normalized to
 * "To be confirmed" (case-insensitive).
 */
const BLANK_VALUES = new Set([
  "",
  "n/a",
  "not specified",
  "unknown",
  "tbd",
  "none",
  "null",
  "undefined",
  "-",
  "to be confirmed",
]);

/**
 * Normalizes an empty, null, or "unknown"-style value in a draftBrief field
 * to "To be confirmed". Does not mutate the input. Type-checks before trim().
 */
function normalizeDraftField(value: unknown): string {
  if (value === null || value === undefined) {
    return "To be confirmed";
  }
  if (typeof value !== "string") {
    return "To be confirmed";
  }
  const trimmed = value.trim();
  if (trimmed === "") {
    return "To be confirmed";
  }
  if (BLANK_VALUES.has(trimmed.toLowerCase())) {
    return "To be confirmed";
  }
  return trimmed;
}

const ICEBERG_KEYWORDS = ["login", "payment", "booking", "admin", "responsive"];

const ICEBERG_HELPER: Record<string, string[]> = {
  login: ["Authentication flow", "Session management", "Password reset"],
  payment: ["Payment gateway integration", "Receipts / invoices", "Refund handling"],
  booking: ["Availability calendar", "Notifications", "Cancellation flow"],
  admin: ["Admin roles & permissions", "CRUD management", "Audit logs"],
  responsive: ["Mobile breakpoints", "Touch interactions", "Performance tuning"],
};

/**
 * Applies deterministic guardrails to a raw LLM payload and returns a
 * schema-validated BriefAuditResponse. Does not mutate the input payload.
 */
export function applyBriefGuardrails(
  rawMessage: string,
  rawPayload: unknown
): BriefAuditResponse {
  const payload: Record<string, unknown> =
    rawPayload && typeof rawPayload === "object" && !Array.isArray(rawPayload)
      ? { ...(rawPayload as Record<string, unknown>) }
      : {};

  // Overwrite originalMessage with the raw client message
  payload.originalMessage = rawMessage;

  // Normalize draftBrief fields
  const draftBrief = payload.draftBrief;
  const normalizedDraft: Record<string, string> = {};
  const draftKeys = [
    "projectGoal",
    "pagesOrScreens",
    "coreFeatures",
    "contentOwnership",
    "deadline",
    "budget",
    "definitionOfDone",
  ] as const;

  if (draftBrief && typeof draftBrief === "object" && !Array.isArray(draftBrief)) {
    const draft = draftBrief as Record<string, unknown>;
    for (const key of draftKeys) {
      normalizedDraft[key] = normalizeDraftField(draft[key]);
    }
  } else {
    for (const key of draftKeys) {
      normalizedDraft[key] = "To be confirmed";
    }
  }
  payload.draftBrief = normalizedDraft;

  // Remove null optional fields before Zod parse (e.g. source_quote: null)
  if (Array.isArray(payload.deliverablesChecklist)) {
    payload.deliverablesChecklist = (
      payload.deliverablesChecklist as Array<Record<string, unknown>>
    ).map((item) => {
      if (!item || typeof item !== "object" || Array.isArray(item)) return item;
      const cleaned: Record<string, unknown> = { ...item };
      if (cleaned.source_quote === null) {
        delete cleaned.source_quote;
      }
      return cleaned;
    });
  }

  // Default missing quote_verified to false for confirmed/unclear
  for (const key of ["confirmed", "unclear"] as const) {
    if (Array.isArray(payload[key])) {
      payload[key] = (payload[key] as Array<Record<string, unknown>>).map(
        (item) => {
          if (!item || typeof item !== "object" || Array.isArray(item)) return item;
          const cleaned = { ...item };
          if (cleaned.quote_verified === null || cleaned.quote_verified === undefined) {
            cleaned.quote_verified = false;
          }
          return cleaned;
        }
      );
    }
  }

  // Type-check values before trim()/toLowerCase() for iceberg warnings
  const existingWarnings = Array.isArray(payload.icebergWarnings)
    ? payload.icebergWarnings
        .filter((w): w is Record<string, unknown> => typeof w === "object" && w !== null && !Array.isArray(w))
        .map((w) => ({
          id: typeof w.id === "string" ? w.id : undefined,
          triggerPhrase:
            typeof w.triggerPhrase === "string" ? w.triggerPhrase : undefined,
          hiddenComplexity: Array.isArray(w.hiddenComplexity)
            ? w.hiddenComplexity.filter((x): x is string => typeof x === "string")
            : undefined,
        }))
    : [];

  const existingTriggers = new Set(
    existingWarnings
      .map((w) => (typeof w.triggerPhrase === "string" ? w.triggerPhrase.toLowerCase() : ""))
      .filter((t) => t !== "")
  );

  const lowerMessage = rawMessage.toLowerCase();
  const warnings: Array<{
    id?: string;
    triggerPhrase?: string;
    hiddenComplexity?: string[];
  }> = [...existingWarnings];

  for (const keyword of ICEBERG_KEYWORDS) {
    // skip if an existing triggerPhrase already contains the keyword
    const alreadyCovered = [...existingTriggers].some((t) => t.includes(keyword));
    if (lowerMessage.includes(keyword) && !alreadyCovered) {
      warnings.push({
        id: `iceberg-safety-${keyword}`,
        triggerPhrase: keyword,
        hiddenComplexity: ICEBERG_HELPER[keyword] ?? ["Hidden complexity"],
      });
      existingTriggers.add(keyword);
    }
  }
  payload.icebergWarnings = warnings;

  // Parse through schema to validate
  return BriefAuditResponseSchema.parse(payload);
}