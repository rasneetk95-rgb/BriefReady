export interface PiiMatchedValue {
  value: string;
  placeholder: string;
}

export interface RedactPIIResult {
  redactedText: string;
  maskedCount: number;
  matchedValues: PiiMatchedValue[];
}

const EMAIL_PATTERN = /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/g;

// Matches international (+CC ...) and Indian/local 10-13 digit phone formats
// without spanning across " - " ranges or currency amounts.
const PHONE_PATTERN =
  /(?<![\w+₹$€£])(?:\+\d{1,3}[\s.-]?)?(?:\(\d{2,4}\)[\s.-]?)?\d{2,13}(?:[\s.-]\d{2,6}){0,4}(?!\w)/g;

const HANDLE_PATTERN =
  /(?<![\w.])@[A-Za-z0-9_](?:[A-Za-z0-9._-]{0,29}[A-Za-z0-9_])?(?![\w-])/g;

const INTRO_NAME_PATTERN =
  /(\bmy\s+name\s+is\s+)(?!\[)([A-Za-z][a-zA-Z.'-]*(?:[ \t]+[A-Za-z][a-zA-Z.'-]*){0,2})/gi;

const LABEL_NAME_PATTERN =
  /(\b(?:client\s+name|contact\s+name|contact\s+person|full\s+name|name|client|contact|founder|owner|sender|poc)\s*:\s*)(?!\[)([A-Za-z][a-zA-Z.'-]*(?:[ \t]+[A-Za-z][a-zA-Z.'-]*){0,2})/gi;

const ISO_DATE_PREFIX = /^\d{4}-\d{2}-\d{2}/;
const FOUR_DIGIT_YEAR = /^(?:19|20)\d{2}$/;

const NON_NAME_WORDS = new Set<string>([
  "a",
  "an",
  "the",
  "to",
  "be",
  "confirmed",
  "tbd",
  "tbc",
  "na",
  "none",
  "unknown",
  "pending",
  "me",
  "us",
  "via",
  "call",
  "email",
  "whatsapp",
  "phone",
  "number",
  "here",
  "same",
  "see",
  "below",
  "above",
  "wants",
  "want",
  "needs",
  "need",
  "looking",
  "flexible",
  "urgent",
  "asap",
  "no",
  "yes",
  "and",
  "or",
  "but",
  "so",
  "from",
  "with",
  "for",
  "at",
  "in",
  "on",
  "by",
  "of",
  "is",
  "am",
  "are",
  "was",
  "were",
  "will",
  "would",
  "can",
  "could",
  "should",
  "have",
  "has",
  "had",
  "i",
  "we",
  "my",
  "our",
  "your",
  "their",
  "this",
  "that",
  "please",
  "pls",
  "hi",
  "hello",
  "hey",
  "about",
  "regarding",
  "calling",
  "reaching",
  "writing",
  "messaging",
]);

function isConsecutiveYears(candidate: string): boolean {
  const parts = candidate.trim().split(/[\s.-]+/).filter(Boolean);
  if (parts.length < 2) {
    return false;
  }

  return parts.every((part) => FOUR_DIGIT_YEAR.test(part));
}

function isLikelyPhoneNumber(candidate: string): boolean {
  if (ISO_DATE_PREFIX.test(candidate)) {
    return false;
  }

  // Avoid flagging year sequences like "2025 2026 2027" or "2024-2025-2026".
  if (!candidate.startsWith("+") && isConsecutiveYears(candidate)) {
    return false;
  }

  const digits = candidate.replace(/\D/g, "");
  if (candidate.startsWith("+")) {
    return digits.length >= 8 && digits.length <= 15;
  }

  return digits.length >= 10 && digits.length <= 13;
}

function splitLeadingName(
  rawCandidate: string,
  allowLowercaseSubsequent: boolean
): {
  name: string;
  remainder: string;
} | null {
  const tokenPattern = /[A-Za-z][a-zA-Z.'-]*/g;
  const firstMatch = tokenPattern.exec(rawCandidate);
  if (!firstMatch) {
    return null;
  }

  const firstWord = firstMatch[0];
  const normalizedFirst = firstWord.replace(/[.'-]+$/g, "").toLowerCase();
  if (!normalizedFirst || NON_NAME_WORDS.has(normalizedFirst)) {
    return null;
  }

  let endIndex = firstMatch.index + firstWord.length;

  let nextMatch: RegExpExecArray | null = tokenPattern.exec(rawCandidate);
  while (nextMatch !== null) {
    const gap = rawCandidate.slice(endIndex, nextMatch.index);
    // Stop on punctuation or newlines between words.
    if (!/^[ \t]+$/.test(gap)) {
      break;
    }

    const word = nextMatch[0];
    const normalizedWord = word.replace(/[.'-]+$/g, "").toLowerCase();
    if (!normalizedWord || NON_NAME_WORDS.has(normalizedWord)) {
      break;
    }

    if (!allowLowercaseSubsequent && !/^[A-Z]/.test(word)) {
      break;
    }

    // Do not swallow trailing sentence punctuation glued to the last token.
    const cleanWord = word.replace(/[.]+$/, "");
    endIndex = nextMatch.index + cleanWord.length;

    if (cleanWord.length !== word.length) {
      break;
    }

    nextMatch = tokenPattern.exec(rawCandidate);
  }

  // Strip trailing sentence dot if only a single word matched (e.g. "my name is Rahul.")
  const rawName = rawCandidate.slice(0, endIndex);
  const trimmedTrailingDots = rawName.replace(/\.+$/, "");
  const finalEnd = trimmedTrailingDots.length > 0 ? trimmedTrailingDots.length : endIndex;

  return {
    name: rawCandidate.slice(0, finalEnd),
    remainder: rawCandidate.slice(finalEnd),
  };
}

export function redactPII(text: string): RedactPIIResult {
  if (!text) {
    return { redactedText: "", maskedCount: 0, matchedValues: [] };
  }

  let maskedCount = 0;
  let redactedText = text;
  const matchedValues: PiiMatchedValue[] = [];

  const recordMatch = (value: string, placeholder: string) => {
    const trimmed = value.trim();
    if (!trimmed) {
      return;
    }
    matchedValues.push({ value: trimmed, placeholder });
  };

  // 1. Emails first so domain parts are never matched as @handles.
  redactedText = redactedText.replace(EMAIL_PATTERN, (match: string) => {
    maskedCount += 1;
    recordMatch(match, "[EMAIL_REDACTED]");
    return "[EMAIL_REDACTED]";
  });

  // 2. Phone numbers (Indian and international formats).
  redactedText = redactedText.replace(PHONE_PATTERN, (match: string) => {
    if (!isLikelyPhoneNumber(match)) {
      return match;
    }
    maskedCount += 1;
    recordMatch(match, "[PHONE_REDACTED]");
    return "[PHONE_REDACTED]";
  });

  // 3. @handles before name labels so "Contact: @handle" becomes "Contact: [HANDLE_REDACTED]".
  redactedText = redactedText.replace(HANDLE_PATTERN, (match: string) => {
    maskedCount += 1;
    recordMatch(match, "[HANDLE_REDACTED]");
    return "[HANDLE_REDACTED]";
  });

  // 4. Explicit personal-detail name prefixes.
  const makePrefixedNameReplacer =
    (allowLowercaseSubsequent: boolean) =>
    (fullMatch: string, prefix: string, rawName: string): string => {
      const split = splitLeadingName(rawName, allowLowercaseSubsequent);
      if (!split) {
        return fullMatch;
      }
      maskedCount += 1;
      recordMatch(split.name, "[NAME_REDACTED]");
      return `${prefix}[NAME_REDACTED]${split.remainder}`;
    };

  // Allow lowercase multi-word names after "my name is ..." (e.g. "my name is rahul sharma and ...").
  redactedText = redactedText.replace(
    INTRO_NAME_PATTERN,
    makePrefixedNameReplacer(true)
  );
  redactedText = redactedText.replace(
    LABEL_NAME_PATTERN,
    makePrefixedNameReplacer(true)
  );

  return { redactedText, maskedCount, matchedValues };
}
