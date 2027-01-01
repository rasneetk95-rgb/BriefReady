# BriefReady

**Turn vague client messages into quote-verified project briefs — before you quote a single rupee or dollar.**

Built by **Team FourmulaX** for hackathon judging using Next.js (App Router), React, TypeScript, Tailwind CSS, and Zod. BriefReady is **privacy-first with optional Google Sign-In**: guests use the app completely statelessly with nothing saved, while signed-in users get private saved audit history backed by Supabase Postgres (with Row Level Security) where personal details are always masked before storage.

---

## Problem & Target Users

Freelancers, indie developers, designers, and small agencies rarely receive clean PRDs. Real projects start in messy WhatsApp chats, emails, and Hinglish messages like:

> *"Bhai ek simple clean site by Friday chahiye — just add login, payments & bookings. Budget tight hai around ₹15,000 max."*

Standard AI summarizers make this worse by **silently inventing missing scope** (guessing page counts, budgets, timelines, or tech choices) so the output looks neat while hiding expensive rework risks.

**Target Users:**
- **Freelancers & Indie Builders** quoting from WhatsApp, Instagram DMs, and email inquiries.
- **Small Studios & Student Agencies** handling fast-moving English and Hinglish client conversations.
- **Client-Facing Developers / Designers** who need fast, polite clarification messages without sounding defensive.

---

## Core Solution & 6 Differentiators

BriefReady audits raw client messages inside a **Two-State Experience** without guessing missing details:

1. **Zero Silent Assumptions (`"To be confirmed"` Locking):** Unmentioned brief fields stay styled with an amber left border and **`Locked — Awaiting Client`** status instead of fabricated guesses.
2. **Deterministic Quote Verification:** A dedicated code verifier checks claimed `source_quote` strings against the exact original client message — reflected truthfully via **`X/Y quotes code-verified`** badges (not LLM self-reporting).
3. **`Red Conflict Alert` `VS` Cards & `Iceberg Traps`:** Catches direct contradictions (**`CLIENT STATEMENT A`** vs. **`CLASHES WITH STATEMENT B`**) and unpacks casual trigger phrases into **Above vs. Below the Surface** hidden engineering tasks.
4. **Live `Kickoff Readiness Diagnostic` (Transparent Formula):** Radial SVG arc gauge (`5%–100%`), **`X/7 brief fields confirmed`** bar, and live deduction breakdown pills (`-15` conflicts, `-12` locked fields, `-8` vague phrases, `-6` iceberg traps) that update immediately on inline edit.
5. **Hinglish-Native Understanding:** Detects English, Hinglish, or Mixed messages, displays an editable & copyable **`Translated Brief Summary`** card (e.g., `Hinglish → English` pill, **`Edit`**, **`Copy Summary`**), and preserves the original text for quote verification.
6. **Pre-Upload PII Shield & Zero-Leak Client Replies:** **`Hide Personal Details (PII)`** scrubs names, emails, phone numbers, and `@handles` inside the browser before `POST /api/audit` leaves the tab. **`Copy Client Reply (WhatsApp / Email)`** strips internal **`Risk if skipped`** notes deterministically and shows **`Zero internal notes leaked`**.

---

## Two-State UI Experience

### 1. Pre-Audit Homepage
- Top header featuring dynamic status copy (**`Guest — nothing saved`** or **`Saved to your history (personal details masked)`**), **`Reset Workspace`**, and optional Google Sign-In / History controls when Supabase is configured.
- Hero headline + centered composer card with:
  - **`LOAD A SAMPLE BRIEF:`** pills (`Vague Brief`, `Hinglish Trap`, `PII Email`, `Clear Control`)
  - **`Hide Personal Details (PII)`** toggle with live amber/green detected-count badge
  - **`Clear`** and **`Audit Project Brief`** CTA (plus optional browser microphone dictation)
- **4-card interactive Feature Bento** highlighting Live Readiness Score, Conflict & Iceberg Traps, Code-Verified 3-Bucket Audit, and Zero-Leak Client Reply.

### 2. Post-Audit Resizable Split-Screen Workspace
- **Left Pane — 3-Layer Source Inspector Rail:**
  - Highlight filter pills (**`Unclear`**, **`Confirmed`**, **`Conflicts`**) + inline highlighted source message + **`Edit / New`** button (opens composer with **`← Back to Audit Results`** + char count).
  - **Flagged Phrases** panel with verbatim vs. **`Paraphrased`** badges and an emerald **`"Clean Source Text"`** zero-state.
  - Bottom telemetry bar displaying language pill, **`X/Y quotes code-verified`** badge, **`X details scrubbed locally`** badge, char count, and **`Clear Workspace`**.
- **Right Pane — 3 Priority Cards + 4-Sector Explorer:**
  1. **`Translated Brief Summary`** (editable & copyable; `Hinglish → English` pill, **`Edit`**, **`Copy Summary`**).
  2. **`Kickoff Readiness Diagnostic`** (radial SVG arc gauge, **`X/7 brief fields confirmed`** bar, and deduction breakdown pills: `-15`, `-12`, `-8`, `-6`).
  3. **`Red Conflict Alert`** `VS` clash card (**`CLIENT STATEMENT A`** vs. **`CLASHES WITH STATEMENT B`**), or emerald interactive **`"No Scope Contradictions Detected"`** card when 0 conflicts exist.
  4. **`Deep-Dive Audit Explorer`** (Interactive 4-Sector Elliptical Hub with dynamic emerald/amber badges):
     - **`Hidden Complexity` (`Icebergs`):** Above vs. Below Waterline complexity cards, or **`"Clear Waters — No Hidden Complexity Traps"`** interactive card when 0 traps exist.
     - **`Scope Breakdown` (`3 Buckets`):** **`Confirmed`** (with code-verified badge), **`Unclear`**, and **`Missing`** tabs with tailored zero-state cards and NaN-safe composition bar.
     - **`Project Brief & Deliverables`:** 7-field inline-editable grid (`Project Goal` full-width; `"To be confirmed"` fields styled with amber left border & **`Locked — Awaiting Client`** status; editing updates Readiness Gauge live) + **`Deliverables Checklist`**.
     - **`Client Reply & Questions`:** **`Prioritized Client Questions`**, **`Quick-Add Suggestions`**, collapsible **`Second Questionnaire (Deeper Scoping)`**, clickable Fill-in-the-Blank chips, UI-only **`Risk if skipped: ... (Not copied to client)`** coaching notes, live **`WhatsApp`** / **`Email`** toggle preview with **`Zero internal notes leaked`** badge, and **`Copy Client Reply (WhatsApp / Email)`** button (auto-disabled when 0 questions are checked).

---

## 4-Layer Anti-Hallucination Architecture

```text
  [ Raw Client Message / Sample Brief / Voice Input ]
                        │
                        ▼
 ┌──────────────────────────────────────────────┐
 │ Layer 1: Browser PII Shield (Pre-Upload)     │
 │ `src/lib/piiRedactor.ts`                     │
 │ Redacts emails, phones, @handles, names      │
 │ locally BEFORE any network request leaves.   │
 └──────────────────────┬───────────────────────┘
                        │ POST /api/audit (Zod-validated)
                        ▼
 ┌──────────────────────────────────────────────┐
 │ Layer 2: Structured Extraction & Guardrails  │
 │ `src/lib/schema.ts` (Zod contract)           │
 │ `auditPrompt.ts` + `briefGuardrails.ts`      │
 │ Enforces strict JSON schema & locks missing  │
 │ brief fields to "To be confirmed".           │
 └──────────────────────┬───────────────────────┘
                        │
                        ▼
 ┌──────────────────────────────────────────────┐
 │ Layer 3: Deterministic Quote Verification    │
 │ `src/lib/quoteVerifier.ts`                   │
 │ Checks every `source_quote` against exact    │
 │ original message text in TypeScript code.    │
 └──────────────────────┬───────────────────────┘
                        │
                        ▼
 ┌──────────────────────────────────────────────┐
 │ Layer 4: Pure Scoring & Zero-Leak Formatter  │
 │ `src/lib/readiness.ts` + `copyFormatter.ts`  │
 │ Computes Readiness Score deterministically   │
 │ & strips internal "Risk if skipped" notes    │
 │ when copying replies for clients.            │
 └──────────────────────────────────────────────┘
```

### Readiness Scoring Formula (`src/lib/readiness.ts`)

| Factor | Penalty |
|---|---|
| Base score | `100` |
| Draft brief field still `"To be confirmed"` | `-12` per field |
| Unclear / subjective phrase | `-8` per item |
| Conflict Alert | `-15` per conflict |
| Iceberg Warning | `-6` per warning |
| Clamped range | `5%` to `100%` |

- **Red (`< 50%`):** High Rework Risk
- **Amber (`50%–79%`):** Needs Clarification
- **Green (`>= 80%`):** Safe to Kick Off

---

## Tech Stack

- **Framework:** Next.js 15 (App Router)
- **UI & Styling:** React 19, Tailwind CSS 3, `lucide-react`
- **Language & Validation:** TypeScript (strict mode), Zod
- **Architecture:** REST routes (`POST /api/audit`, plus optional authenticated `/api/audits` and `/api/audits/[id]` for saved history) + client-side React workspace hooks (`useBriefWorkspace.ts`, `useAuditHistory.ts`)
- **Optional Auth & Database:** Supabase Auth (Google OAuth) & Postgres with RLS via `@supabase/supabase-js` and `@supabase/ssr`
- **Privacy Tools:** Pattern-based PII redaction (`src/lib/piiRedactor.ts`) + recursive storage masking with cross-field scrubbing (`src/lib/maskForStorage.ts`), optional browser Web Speech API voice input
- **Deployment:** Vercel

---

## Local Setup Instructions

### 1. Install dependencies

```bash
npm install
```

### 2. Configure environment variables

Create `.env.local` in the project root (see `.env.example`):

```env
# Set to "true" for deterministic mock responses, "false" to call the live LLM pipeline.
USE_MOCK_API=true

# Required when USE_MOCK_API=false (server-side only; never exposed to the browser)
LLM_API_KEY=your_api_key_here
LLM_API_BASE_URL=https://api.openai.com/v1
LLM_MODEL=your_model_name_here

# Optional: Supabase Auth (Google Sign-In) & Saved Audit History
# Leave unset to run purely in Guest Mode with sign-in/history UI hidden.
NEXT_PUBLIC_SUPABASE_URL=https://your-project-ref.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=your_supabase_publishable_or_anon_key
```

> **Note:** Keep `.env.local` out of Git. `LLM_API_KEY` is only read server-side inside the Next.js API route. Never put a Supabase service-role or secret key in the app. While `USE_MOCK_API=true`, the app runs deterministically using `src/lib/mockAudit.ts`. See [docs/SETUP_AUTH.md](docs/SETUP_AUTH.md) for Google OAuth + Supabase setup.

### 3. Run the development server

```bash
npm run dev
```

Open `http://localhost:3000` in your browser.

### 4. Verify TypeScript, lint & build

```bash
npx tsc --noEmit
npm run lint
npm run build
```

---

## Team FourmulaX Roles

| Member | Role | Core Ownership |
|---|---|---|
| **Rasneet Kaur** _(Team Leader)_ | Lead Architect & Integration | `src/lib/schema.ts`, `src/lib/readiness.ts`, `src/hooks/useBriefWorkspace.ts`, Vercel deployment & integration |
| **Vaibhav Gupta** | UI & Frontend Engineer | `src/components/InputPanel.tsx` and all audit workspace UI components |
| **Diya** | Backend & AI Safety Lead | `src/lib/auditPrompt.ts`, `src/lib/quoteVerifier.ts`, `src/lib/briefGuardrails.ts`, `src/lib/llmClient.ts` |
| **Ridhika Singla** | Research, Testing & Content Lead | `src/data/demoPresets.ts`, `src/data/questionTemplates.ts`, QA matrix, user testing logs, disclosures, demo script & README |

---

## Documentation

- [Demo Script (3-Minute Live Flow)](docs/DEMO_SCRIPT.md)
- [Google Sign-In & Supabase Setup](docs/SETUP_AUTH.md)
- [QA Test Cases Matrix](docs/TEST_CASES.md)
- [User Testing Log (Round 2 & Round 3)](docs/USER_TESTING_LOG.md)
- [Submission Integrity Disclosures](docs/DISCLOSURES.md)

---

## Known Limitations

- **Optional persistence:** Guests stay stateless (refreshing clears the workspace). When Supabase is configured and a user signs in with Google, completed audits and subsequent edits autosave to their private Postgres history with PII masked prior to storage.
- **Pattern-based PII redaction:** `src/lib/piiRedactor.ts` and `src/lib/maskForStorage.ts` reliably mask standard emails, Indian/international phone numbers, `@handles`, and explicit name labels (`Name:`, `My name is`), and cross-scrub matched values across fields — however, PII masking is pattern-based and may miss bare names that appear without a label.
- **Deterministic substring verification:** Quote verification checks exact/normalized matches; heavily paraphrased quotes may be conservatively marked `Paraphrased` / `Needs Check`.
- **Browser speech input:** Optional microphone dictation depends on browser support for `SpeechRecognition` / `webkitSpeechRecognition`.
- **Single-message audits:** Currently audits one pasted message at a time rather than multi-turn email/WhatsApp thread exports.

---

## Post-Hackathon Roadmap

- **Personalised RAG:** Ground risk alerts and suggested questions in each freelancer's own past proposals, pricing tiers, and scope-creep post-mortems.
- **WhatsApp Voice-Note Ingestion:** Accept forwarded audio notes with automatic transcription (English + Hinglish) before running the audit pipeline.
- **Shareable Sign-Off Links:** Generate read-only confirmation links where clients can tick fill-in-the-blank answers and lock agreed scope with a timestamped snapshot.
- **Expanded Multilingual Support:** Extend detection and plain-English summary extraction beyond English and Hinglish to additional regional languages.
