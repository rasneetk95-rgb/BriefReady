import { type BriefAuditResponse } from "./schema";
import { applyBriefGuardrails } from "./briefGuardrails";
import { verifyAllQuotes } from "./quoteVerifier";
import { buildAuditMessages } from "./auditPrompt";

const DEFAULT_BASE_URL = "https://api.openai.com/v1";
const TIMEOUT_MS = 25000;

/**
 * Calls the LLM API (OpenAI-compatible) via fetch with JSON mode and a
 * 25-second AbortController timeout. Returns the raw response text.
 */
async function callLlm(
  systemPrompt: string,
  userPrompt: string,
  extraGuidance?: string
): Promise<string> {
  const apiKey = process.env.LLM_API_KEY;
  const baseUrl = process.env.LLM_API_BASE_URL ?? DEFAULT_BASE_URL;
  const model = process.env.LLM_MODEL ?? "gpt-4o-mini";

  const messages: Array<{ role: string; content: string }> = [
    { role: "system", content: systemPrompt },
    { role: "user", content: userPrompt },
  ];

  if (extraGuidance) {
    messages.push({ role: "user", content: extraGuidance });
  }

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), TIMEOUT_MS);

  try {
    const response = await fetch(`${baseUrl}/chat/completions`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model,
        messages,
        temperature: 0.1,
        response_format: { type: "json_object" },
      }),
      signal: controller.signal,
    });

    if (!response.ok) {
      throw new Error(`LLM request failed with status ${response.status}`);
    }

    const data: unknown = await response.json();
    if (
      !data ||
      typeof data !== "object" ||
      !("choices" in data) ||
      !Array.isArray((data as { choices: unknown }).choices) ||
      (data as { choices: unknown[] }).choices.length === 0
    ) {
      throw new Error("LLM returned no choices");
    }

    const firstChoice = (data as { choices: Array<{ message?: { content?: string } }> })
      .choices[0];
    const content = firstChoice?.message?.content;
    if (typeof content !== "string") {
      throw new Error("LLM returned empty content");
    }
    return content;
  } catch (error) {
    if (error instanceof Error && error.name === "AbortError") {
      throw new Error("LLM request timed out after 25 seconds");
    }
    throw error;
  } finally {
    clearTimeout(timeoutId);
  }
}

/**
 * Runs the full audit pipeline: LLM call -> guardrails -> quote verification.
 * Retries once on JSON/Zod validation failure.
 */
export async function runAuditPipeline(
  rawMessage: string
): Promise<BriefAuditResponse> {
  const { systemPrompt, userPrompt } = buildAuditMessages(rawMessage);

  let lastError: Error | null = null;

  for (let attempt = 1; attempt <= 2; attempt++) {
    try {
      const extraGuidance =
        attempt === 2 && lastError
          ? `Your previous response failed validation with this error: ${lastError.message}. Please correct your output to match the schema exactly.`
          : undefined;

      const rawContent = await callLlm(systemPrompt, userPrompt, extraGuidance);

      let parsedJson: unknown;
      try {
        parsedJson = JSON.parse(rawContent);
      } catch (parseError) {
        const message = parseError instanceof Error ? parseError.message : "JSON parse error";
        throw new Error(`Invalid JSON from LLM: ${message}`);
      }

      const guarded = applyBriefGuardrails(rawMessage, parsedJson);
      const verified = verifyAllQuotes(rawMessage, guarded);
      return verified;
    } catch (error) {
      if (error instanceof Error) {
        lastError = error;
      } else {
        lastError = new Error("Unknown error");
      }
      if (attempt === 2) {
        const msg = lastError.message;
        if (msg.includes("timed out")) {
          throw new Error("Audit request timed out. Please try again.");
        }
        throw new Error("Audit failed to generate a valid response. Please try again.");
      }
    }
  }

  throw new Error("Audit failed to generate a valid response. Please try again.");
}
