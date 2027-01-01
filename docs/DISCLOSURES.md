# Submission Integrity & Disclosures

**Project:** BriefReady  
**Team:** Team FourmulaX (Rasneet Kaur — Team Leader, Vaibhav Gupta, Diya, Ridhika Singla)

This document discloses all open-source dependencies, hosting services, external LLM API usage, and AI coding assistant tools used while building BriefReady.

---

## 1. Open-Source Libraries & Dependencies

All core dependencies are declared in `package.json`:

| Package | Version Range | Purpose |
|---|---|---|
| `Next.js` | `^15.1.3` | App Router framework, server API route (`POST /api/audit`), SSR/build pipeline |
| `React` / `React DOM` | `^19.0.0` | Interactive UI rendering, Two-State workspace, and split-pane state |
| `Tailwind CSS` | `^3.4.17` | Utility-first styling, responsive `375px`+ layout, and accessible focus rings |
| `Zod` | `^3.24.1` | Runtime request/response contract validation (`src/lib/schema.ts`) |
| `@supabase/supabase-js` / `@supabase/ssr` | installed via `package.json` | Optional Google OAuth sign-in and private RLS-protected audit history |
| `lucide-react` | `^1.98.0` | Open-source UI icon library used across headers, alerts, dial hub, and controls |
| `TypeScript` | `^5.7.2` | Strict static typing (`strict: true`, zero `any` types) |
| `ESLint` / `eslint-config-next` | `^9.17.0` / `15.1.3` | Code linting and Next.js best-practice verification |
| `PostCSS` | `^8.4.49` | CSS processing for Tailwind |

---

## 2. Hosting & Infrastructure

- **Hosting Platform:** **Vercel** (hosts the Next.js App Router frontend and serverless API routes).
- **Database / Auth (Optional):** **Supabase** (Google OAuth + Postgres with Row Level Security). When `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` are unset, BriefReady runs purely in Guest Mode with nothing saved. When configured and signed in, saved audits are always masked for PII (`src/lib/maskForStorage.ts`) both in the browser before upload and again on the server before writing to Postgres. Note that PII masking is pattern-based and may miss bare names without a label.

---

## 3. External LLM API Usage

When running in live mode (`USE_MOCK_API=false`), BriefReady sends the single brief message (already scrubbed locally when **`Hide Personal Details (PII)`** is enabled) to an external LLM API configured via server-side environment variables:

- **Environment Variables:** `LLM_API_KEY`, `LLM_API_BASE_URL`, `LLM_MODEL`
- **Provider / Endpoint:** `[PLACEHOLDER: Insert finalized provider name & API base URL — e.g., OpenAI / Groq / Gemini OpenAI-compatible endpoint — confirm with Diya]`
- **Exact Model Name:** `[PLACEHOLDER: Insert exact LLM model identifier finalized by Diya — e.g., gpt-4o-mini / llama-3.3-70b-versatile / gemini-2.5-flash]`
- **Data Minimization:** Only the single message (with client-side PII redaction applied when toggled ON) is sent for structured audit extraction. API keys stay strictly server-side.
- **Deterministic Post-Processing:** LLM output is validated via Zod (`BriefAuditResponseSchema`), checked deterministically by `src/lib/quoteVerifier.ts`, guardrail-locked by `src/lib/briefGuardrails.ts`, scored purely in code by `src/lib/readiness.ts`, and stripped of internal **`Risk if skipped`** notes by `src/lib/copyFormatter.ts` before **`Copy Client Reply (WhatsApp / Email)`** runs.
- **Mock Mode Fallback:** Setting `USE_MOCK_API=true` runs deterministic local mock data (`src/lib/mockAudit.ts`) with zero external LLM API calls.

---

## 4. AI Coding Assistant Disclosure

Team FourmulaX used AI-assisted coding and documentation tools during hackathon development for scaffolding, refactoring, UI iteration, test-case drafting, and documentation alignment.

- **Tools Used:** `[PLACEHOLDER: Confirm exact AI coding assistants used by each teammate before final submission — e.g., GitHub Copilot, ChatGPT, Claude, Antigravity / Gemini]`
- **Human Ownership & Verification:** All generated code, schemas, guardrails, presets, and documentation were reviewed, edited, integrated, and tested by Team FourmulaX members. All preset messages and PII examples (`Rohan Sharma`, `rohan.sharma@example.com`, `+91 98765 00112`, `@rohan_studio`) are 100% fictional test data.

---

## 5. Pre-Submission Checklist

- [ ] Replace `[PLACEHOLDER]` LLM provider and exact model name with Diya's finalized `.env.local` / Vercel configuration.
- [ ] Confirm exact AI coding assistant list with all four teammates.
- [ ] Verify no `.env.local` files or secret keys are committed to Git.
- [ ] Confirm all sample briefs and screenshots use only fictional data.
