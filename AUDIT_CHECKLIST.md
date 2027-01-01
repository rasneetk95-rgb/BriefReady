# BriefReady Backend & AI Pipeline Audit Checklist

**Audited by:** Read-only code audit (no existing files modified, formatted, refactored, or deleted)  
**Project:** BriefReady (Next.js 15 App Router, TypeScript, Tailwind v3, Zod) — Team FourmulaX  
**Scope:** Person 3 (Backend & AI Pipeline Lead) additions on top of Person 1's foundation  
**Repo state:** Branch `main` (at `6a99e10d33e1b98bcbb88c99e12c82df01bbef53`), with Person 3's changes **staged but not yet committed**

---

## 1. Foundation vs. Backend Work Summary

### Person 1's Foundation (Committed on `main`)
Base commit `5e0b4b3650559806800407a07efb9318ed47ca06` (`"BriefReady build passing"`), followed by README merge `6a99e10d33e1b98bcbb88c99e12c82df01bbef53`:

- **Project & toolchain:** `package.json`, `package-lock.json`, `tsconfig.json` (`strict: true`), `next.config.ts`, `tailwind.config.ts`, `postcss.config.mjs`, `.eslintrc.json` (`next/core-web-vitals`, `next/typescript`), `.gitignore`, `globals.d.ts`, `README.md`.
  - Dependencies: `next` (`^15.1.3`, resolved to `15.5.31`), `react` (`^19.0.0`), `react-dom` (`^19.0.0`), `zod` (`^3.24.1`).
  - Dev dependencies: `typescript` (`^5.7.2`), `tailwindcss` (`^3.4.17`), `postcss` (`^8.4.49`), `eslint` (`^9.17.0`), `eslint-config-next` (`15.1.3`), React/Node `@types/*`.
- **Shared data contract:** `src/lib/schema.ts` — Zod schemas and inferred TypeScript types for requests and audit responses.
- **Mock audit data:** `src/lib/mockAudit.ts` — `getMockAuditResponse(rawMessage)` returning a hardcoded Hinglish example audit.
- **Readiness scoring:** `src/lib/readiness.ts` — `calculateReadiness(audit)` computing a clamped `5`–`100` score and risk status/color (`red` / `amber` / `green`).
- **Frontend state hook:** `src/hooks/useBriefWorkspace.ts` — stateless client hook calling `POST /api/audit`, validating responses with `BriefAuditResponseSchema.safeParse`, and providing live editing helpers.
- **Minimal UI shell:** `src/app/layout.tsx`, `src/app/globals.css`, `src/app/page.tsx` — basic textarea, submit button, and `<pre>` JSON output.
- **Initial API route:** `src/app/api/audit/route.ts` — validated request JSON with `AuditRequestSchema`, served schema-validated mock when `USE_MOCK_API !== "false"`, and returned HTTP `501` with a TODO for Person 3 otherwise.
- **Initial env template:** `.env.example` with `USE_MOCK_API=true` and `LLM_API_KEY=your_api_key_here`.

### Person 3's Backend Work Added Since (Staged, Uncommitted)
- **Added `src/lib/auditPrompt.ts` (110 lines):** `buildAuditMessages(rawMessage)` building system and user prompts for an OpenAI-compatible chat completions request.
- **Added `src/lib/quoteVerifier.ts` (64 lines):** `normalizeForMatch`, `isQuoteInOriginal`, and `verifyAllQuotes` for deterministic quote checking.
- **Added `src/lib/briefGuardrails.ts` (91 lines):** `applyBriefGuardrails(rawMessage, rawPayload)` overwriting `originalMessage`, normalizing `draftBrief` fields, adding keyword-based iceberg fallback warnings, and parsing via `BriefAuditResponseSchema.parse`.
- **Added `src/lib/llmClient.ts` (130 lines):** `callLlm` (internal) and `runAuditPipeline(rawMessage)` using `fetch` with OpenAI-compatible `/chat/completions`, JSON mode, `temperature: 0.1`, 25s `AbortController` timeout, and one retry.
- **Modified `src/app/api/audit/route.ts` (+13 / -5 lines):** imported `runAuditPipeline` and replaced the `501` stub with live pipeline execution plus `504` (timeout) and `502` (other pipeline failure) responses.
- **Modified `.env.example` (+2 lines):** added `LLM_API_BASE_URL=https://api.openai.com/v1` and `LLM_MODEL=gpt-4o-mini`.

---

## 2. Audit Checklist

### `src/lib/auditPrompt.ts`

| Check | Status | Evidence (File & Line) | Notes |
| --- | --- | --- | --- |
| `buildAuditMessages` | **DONE** | `src/lib/auditPrompt.ts:16-109` | Exported function taking `rawMessage: string` and returning `{ systemPrompt: string; userPrompt: string }`. |
| JSON-only output | **DONE** | `src/lib/auditPrompt.ts:22-60` | Instructs JSON-only output with no fences/prose and lists all response fields. **Bug noted:** line 54 specifies `"source_quote": string \| null`, which conflicts with `src/lib/schema.ts:110` (`z.string().optional()` — rejects `null`). Line 28 also includes a `// ...` comment inside the JSON example. |
| No invented details (`"To be confirmed"`) | **DONE** | `src/lib/auditPrompt.ts:64-67`, `100-101` | Rule 1 explicitly forbids inventing page count, budget, deadline, content owner, or features and requires `"To be confirmed"` for unstated `draftBrief` fields. Rule 7 enforces `"Confirmed"` or `"To be confirmed"` status values. |
| Verbatim quotes | **DONE** | `src/lib/auditPrompt.ts:69-73`, `82-84` | Rule 2 requires exact unmodified substrings for `confirmed` and `unclear` (preserving Hinglish, typos, casing). Rule 4 requires verbatim `quoteA` and `quoteB` in `conflicts`. Does not explicitly state verbatim rule for `deliverablesChecklist[].source_quote`. |
| Hinglish detection | **DONE** | `src/lib/auditPrompt.ts:27-28`, `75-78` | Sets `detectedLanguage` to `"English" \| "Hinglish" \| "Mixed"` and requires English `translatedSummary` when `"Hinglish"` or `"Mixed"`. |
| Conflicts | **DONE** | `src/lib/auditPrompt.ts:38-40`, `80-84` | Covers timeline vs. scope and budget vs. feature clashes with `quoteA`, `quoteB`, and `explanation`. |
| Iceberg warnings | **DONE** | `src/lib/auditPrompt.ts:41-43`, `86-90` | Flags 2-word complexity traps (`"add login"`, `"payments"`, `"bookings"`, `"admin panel"`), lists `hiddenComplexity`, and forbids moving them into `confirmed`. |
| Question counts and fields | **DONE** | `src/lib/auditPrompt.ts:56-58`, `92-97` | Includes all schema fields. Specifies `5-7` `primary` (`selected: true` for High only), `3` `quick_suggestion` (`selected: false`), `2-3` `secondary_questionnaire` (`selected: false`), `2-4` `fillInTheBlankOptions`, and 1-line `riskIfSkipped`. |

### `src/lib/quoteVerifier.ts`

| Check | Status | Evidence (File & Line) | Notes |
| --- | --- | --- | --- |
| `normalizeForMatch` | **DONE** | `src/lib/quoteVerifier.ts:7-13` | Lowercases, strips leading/trailing straight quotes (`"`, `'`, `` ` ``), collapses whitespace/newlines to single spaces, and trims. Minor edge cases: runs `.trim()` *after* quote stripping, and does not handle smart/curly quotes (`“”‘’`). |
| `isQuoteInOriginal` | **DONE** | `src/lib/quoteVerifier.ts:19-29` | Returns `false` if raw `quote.length < 2` or `normalizedQuote.length < 2`; otherwise checks `normalizeForMatch(rawMessage).includes(normalizedQuote)`. |
| `verifyAllQuotes` — `confirmed` | **DONE** | `src/lib/quoteVerifier.ts:43-46` | Deterministically overwrites `quote_verified` using `isQuoteInOriginal(rawMessage, item.source_quote)`. |
| `verifyAllQuotes` — `unclear` | **DONE** | `src/lib/quoteVerifier.ts:48-51` | Deterministically overwrites `quote_verified` using `isQuoteInOriginal(rawMessage, item.source_quote)`. |
| `verifyAllQuotes` — `deliverablesChecklist` | **NOT DONE** | `src/lib/quoteVerifier.ts:36-37`, `53-56` | **No-op.** Line 56 simply assigns `const verifiedChecklist = audit.deliverablesChecklist;` with zero verification or stripping. Also, JSDoc at lines 36–37 falsely claims unverified quotes are set to `null` (and `null` would fail Zod anyway because `schema.ts:110` is `.optional()`). |

### `src/lib/briefGuardrails.ts`

| Check | Status | Evidence (File & Line) | Notes |
| --- | --- | --- | --- |
| Overwrite `originalMessage` | **DONE** | `src/lib/briefGuardrails.ts:39-40` | Unconditionally sets `payload.originalMessage = rawMessage`. (Mutates `rawPayload` in place rather than cloning.) |
| Normalise empty/unknown values | **PARTIAL** | `src/lib/briefGuardrails.ts:7-16`, `43-65` | Converts `null`, `undefined`, `""`, `"N/A"`, `"Not specified"`, and `"Unknown"` in `draftBrief` to `"To be confirmed"`. **Gaps:** comparison is **case-sensitive** (misses `"n/a"`, `"not specified"`, `"unknown"`, `"TBD"`, `"tbd"`, `"none"`, `"-"`, etc.); throws `TypeError` on non-string values due to `as string \| null \| undefined` cast at line 58 followed by `value.trim()` at line 11. |
| Iceberg safety net | **PARTIAL** | `src/lib/briefGuardrails.ts:18-26`, `67-87` | Checks `["login", "payment", "booking", "admin", "responsive"]` case-insensitively in `rawMessage`. **Bugs:** duplicate check at line 78 uses exact `Set.has(keyword)` instead of substring match, so LLM triggers like `"add login"`, `"payment gateway"`, `"bookings"`, or `"admin panel"` cause **duplicate** warnings to be appended. Also does not guard against non-object elements or non-string `triggerPhrase` values (`lines 73-75`). |
| Zod parse | **DONE** | `src/lib/briefGuardrails.ts:90` | Returns `BriefAuditResponseSchema.parse(payload)`. |

### `src/lib/llmClient.ts`

| Check | Status | Evidence (File & Line) | Notes |
| --- | --- | --- | --- |
| `fetch` with JSON mode | **DONE** | `src/lib/llmClient.ts:35-48` | `POST ${baseUrl}/chat/completions` with `response_format: { type: "json_object" }`. (Trailing slash on `baseUrl` is not stripped.) |
| `temperature: 0.1` | **DONE** | `src/lib/llmClient.ts:44` | Explicitly sets `temperature: 0.1` in request body. |
| 25s timeout | **DONE** | `src/lib/llmClient.ts:7`, `31-32`, `71-78` | `TIMEOUT_MS = 25000` with `AbortController`, cleared in `finally`, throws `"LLM request timed out after 25 seconds"` on `AbortError`. |
| One retry with error feedback | **PARTIAL** | `src/lib/llmClient.ts:84`, `91-125` | Loops `attempt = 1..2` and appends `extraGuidance` with `lastError.message` on attempt 2. **Bug:** JSDoc says *"Retries once on JSON/Zod validation failure"*, but code retries on **every** error (timeouts, HTTP 401/403/429/5xx, missing API key), sending misleading schema-correction feedback and doubling worst-case latency to ~50s. |
| Env variables | **PARTIAL** | `src/lib/llmClient.ts:6`, `18-20`, `.env.example:4-7` | Reads `LLM_API_KEY`, `LLM_API_BASE_URL` (default `https://api.openai.com/v1`), and `LLM_MODEL` (default `gpt-4o-mini`); all documented in `.env.example`. **Bugs:** `LLM_API_KEY` is never checked for missing/empty value before calling `fetch` (sends `Bearer undefined`); `??` does not fall back when `LLM_API_BASE_URL` or `LLM_MODEL` is `""`. |
| No API key leaks | **DONE** | `src/lib/llmClient.ts:18`, `39`, `50-52`, `119-123` | `apiKey` is only used in the server-side `Authorization` header. Upstream error bodies are not read/returned/logged. Errors thrown to callers are static sanitized messages. |

### `src/app/api/audit/route.ts`

| Check | Status | Evidence (File & Line) | Notes |
| --- | --- | --- | --- |
| Mock toggle | **DONE** | `src/app/api/audit/route.ts:38-47` | `const useMock = process.env.USE_MOCK_API !== "false";` defaults to mock unless exact `"false"`. Validates mock output via `BriefAuditResponseSchema.parse`. |
| Live pipeline | **DONE** | `src/app/api/audit/route.ts:49-53` | Calls `runAuditPipeline(parsed.data.message)` and returns HTTP `200` JSON. |
| `400` / `502` / `504` handling | **DONE** | `src/app/api/audit/route.ts:13-33`, `53-65`, `68-74` | `400` on invalid JSON body or `AuditRequestSchema` failure (includes `details: parsed.error.flatten()`); `504` if error message includes `"timed out"`; `502` on other pipeline failures; `500` in outer catch. |

### Constraints

| Check | Status | Evidence | Notes |
| --- | --- | --- | --- |
| No `any` | **DONE** | Recursive scan of `src/` + `tsc --noEmit` + `npm run lint` | Zero occurrences of `: any`, `as any`, or `<any>` across all 12 files in `src/`. |
| No database | **DONE** | `package.json:11-16`, recursive scan of `src/` | Only runtime deps are `next`, `react`, `react-dom`, `zod`. Zero DB/ORM/browser-storage usage. |
| No logging of request bodies | **DONE** | Recursive scan of `src/` + `src/app/api/audit/route.ts:69` | Only `console.*` call in `src/` is `console.error("Audit API Error:", error)` in the outer catch block; never logs `body` or `message`. |
| `schema.ts` and UI files unchanged | **DONE** | `git diff --cached --name-status`, `git diff --name-status`, `git status --untracked-files=all --short` | Zero changes to `src/lib/schema.ts`, `src/lib/mockAudit.ts`, `src/lib/readiness.ts`, `src/hooks/useBriefWorkspace.ts`, `src/app/page.tsx`, `src/app/layout.tsx`, or `src/app/globals.css`. |

---

## 3. Command Results

| Command | Exit Code | Result |
| --- | --- | --- |
| `npx tsc --noEmit` | `0` | Passed with no errors. *(Note: an initial concurrent run launched alongside `npm run build` failed with `TS6053` missing `.next/types/*` files because `next build` was regenerating `.next/types/`. Re-running after `npm run build` completed passed cleanly with exit code `0`.)* |
| `npm run lint` | `0` | `✔ No ESLint warnings or errors`. *(Emitted Next.js deprecation notice that `next lint` will be removed in Next.js 16.)* |
| `npm run build` | `0` | Built cleanly on Next.js `15.5.31`. Routes: `/` (Static, `14.8 kB` / `118 kB` First Load JS), `/_not-found` (Static, `995 B` / `104 kB`), `/api/audit` (Dynamic, `123 B` / `103 kB`). |

---

## 4. Bugs, Risks & Untested Areas

### High Severity
1. **Prompt/schema contradiction on `deliverablesChecklist[].source_quote` (`src/lib/auditPrompt.ts:54` vs `src/lib/schema.ts:110`):** Prompt explicitly instructs the LLM to output `string | null`, but `BriefAuditResponseSchema` defines `z.string().optional()` (rejects `null`). Every checklist item without a quote where the model emits `null` will fail Zod validation and trigger a retry / `502`.
2. **`verifyAllQuotes` skips `deliverablesChecklist` (`src/lib/quoteVerifier.ts:36-37`, `53-56`):** Despite the JSDoc promising verification and removal of unverified checklist quotes, line 56 is a no-op. Unverified/hallucinated `deliverablesChecklist[].source_quote` strings pass through unchanged.
3. **Unconditional retry on all errors in `runAuditPipeline` (`src/lib/llmClient.ts:91-125`):** Retries timeouts, HTTP 401/403/429/5xx, and missing-key errors instead of only JSON/Zod failures. Doubles timeout worst-case latency to ~50s (risking serverless/proxy timeouts before `504` is returned) and appends misleading schema-validation instructions on network/timeout retries.
4. **Missing `LLM_API_KEY` validation (`src/lib/llmClient.ts:18`, `39`):** Unset or blank `LLM_API_KEY` sends `Authorization: Bearer undefined` to the upstream endpoint twice and surfaces a generic `502`.

### Medium Severity
5. **Iceberg safety-net duplicate warnings (`src/lib/briefGuardrails.ts:73-86`):** Exact-match check `!existingTriggers.has(keyword)` misses LLM-generated phrases containing the keyword (e.g., `"add login"`, `"payments"`, `"bookings"`, `"admin panel"`). This creates duplicate warnings and artificially lowers `calculateReadiness` score by `-6` per duplicate (`src/lib/readiness.ts:43`).
6. **Non-string crash risk in `briefGuardrails.ts` (`src/lib/briefGuardrails.ts:11`, `58`, `73-75`):** If the LLM returns a non-string value in `draftBrief` or `icebergWarnings[].triggerPhrase` (or a non-object item in `icebergWarnings`), `.trim()` / `.toLowerCase()` throws a `TypeError` instead of yielding a structured Zod validation error.
7. **Incomplete `draftBrief` normalization (`src/lib/briefGuardrails.ts:7-16`):** Case-sensitive exact comparison misses `"n/a"`, `"not specified"`, `"unknown"`, `"TBD"`, `"tbd"`, `"none"`, `"-"`, etc.
8. **Silent swallowing of real pipeline errors (`src/lib/llmClient.ts:119-123`):** All underlying failure causes (HTTP status, JSON syntax error, Zod error paths, missing key) are discarded without any sanitized server-side diagnostic log, making live `502` debugging difficult.
9. **Env fallback bug for empty strings (`src/lib/llmClient.ts:19-20`):** Using `??` preserves `""` if `LLM_API_BASE_URL=""` or `LLM_MODEL=""`. Also, trailing slashes on `LLM_API_BASE_URL` produce `//chat/completions`.
10. **Unverified conflict quotes (`src/lib/quoteVerifier.ts:39-63`):** `conflicts[].quoteA` and `conflicts[].quoteB` are not checked with `isQuoteInOriginal`.

### Low Severity / Code Quality
11. **JS-style comment inside JSON schema example (`src/lib/auditPrompt.ts:28`):** `// required when detectedLanguage is "Hinglish" or "Mixed"` may confuse stricter/smaller JSON-only models.
12. **Quote normalization order & smart quotes (`src/lib/quoteVerifier.ts:8-12`):** `.trim()` runs after stripping surrounding quotes, so `" quote "` keeps its outer quotes; curly quotes (`“”‘’`) are not normalized.
13. **Substring false positives in `ICEBERG_KEYWORDS` (`src/lib/briefGuardrails.ts:18`, `78`):** `lowerMessage.includes(keyword)` can trigger on substrings such as `"administrator"`/`"administer"` (`admin`), `"unresponsive"` (`responsive`), or `"prepayment"` (`payment`). Also `"responsive"` is in `ICEBERG_KEYWORDS` but not listed in `auditPrompt.ts:87`.
14. **In-place mutation of `rawPayload` (`src/lib/briefGuardrails.ts:40`, `65`, `79`, `87`):** Mutates caller-provided payload object and `icebergWarnings` array directly.
15. **Variable shadowing & string-based timeout check (`src/app/api/audit/route.ts:35`, `54`, `56`):** Inner `const message` shadows `const { message } = parsed.data`. Timeout detection relies on `message.includes("timed out")` instead of a typed error class.
16. **Pre-existing mock quote mismatch (`src/lib/mockAudit.ts:18`, `34`, `42`):** Returns hardcoded `quote_verified: true` quotes regardless of the actual `rawMessage` passed in.
17. **No markdown-fence stripping before `JSON.parse` (`src/lib/llmClient.ts:103`):** Relies solely on JSON mode; non-OpenAI-compatible providers ignoring `response_format` will fail `JSON.parse`.
18. **Inconsistent line endings:** Person 1's files use CRLF (`\r\n`), while Person 3's new files (`auditPrompt.ts`, `briefGuardrails.ts`, `llmClient.ts`, `quoteVerifier.ts`) use LF (`\n`).
19. **No tests / no CI script:** No unit or integration test suite exists in `package.json` or `src/`.
20. **Uncommitted changes:** Person 3's 6 modified/added files are staged but not yet committed.

### Untested Areas
- Live `POST /api/audit` execution with `USE_MOCK_API=false` against OpenAI or any OpenAI-compatible provider (no live key/network test performed).
- `POST /api/audit` mock-mode HTTP test (not exercised at runtime; verified statically and via `next build`).
- Behavior when LLM returns `source_quote: null` on `deliverablesChecklist`, non-string `draftBrief` fields, or markdown-fenced JSON.
- Behavior of `runAuditPipeline` retry loop under malformed JSON, Zod failure, HTTP 401/429/500, and `AbortError` timeout.
- Quote verification edge cases: Hinglish typos, multiline/collapsed whitespace, curly quotes, leading/trailing whitespace around quotes, and quotes shorter than 2 chars.
- Iceberg safety net with overlapping LLM trigger phrases (e.g., `"add login"` vs `"login"`).
- Non-English / Hinglish / Mixed inputs across `auditPrompt.ts` and `readiness.ts`.
- Request boundary tests (`message` length 4, 5, 8000, 8001, whitespace-only, non-JSON body).

---

## 5. Exports, Types & API Contract (For Safe Merge with Person 2)

### Shared Schema & Types (`src/lib/schema.ts`)
- `export const AuditRequestSchema` (`line 9`) — `{ message: string (trimmed, min 5, max 8000) }`
- `export type AuditRequest` (`line 18`)
- `export const DeliverableStatusSchema` (`line 22`) — `"Confirmed" | "To be confirmed"`
- `export const QuestionPrioritySchema` (`line 24`) — `"High" | "Medium" | "Low"`
- `export const QuestionGroupSchema` (`line 26`) — `"primary" | "quick_suggestion" | "secondary_questionnaire"`
- `export const DraftBriefSchema` (`line 32`) — 7 string fields, each defaulting to `"To be confirmed"`:
  - `projectGoal`, `pagesOrScreens`, `coreFeatures`, `contentOwnership`, `deadline`, `budget`, `definitionOfDone`
- `export type DraftBrief` (`line 42`)
- `export const BriefAuditResponseSchema` (`line 45`)
- `export type BriefAuditResponse` (`line 128`)

### Foundation Exports (Do Not Break for Person 2)
- `src/lib/mockAudit.ts:7` — `export function getMockAuditResponse(rawMessage: string): BriefAuditResponse`
- `src/lib/readiness.ts:7` — `export function calculateReadiness(audit: BriefAuditResponse | null)`  
  Returns `{ score: number; status: "High Rework Risk" | "Needs Clarification" | "Safe to Kick Off"; color: "red" | "amber" | "green"; resolvedCount: number; totalBriefFields: number }`
- `src/hooks/useBriefWorkspace.ts:15` — `export function useBriefWorkspace()`  
  Returns `{ rawInput, setRawInput, auditData, isLoading, error, readiness, runAudit, updateDraftBriefField, updateChecklistItem, toggleChecklistStatus, toggleQuestionSelection, resetWorkspace }`
- `src/app/layout.tsx:4,9` — `export const metadata: Metadata`, `export default function RootLayout`
- `src/app/page.tsx:5` — `export default function Home`

### Person 3 Backend Pipeline Exports
- `src/lib/auditPrompt.ts:16` — `export function buildAuditMessages(rawMessage: string): { systemPrompt: string; userPrompt: string }`
- `src/lib/quoteVerifier.ts:7` — `export function normalizeForMatch(text: string): string`
- `src/lib/quoteVerifier.ts:19` — `export function isQuoteInOriginal(rawMessage: string, quote: string): boolean`
- `src/lib/quoteVerifier.ts:39` — `export function verifyAllQuotes(rawMessage: string, audit: BriefAuditResponse): BriefAuditResponse`
- `src/lib/briefGuardrails.ts:32` — `export function applyBriefGuardrails(rawMessage: string, rawPayload: unknown): BriefAuditResponse`
- `src/lib/llmClient.ts:86` — `export async function runAuditPipeline(rawMessage: string): Promise<BriefAuditResponse>`
- `src/app/api/audit/route.ts:10` — `export async function POST(req: NextRequest)`

### `POST /api/audit` Request / Response Contract

**Request body (`AuditRequest`):**
```json
{
  "message": "string (trimmed, 5..8000 chars)"
}
```

**Success response (`200 OK`, `BriefAuditResponse`):**
```json
{
  "originalMessage": "string",
  "detectedLanguage": "English | Hinglish | Mixed",
  "translatedSummary": "string (optional)",
  "confirmed": [
    {
      "id": "string",
      "category": "string",
      "statement": "string",
      "source_quote": "string",
      "quote_verified": true
    }
  ],
  "unclear": [
    {
      "id": "string",
      "phrase": "string",
      "reason": "string",
      "source_quote": "string",
      "quote_verified": true
    }
  ],
  "missing": [
    {
      "id": "string",
      "field": "string",
      "whyItMatters": "string"
    }
  ],
  "conflicts": [
    {
      "id": "string",
      "title": "string",
      "quoteA": "string",
      "quoteB": "string",
      "explanation": "string"
    }
  ],
  "icebergWarnings": [
    {
      "id": "string",
      "triggerPhrase": "string",
      "hiddenComplexity": ["string"]
    }
  ],
  "draftBrief": {
    "projectGoal": "string",
    "pagesOrScreens": "string",
    "coreFeatures": "string",
    "contentOwnership": "string",
    "deadline": "string",
    "budget": "string",
    "definitionOfDone": "string"
  },
  "deliverablesChecklist": [
    {
      "id": "string",
      "item": "string",
      "status": "Confirmed | To be confirmed",
      "source_quote": "string (optional — must be omitted, NOT null)"
    }
  ],
  "questions": [
    {
      "id": "string",
      "priority": "High | Medium | Low",
      "questionText": "string",
      "fillInTheBlankOptions": ["string"],
      "riskIfSkipped": "string",
      "selected": true,
      "group": "primary | quick_suggestion | secondary_questionnaire"
    }
  ]
}
```

**Error responses:**
| Status | Trigger | JSON Body |
| --- | --- | --- |
| `400` | Invalid JSON body | `{ "error": "Invalid JSON body." }` |
| `400` | `AuditRequestSchema` validation failure | `{ "error": "Invalid request data", "details": { "formErrors": [...], "fieldErrors": { ... } } }` |
| `502` | Any non-timeout error from `runAuditPipeline` | `{ "error": "Audit failed to generate a valid response. Please try again." }` |
| `504` | Pipeline error message includes `"timed out"` | `{ "error": "Audit request timed out. Please try again." }` |
| `500` | Unexpected outer catch error | `{ "error": "Internal Server Error" }` |

**Merge note for Person 2:** None of Person 1's `src/lib/schema.ts`, `src/lib/mockAudit.ts`, `src/lib/readiness.ts`, `src/hooks/useBriefWorkspace.ts`, or `src/app/{page,layout,globals.css}` files were touched by Person 3, so Person 2's UI/component merges should not conflict with Person 3's backend files (unless Person 2 also edits `.env.example` or `src/app/api/audit/route.ts`). Keep `useBriefWorkspace`'s `POST /api/audit` contract and `BriefAuditResponseSchema` untouched.
