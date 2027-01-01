import { BriefAuditResponseSchema, type BriefAuditResponse } from "./schema";

/**
 * Normalizes empty, null, "N/A", "Not specified", or "Unknown" values
 * in a draftBrief field to "To be confirmed".
 */
function normalizeDraftField(value: string | null | undefined): string {
  if (value === null || value === undefined) {
    return "To be confirmed";
  }
  const trimmed = value.trim();
  if (trimmed === "" || trimmed === "N/A" || trimmed === "Not specified" || trimmed === "Unknown") {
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
 * schema-validated BriefAuditResponse.
 */
export function applyBriefGuardrails(
  rawMessage: string,
  rawPayload: unknown
): BriefAuditResponse {
  const payload =
    rawPayload && typeof rawPayload === "object" ? (rawPayload as Record<string, unknown>) : {};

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

  if (draftBrief && typeof draftBrief === "object") {
    const draft = draftBrief as Record<string, unknown>;
    for (const key of draftKeys) {
      normalizedDraft[key] = normalizeDraftField(draft[key] as string | null | undefined);
    }
  } else {
    for (const key of draftKeys) {
      normalizedDraft[key] = "To be confirmed";
    }
  }
  payload.draftBrief = normalizedDraft;

  // Iceberg safety-net check
  const lowerMessage = rawMessage.toLowerCase();
  const existingWarnings = Array.isArray(payload.icebergWarnings)
    ? (payload.icebergWarnings as Array<{ triggerPhrase?: string; id?: string; hiddenComplexity?: string[] }>)
    : [];

  const existingTriggers = new Set(
    existingWarnings.map((w) => (w.triggerPhrase ?? "").toLowerCase())
  );

  for (const keyword of ICEBERG_KEYWORDS) {
    if (lowerMessage.includes(keyword) && !existingTriggers.has(keyword)) {
      existingWarnings.push({
        id: `iceberg-safety-${keyword}`,
        triggerPhrase: keyword,
        hiddenComplexity: ICEBERG_HELPER[keyword] ?? ["Hidden complexity"],
      });
      existingTriggers.add(keyword);
    }
  }
  payload.icebergWarnings = existingWarnings;

  // Parse through schema to validate
  return BriefAuditResponseSchema.parse(payload);
}
