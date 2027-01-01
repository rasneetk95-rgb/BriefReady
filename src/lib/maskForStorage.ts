import { redactPII, type PiiMatchedValue } from "./piiRedactor";
import type { BriefAuditResponse } from "./schema";

export interface StorageAuditPayload {
  title?: string;
  message: string;
  summary: string;
  audit: BriefAuditResponse;
}

export interface MaskedStorageAuditPayload {
  title: string;
  message: string;
  summary: string;
  audit: BriefAuditResponse;
}

const MAX_TITLE_LENGTH = 60;
const HARD_MAX_TITLE_LENGTH = 200;
const FALLBACK_TITLE = "Untitled Audit";

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function isPlaceholderValue(value: string): boolean {
  return /^\[(?:EMAIL|PHONE|HANDLE|NAME)_REDACTED\]$/i.test(value.trim());
}

/**
 * Deduplicates and sorts collected matches longest-first so full names
 * (e.g. "Rahul Sharma") are scrubbed before shorter substrings.
 */
function normalizeMatches(matches: ReadonlyArray<PiiMatchedValue>): PiiMatchedValue[] {
  const byKey = new Map<string, PiiMatchedValue>();

  for (const item of matches) {
    const value = item.value.trim();
    if (!value || value.length < 2 || isPlaceholderValue(value)) {
      continue;
    }

    const key = value.toLowerCase();
    if (!byKey.has(key)) {
      byKey.set(key, { value, placeholder: item.placeholder });
    }
  }

  return Array.from(byKey.values()).sort((a, b) => b.value.length - a.value.length);
}

function scrubKnownMatches(
  text: string,
  matches: ReadonlyArray<PiiMatchedValue>
): string {
  if (!text || matches.length === 0) {
    return text;
  }

  let result = text;
  for (const match of matches) {
    const escaped = escapeRegExp(match.value);
    // Use alphanumeric boundaries instead of \b so values starting/ending with "+", ".", or "@" match cleanly.
    const pattern = new RegExp(
      `(?<![A-Za-z0-9])${escaped}(?![A-Za-z0-9])`,
      "gi"
    );
    result = result.replace(pattern, match.placeholder);
  }

  return result;
}

function collectMatchesFromValue(
  value: unknown,
  collector: PiiMatchedValue[],
  keyName?: string
): void {
  if (keyName === "id") {
    return;
  }

  if (typeof value === "string") {
    const { matchedValues } = redactPII(value);
    collector.push(...matchedValues);
    return;
  }

  if (Array.isArray(value)) {
    for (const item of value) {
      collectMatchesFromValue(item, collector);
    }
    return;
  }

  if (value !== null && typeof value === "object") {
    for (const [entryKey, entryValue] of Object.entries(value)) {
      collectMatchesFromValue(entryValue, collector, entryKey);
    }
  }
}

function maskValueRecursively<T>(
  value: T,
  knownMatches: ReadonlyArray<PiiMatchedValue>,
  keyName?: string
): T {
  if (keyName === "id") {
    return value;
  }

  if (typeof value === "string") {
    const firstPass = redactPII(value).redactedText;
    const scrubbed = scrubKnownMatches(firstPass, knownMatches);
    return scrubbed as T;
  }

  if (Array.isArray(value)) {
    return value.map((item) =>
      maskValueRecursively(item, knownMatches)
    ) as T;
  }

  if (value !== null && typeof value === "object") {
    const nextObject: Record<string, unknown> = {};
    for (const [entryKey, entryValue] of Object.entries(value)) {
      nextObject[entryKey] = maskValueRecursively(
        entryValue,
        knownMatches,
        entryKey
      );
    }
    return nextObject as T;
  }

  return value;
}

/**
 * Derives a short, single-line title (~60 chars) from an already-masked message.
 */
export function deriveAuditTitle(maskedMessage: string): string {
  const collapsed = maskedMessage.replace(/\s+/g, " ").trim();
  if (!collapsed) {
    return FALLBACK_TITLE;
  }

  if (collapsed.length <= MAX_TITLE_LENGTH) {
    return collapsed;
  }

  const sliced = collapsed.slice(0, MAX_TITLE_LENGTH);
  const lastSpace = sliced.lastIndexOf(" ");
  const cleanCut =
    lastSpace >= Math.floor(MAX_TITLE_LENGTH * 0.6)
      ? sliced.slice(0, lastSpace)
      : sliced;

  const trimmed = cleanCut.replace(/[\s,.;:!?-]+$/g, "").trim();
  return trimmed.length > 0 ? `${trimmed}…` : FALLBACK_TITLE;
}

/**
 * Masks all PII across title, message, summary, and every non-`id` string inside `audit`.
 * Performs cross-field scrubbing so labelled names/emails/phones/handles discovered in any
 * field (or passed via `extraMatches`) are also removed wherever they appear without a label.
 */
export function maskAuditForStorage(
  payload: StorageAuditPayload,
  extraMatches: ReadonlyArray<PiiMatchedValue> = []
): MaskedStorageAuditPayload {
  const collected: PiiMatchedValue[] = [...extraMatches];

  const messageFirstPass = redactPII(payload.message);
  collected.push(...messageFirstPass.matchedValues);

  const summaryFirstPass = redactPII(payload.summary);
  collected.push(...summaryFirstPass.matchedValues);

  if (payload.title) {
    const titleFirstPass = redactPII(payload.title);
    collected.push(...titleFirstPass.matchedValues);
  }

  collectMatchesFromValue(payload.audit, collected);

  const knownMatches = normalizeMatches(collected);

  const maskedMessage = scrubKnownMatches(
    messageFirstPass.redactedText,
    knownMatches
  );
  const maskedSummary = scrubKnownMatches(
    summaryFirstPass.redactedText,
    knownMatches
  );
  const maskedAudit = maskValueRecursively(payload.audit, knownMatches);

  let maskedTitle: string;
  if (payload.title && payload.title.trim().length > 0) {
    const rawMaskedTitle = scrubKnownMatches(
      redactPII(payload.title).redactedText,
      knownMatches
    )
      .replace(/\s+/g, " ")
      .trim();
    maskedTitle =
      rawMaskedTitle.length > 0
        ? rawMaskedTitle.slice(0, HARD_MAX_TITLE_LENGTH)
        : deriveAuditTitle(maskedMessage);
  } else {
    maskedTitle = deriveAuditTitle(maskedMessage);
  }

  return {
    title: maskedTitle,
    message: maskedMessage,
    summary: maskedSummary,
    audit: maskedAudit,
  };
}
