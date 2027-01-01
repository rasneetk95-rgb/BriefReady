import { type BriefAuditResponse } from "./schema";
import { z } from "zod";
import { applyBriefGuardrails } from "./briefGuardrails";
import { verifyAllQuotes } from "./quoteVerifier";
import { buildAuditMessages } from "./auditPrompt";

const DEFAULT_BASE_URL = "https://api.openai.com/v1";
const TIMEOUT_MS = 25000;
const MODEL_PLACEHOLDER = "your_api_key_here";

/** Typed error for timeouts so callers can distinguish 504 from 502. */
export class TimeoutError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "TimeoutError";
  }
}

/** Typed error for HTTP 429 so callers can surface "try again in X seconds". */
export class RateLimitError extends Error {
  retryAfterSeconds: number;
  constructor(seconds: number) {
    super(`AI is busy, try again in ${seconds} seconds`);
    this.name = "RateLimitError";
    this.retryAfterSeconds = seconds;
  }
}

/**
 * Validates the LLM API key at startup of each call: fails before fetch when
 * it is missing, blank, or still the .env.example placeholder.
 */
function getApiKey(): string {
  const apiKey = process.env.LLM_API_KEY;
  if (!apiKey || apiKey.trim() === "" || apiKey.trim() === MODEL_PLACEHOLDER) {
    throw new Error("LLM_API_KEY is not set");
  }
  return apiKey.trim();
}

/**
 * Calls the LLM API (OpenAI-compatible) via fetch with JSON mode and a
 * 25-second AbortController timeout. Returns the raw response text.
 */
async function callLlm(
  systemPrompt: string,
  userPrompt: string,
  extraGuidance?: string
): Promise<string> {
  // Fail before fetch when the key is missing/blank/placeholder
  const apiKey = getApiKey();

  const baseUrl = (process.env.LLM_API_BASE_URL ?? "").trim() || DEFAULT_BASE_URL;
  const model =
    process.env.LLM_MODEL?.trim() || "gpt-4o-mini";

  // Strip any trailing slash so the endpoint is never "//chat/completions"
  const endpoint = `${baseUrl.replace(/\/+$/, "")}/chat/completions`;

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
    const response = await fetch(endpoint, {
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
      if (response.status === 429) {
        // Parse Retry-After (seconds or HTTP-date). Retry once only if wait is short.
        let wait = 0;
        const ra = response.headers.get("retry-after");
        if (ra) {
          const asNum = Number(ra);
          if (!Number.isNaN(asNum)) {
            wait = Math.max(0, Math.ceil(asNum));
          } else {
            const date = Date.parse(ra);
            if (!Number.isNaN(date)) {
              wait = Math.max(0, Math.ceil((date - Date.now()) / 1000));
            }
          }
        }
        if (wait > 0 && wait <= 10) {
          // single short retry, no loop
          await new Promise((r) => setTimeout(r, wait * 1000));
          // re-invoke by throwing a sentinel that the outer caller retries? Instead, recurse once.
          // We'll just retry the fetch once here.
          const retryResp = await fetch(endpoint, {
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
          if (retryResp.ok) {
            const data2: unknown = await retryResp.json();
            // store for outer handling by returning a marker? Simpler: parse here and return content
            if (
              data2 &&
              typeof data2 === "object" &&
              "choices" in data2 &&
              Array.isArray((data2 as { choices: unknown }).choices) &&
              (data2 as { choices: unknown[] }).choices.length > 0
            ) {
              const c = (data2 as { choices: Array<{ message?: { content?: string } }> }).choices[0]?.message?.content;
              if (typeof c === "string") {
                clearTimeout(timeoutId);
                return c;
              }
            }
          }
          // if retry failed, fall through to throw
        }
        throw new RateLimitError(wait > 0 ? wait : 10);
      }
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
      throw new TimeoutError("LLM request timed out after 25 seconds");
    }
    throw error;
  } finally {
    clearTimeout(timeoutId);
  }
}

/**
 * Removes optional markdown code fences the model may add around its JSON,
 * so JSON.parse can succeed with providers that ignore response_format.
 */
function stripJsonFences(rawContent: string): string {
  const trimmed = rawContent.trim();
  const fenced = trimmed.match(/^```(?:\w+)?\s*([\s\S]*?)\s*```$/);
  if (fenced) {
    return fenced[1];
  }
  return trimmed;
}

/**
 * Runs the full audit pipeline: LLM call -> guardrails -> quote verification.
 * Retries exactly once on invalid JSON or Zod failure. Network errors, HTTP
 * errors, timeouts and missing API keys are not retried.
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
        parsedJson = JSON.parse(stripJsonFences(rawContent));
      } catch (parseError) {
        const message = parseError instanceof Error ? parseError.message : "JSON parse error";
        throw new Error(`Invalid JSON from LLM: ${message}`);
      }

      const guarded = applyBriefGuardrails(rawMessage, parsedJson);
      const verified = verifyAllQuotes(rawMessage, guarded);
      return verified;
    } catch (error) {
      const normalized =
        error instanceof Error ? error : new Error("Unknown error");

      // Retry once only for invalid JSON or schema (Zod) validation failures
      const retryable =
        normalized instanceof z.ZodError ||
        normalized.message.startsWith("Invalid JSON from LLM");

      if (!retryable) {
        // Log only sanitized diagnostics: HTTP status, error type, Zod paths/codes
        const detail = normalized.message;
        console.error("LLM pipeline error:", {
          errorType: normalized.name,
          detail: detail.slice(0, 200),
        });
        throw normalized;
      }

      lastError = normalized;
      if (attempt === 2) {
        break;
      }
    }
  }

  // Sanitize and log only sanitized details (HTTP status, error type, Zod paths/codes)
  console.error("LLM pipeline failed:", {
    errorType: lastError?.name ?? "Unknown",
    detail: lastError?.message.slice(0, 200) ?? "Unknown error",
  });
  throw new Error("Audit failed to generate a valid response. Please try again.");
}