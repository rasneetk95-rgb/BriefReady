import { BriefAuditResponse } from "./schema";

/**
 * Normalizes text for quote matching:
 * lowercases, trims, strips surrounding straight and curly quotes,
 * collapses whitespace/newlines to a single space.
 */
export function normalizeForMatch(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/^["'`“”‘’]+|["'`“”‘’]+$/g, "")
    .trim()
    .replace(/\s+/g, " ");
}

/**
 * Returns true if quote is an exact normalized substring of rawMessage.
 * Returns false if quote is shorter than 2 characters.
 */
export function isQuoteInOriginal(rawMessage: string, quote: string): boolean {
  if (typeof quote !== "string" || typeof rawMessage !== "string") {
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
 * item, verifies source_quote on deliverablesChecklist items (deleting the
 * quote when it cannot be found in the original message), and drops conflicts
 * whose quoteA or quoteB is not present in the original message.
 * Never trusts LLM self-reporting.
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

  const verifiedChecklist = audit.deliverablesChecklist.map((item) => {
    if (item.source_quote === undefined) {
      return item;
    }
    if (isQuoteInOriginal(rawMessage, item.source_quote)) {
      return item;
    }
    const rest = { ...item };
    delete rest.source_quote;
    return rest;
  });

  const verifiedConflicts = audit.conflicts.filter(
    (c) =>
      isQuoteInOriginal(rawMessage, c.quoteA) &&
      isQuoteInOriginal(rawMessage, c.quoteB)
  );

  return {
    ...audit,
    confirmed: verifiedConfirmed,
    unclear: verifiedUnclear,
    deliverablesChecklist: verifiedChecklist,
    conflicts: verifiedConflicts,
  };
}