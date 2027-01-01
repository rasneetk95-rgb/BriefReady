import assert from "node:assert/strict";
import { maskAuditForStorage } from "../maskForStorage";
import { redactPII } from "../piiRedactor";
import { BriefAuditResponseSchema, type BriefAuditResponse } from "../schema";

function makeSampleAudit(overrides?: Partial<BriefAuditResponse>): BriefAuditResponse {
  return {
    originalMessage:
      "Name: Rahul Sharma\nEmail: rahul.sharma@example.com\nPhone: +91 98765 43210\nHandle: @rahul_studio\nClient Rahul Sharma asked for a 5-page site in 2025 2026 2027.",
    detectedLanguage: "English",
    translatedSummary: "Rahul Sharma needs a 5-page marketing website.",
    confirmed: [
      {
        id: "rahul-confirm-1",
        category: "Scope",
        statement: "Rahul Sharma wants a 5-page site",
        source_quote: "Client Rahul Sharma asked for a 5-page site",
        quote_verified: true,
      },
    ],
    unclear: [
      {
        id: "rahul-unclear-1",
        phrase: "modern site",
        reason: "Contact rahul.sharma@example.com to clarify style",
        source_quote: "5-page site",
        quote_verified: true,
      },
    ],
    missing: [
      {
        id: "missing-1",
        field: "Budget",
        whyItMatters: "Need to confirm with +91 98765 43210",
      },
    ],
    conflicts: [
      {
        id: "conflict-1",
        title: "Timeline clash",
        quoteA: "Rahul Sharma wants launch tomorrow",
        quoteB: "Planning roadmap for 2025 2026 2027",
        explanation: "Ask @rahul_studio to confirm milestones.",
      },
    ],
    icebergWarnings: [
      {
        id: "ice-1",
        triggerPhrase: "custom portal for Rahul Sharma",
        hiddenComplexity: ["Auth for rahul.sharma@example.com"],
      },
    ],
    draftBrief: {
      projectGoal: "Build site for Rahul Sharma",
      pagesOrScreens: "5 pages",
      coreFeatures: "Contact form",
      contentOwnership: "Rahul Sharma provides copy",
      deadline: "2025 2026 2027",
      budget: "To be confirmed",
      definitionOfDone: "To be confirmed",
    },
    deliverablesChecklist: [
      {
        id: "del-rahul-1",
        item: "Deliver homepage copy approved by Rahul Sharma",
        status: "Confirmed",
        source_quote: "Rahul Sharma asked for a 5-page site",
      },
    ],
    questions: [
      {
        id: "q-rahul-1",
        priority: "High",
        questionText: "Hi Rahul Sharma, what is your target budget?",
        fillInTheBlankOptions: ["₹25k", "₹50k"],
        riskIfSkipped: "Scope creep risk for @rahul_studio",
        selected: true,
        group: "primary",
      },
    ],
    ...overrides,
  };
}

function testLowercaseIntroNameAndBoundaries() {
  const input = "Hi, my name is rahul sharma and I need a landing page.";
  const result = redactPII(input);
  assert.equal(
    result.redactedText,
    "Hi, my name is [NAME_REDACTED] and I need a landing page."
  );
  assert.equal(result.maskedCount, 1);
  assert.deepEqual(result.matchedValues, [
    { value: "rahul sharma", placeholder: "[NAME_REDACTED]" },
  ]);

  const input2 = "Hello my name is rahul sharma wants a website";
  const result2 = redactPII(input2);
  assert.equal(
    result2.redactedText,
    "Hello my name is [NAME_REDACTED] wants a website"
  );

  const input3 = "My name is Priya Nair, from Bengaluru looking for help.";
  const result3 = redactPII(input3);
  assert.equal(
    result3.redactedText,
    "My name is [NAME_REDACTED], from Bengaluru looking for help."
  );

  const input4 = "Name: rahul sharma\nNext line should stay intact";
  const result4 = redactPII(input4);
  assert.equal(
    result4.redactedText,
    "Name: [NAME_REDACTED]\nNext line should stay intact"
  );

  const input5 = "My name is Amit Verma. Let us start Monday.";
  const result5 = redactPII(input5);
  assert.equal(
    result5.redactedText,
    "My name is [NAME_REDACTED]. Let us start Monday."
  );

  console.log("PASS testLowercaseIntroNameAndBoundaries");
}

function testYearsNotMaskedAsPhone() {
  const input = "Roadmap covers 2025 2026 2027 and archive 2022-2023-2024.";
  const result = redactPII(input);
  assert.equal(result.redactedText, input);
  assert.equal(result.maskedCount, 0);
  assert.deepEqual(result.matchedValues, []);

  // Ensure real phone numbers are still masked right alongside years.
  const mixed = "Plan for 2025 2026 2027. Call +91 98765 43210 or 9876543210.";
  const mixedResult = redactPII(mixed);
  assert.equal(
    mixedResult.redactedText,
    "Plan for 2025 2026 2027. Call [PHONE_REDACTED] or [PHONE_REDACTED]."
  );
  assert.equal(mixedResult.maskedCount, 2);

  console.log("PASS testYearsNotMaskedAsPhone");
}

function testCrossFieldScrubbingAndIdsPreserved() {
  const audit = makeSampleAudit();
  const message =
    "Name: Rahul Sharma\nEmail: rahul.sharma@example.com\nPhone: +91 98765 43210\nHandle: @rahul_studio\nClient Rahul Sharma asked for a 5-page site in 2025 2026 2027.";
  const summary =
    "Unlabelled mention: rahul sharma requested launch across 2025 2026 2027.";

  const masked = maskAuditForStorage({ message, summary, audit });

  // Schema stays 100% valid.
  const parsed = BriefAuditResponseSchema.safeParse(masked.audit);
  assert.equal(parsed.success, true);

  // Title is derived from masked message and contains no PII.
  assert.equal(masked.title.includes("Rahul"), false);
  assert.equal(masked.title.includes("[NAME_REDACTED]"), true);

  // Unlabelled occurrences across message, summary, and nested audit JSON are masked.
  const serializedNonIds = JSON.stringify({
    title: masked.title,
    message: masked.message,
    summary: masked.summary,
    originalMessage: masked.audit.originalMessage,
    translatedSummary: masked.audit.translatedSummary,
    confirmed: masked.audit.confirmed.map((c) => ({ ...c, id: "" })),
    unclear: masked.audit.unclear.map((u) => ({ ...u, id: "" })),
    missing: masked.audit.missing.map((m) => ({ ...m, id: "" })),
    conflicts: masked.audit.conflicts.map((c) => ({ ...c, id: "" })),
    icebergWarnings: masked.audit.icebergWarnings.map((i) => ({ ...i, id: "" })),
    draftBrief: masked.audit.draftBrief,
    deliverablesChecklist: masked.audit.deliverablesChecklist.map((d) => ({
      ...d,
      id: "",
    })),
    questions: masked.audit.questions.map((q) => ({ ...q, id: "" })),
  });

  assert.equal(/rahul sharma/i.test(serializedNonIds), false);
  assert.equal(/rahul\.sharma@example\.com/i.test(serializedNonIds), false);
  assert.equal(/\+91 98765 43210/.test(serializedNonIds), false);
  assert.equal(/@rahul_studio/i.test(serializedNonIds), false);

  // Consecutive years are preserved untouched.
  assert.equal(masked.message.includes("2025 2026 2027"), true);
  assert.equal(masked.summary.includes("2025 2026 2027"), true);
  assert.equal(masked.audit.draftBrief.deadline, "2025 2026 2027");

  // All id fields are preserved verbatim (even if containing the name substring).
  assert.equal(masked.audit.confirmed[0]?.id, "rahul-confirm-1");
  assert.equal(masked.audit.unclear[0]?.id, "rahul-unclear-1");
  assert.equal(masked.audit.deliverablesChecklist[0]?.id, "del-rahul-1");
  assert.equal(masked.audit.questions[0]?.id, "q-rahul-1");

  // Cross-field scrubbing also works when extraMatches are provided (e.g., from pre-redacted client session).
  const preMasked = maskAuditForStorage(
    {
      message: "Project kickoff message",
      summary: "Quote approved by Vikram Joshi.",
      audit: makeSampleAudit({
        originalMessage: "Vikram Joshi approved phase 1.",
      }),
    },
    [{ value: "Vikram Joshi", placeholder: "[NAME_REDACTED]" }]
  );
  assert.equal(preMasked.summary, "Quote approved by [NAME_REDACTED].");
  assert.equal(
    preMasked.audit.originalMessage,
    "[NAME_REDACTED] approved phase 1."
  );

  console.log("PASS testCrossFieldScrubbingAndIdsPreserved");
}

function testTitleLengthBounds() {
  const longMessage =
    "Name: Anita Rao wants a comprehensive multi-vendor e-commerce platform with inventory management, shipping automation, and GST invoicing.";
  const masked = maskAuditForStorage({
    message: longMessage,
    summary: "",
    audit: makeSampleAudit(),
  });
  assert.equal(masked.title.length >= 1 && masked.title.length <= 200, true);
  assert.equal(/anita rao/i.test(masked.title), false);
  console.log("PASS testTitleLengthBounds");
}

testLowercaseIntroNameAndBoundaries();
testYearsNotMaskedAsPhone();
testCrossFieldScrubbingAndIdsPreserved();
testTitleLengthBounds();
console.log("ALL MASK FOR STORAGE TESTS PASS");
