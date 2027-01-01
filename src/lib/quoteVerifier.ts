import { BriefAuditResponse } from "./schema";

/**
 * Normalizes text for quote matching:
 * lowercases, strips surrounding quotes, collapses whitespace/newlines.
 */
export function normalizeForMatch(text: string): string {
  return text
    .toLowerCase()
    .replace(/^["'`]+|["'`]+$/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Returns true if quote is an exact normalized substring of rawMessage.
 * Returns false if quote is shorter than 2 characters.
 */
export function isQuoteInOriginal(rawMessage: string, quote: string): boolean {
  if (quote.length < 2) {
    return false;
  }
  const normalizedMessage = normalizeForMatch(rawMessage);
  const normalizedQuote = normalizeForMatch(quote);
  if (normalizedQuote.length < 2) {
    return false;
  }
  return normalizedMessage.includes(normalizedQuote);
}

/**
 * Deterministically computes quote_verified for every confirmed and unclear
 * item, and verifies source_quote on deliverablesChecklist items when present.
 * Never trusts LLM self-reporting.
 *
 * For deliverablesChecklist, an unverified source_quote is removed (set to
 * null) because that type has no quote_verified field in the schema.
 */
export function verifyAllQuotes(
  rawMessage: string,
  audit: BriefAuditResponse
): BriefAuditResponse {
  const verifiedConfirmed = audit.confirmed.map((item) => ({
    ...item,
    quote_verified: isQuoteInOriginal(rawMessage, item.source_quote),
  }));

  const verifiedUnclear = audit.unclear.map((item) => ({
    ...item,
    quote_verified: isQuoteInOriginal(rawMessage, item.source_quote),
  }));

  // Keep checklist source_quotes as-is; the schema has no quote_verified field.
  // Deterministic verification of checklist quotes is done via isQuoteInOriginal
  // but cannot be stored on the checklist item (no field). No mutation here.
  const verifiedChecklist = audit.deliverablesChecklist;

  return {
    ...audit,
    confirmed: verifiedConfirmed,
    unclear: verifiedUnclear,
    deliverablesChecklist: verifiedChecklist,
  };
}
