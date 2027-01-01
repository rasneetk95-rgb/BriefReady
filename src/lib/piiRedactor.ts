export interface RedactPIIResult {
  redactedText: string;
  maskedCount: number;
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

const NON_NAME_FIRST_WORDS = new Set<string>([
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
  "needs",
  "looking",
  "flexible",
  "urgent",
  "asap",
  "no",
  "yes",
]);

function isLikelyPhoneNumber(candidate: string): boolean {
  if (ISO_DATE_PREFIX.test(candidate)) {
    return false;
  }

  const digits = candidate.replace(/\D/g, "");
  if (candidate.startsWith("+")) {
    return digits.length >= 8 && digits.length <= 15;
  }

  return digits.length >= 10 && digits.length <= 13;
}

function splitLeadingName(rawCandidate: string): {
  name: string;
  remainder: string;
} | null {
  const tokenPattern = /[A-Za-z][a-zA-Z.'-]*/g;
  const firstMatch = tokenPattern.exec(rawCandidate);
  if (!firstMatch) {
    return null;
  }

  const firstWord = firstMatch[0];
  if (NON_NAME_FIRST_WORDS.has(firstWord.toLowerCase())) {
    return null;
  }

  let endIndex = firstMatch.index + firstWord.length;

  let nextMatch: RegExpExecArray | null = tokenPattern.exec(rawCandidate);
  while (nextMatch !== null) {
    const word = nextMatch[0];
    // Only absorb subsequent words when capitalized (avoid eating "and", "from", etc.)
    if (!/^[A-Z]/.test(word) || NON_NAME_FIRST_WORDS.has(word.toLowerCase())) {
      break;
    }
    endIndex = nextMatch.index + word.length;
    nextMatch = tokenPattern.exec(rawCandidate);
  }

  return {
    name: rawCandidate.slice(0, endIndex),
    remainder: rawCandidate.slice(endIndex),
  };
}

export function redactPII(text: string): RedactPIIResult {
  if (!text) {
    return { redactedText: "", maskedCount: 0 };
  }

  let maskedCount = 0;
  let redactedText = text;

  // 1. Emails first so domain parts are never matched as @handles.
  redactedText = redactedText.replace(EMAIL_PATTERN, () => {
    maskedCount += 1;
    return "[EMAIL_REDACTED]";
  });

  // 2. Phone numbers (Indian and international formats).
  redactedText = redactedText.replace(PHONE_PATTERN, (match: string) => {
    if (!isLikelyPhoneNumber(match)) {
      return match;
    }
    maskedCount += 1;
    return "[PHONE_REDACTED]";
  });

  // 3. @handles before name labels so "Contact: @handle" becomes "Contact: [HANDLE_REDACTED]".
  redactedText = redactedText.replace(HANDLE_PATTERN, () => {
    maskedCount += 1;
    return "[HANDLE_REDACTED]";
  });

  // 4. Explicit personal-detail name prefixes.
  const replacePrefixedName = (
    fullMatch: string,
    prefix: string,
    rawName: string
  ): string => {
    const split = splitLeadingName(rawName);
    if (!split) {
      return fullMatch;
    }
    maskedCount += 1;
    return `${prefix}[NAME_REDACTED]${split.remainder}`;
  };

  redactedText = redactedText.replace(INTRO_NAME_PATTERN, replacePrefixedName);
  redactedText = redactedText.replace(LABEL_NAME_PATTERN, replacePrefixedName);

  return { redactedText, maskedCount };
}
