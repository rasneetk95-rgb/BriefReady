# BriefReady — User Testing Log (Round 2 & Round 3)

Structured usability and trust-validation log maintained by Person 4 (Research, Testing & Content Lead) for **Team FourmulaX**.

> **How to run a session:** Hand each tester a sample brief (`Vague Brief`, `Hinglish Trap`, `PII Email`, or `Clear Control`) — or let them paste their own anonymized inquiry. Observe without guiding them first, then ask the 5 evaluation questions below and record exact observations in the feedback table.

---

## 5 Concise Tester Evaluation Questions

1. **First Glance Clarity:** Within 10 seconds of seeing the **`Kickoff Readiness Diagnostic`** gauge and **`Red Conflict Alert`** card, could you tell whether the brief was safe to kick off or risky to quote?
2. **Trust in Evidence:** Did the **3-Layer Source Inspector Rail** highlights, **`X/Y quotes code-verified`** badge, and **`Locked — Awaiting Client`** fields make you trust BriefReady more than a typical AI summary?
3. **Readiness & Editing:** Was it obvious how editing `"To be confirmed"` fields in **`Project Brief & Deliverables`** moves the Readiness Gauge live?
4. **Client Reply Safety:** Looking at the **`WhatsApp`** / **`Email`** live preview and **`Zero internal notes leaked`** badge, would you click **`Copy Client Reply (WhatsApp / Email)`** and send it to a real client as-is?
5. **Privacy & Friction:** Did the **`Hide Personal Details (PII)`** toggle feel clear and reassuring — and what single part of the **`Deep-Dive Audit Explorer`** felt confusing or slowed you down?

---

## Round 2 — Early Prototype & Prompt Validation

**Goal:** Validate core comprehension, **`Translated Brief Summary`** (`Hinglish → English`) accuracy, **`Red Conflict Alert`** / **`Iceberg Traps`** usefulness, and Client Reply tone before final UI polish.

### Tester Feedback Table (Round 2)

| Tester Persona | Brief Tested | What Worked Well | Friction Spotted | Score (1–5) |
|---|---|---|---|---|
| Freelance Web Developer (WordPress / Next.js) | `Hinglish Trap` | _[Add exact quote or observation]_ | _[Add hesitation, confusion, or bug]_ | _[1–5]_ |
| UI/UX Designer (Early-career freelancer) | `Vague Brief` | _[Add exact quote or observation]_ | _[Add hesitation, confusion, or bug]_ | _[1–5]_ |
| Student / Small Agency PM | `PII Email` | _[Add exact quote or observation]_ | _[Add hesitation, confusion, or bug]_ | _[1–5]_ |
| Full-Stack Freelancer | `Clear Control` | _[Add exact quote or observation]_ | _[Add hesitation, confusion, or bug]_ | _[1–5]_ |

### Improvements Made From Feedback (Round 2)

| Feedback Theme | Tester Persona(s) | Change Implemented | Owner | Verified? |
|---|---|---|---|---|
| _[e.g., Confused where copied reply goes]_ | _[Tester #]_ | _[File / UI / Prompt change]_ | _[Rasneet / Vaibhav / Diya / Ridhika]_ | ☐ |
| _[e.g., Wanted clearer source highlights]_ | _[Tester #]_ | _[File / UI / Prompt change]_ | _[Owner]_ | ☐ |
| _[e.g., Hinglish phrasing tweak]_ | _[Tester #]_ | _[File / UI / Prompt change]_ | _[Owner]_ | ☐ |

---

## Round 3 — Final Pre-Demo Polish & Live LLM Check

**Goal:** Re-test updated build end-to-end with the live LLM pipeline (`USE_MOCK_API=false`), confirm zero-state cards (`"Clean Source Text"`, `"No Scope Contradictions Detected"`, `"Clear Waters — No Hidden Complexity Traps"`), verify zero copy-leak issues, and check mobile `375px` readability.

### Tester Feedback Table (Round 3)

| Tester Persona | Brief Tested | What Worked Well | Friction Spotted | Score (1–5) |
|---|---|---|---|---|
| Freelance Developer (Fresh Tester) | `Hinglish Trap` | _[Add exact quote or observation]_ | _[Add hesitation, confusion, or bug]_ | _[1–5]_ |
| Agency Lead / Client-Side Manager | `Clear Control` | _[Add exact quote or observation]_ | _[Add hesitation, confusion, or bug]_ | _[1–5]_ |
| Non-technical Small Business Owner (reply recipient check) | Copied reply from **`Copy Client Reply (WhatsApp / Email)`** | _[Add exact quote or observation]_ | _[Add hesitation, confusion, or bug]_ | _[1–5]_ |

### Improvements Made From Feedback (Round 3)

| Feedback Theme | Tester Persona(s) | Change Implemented | Owner | Verified? |
|---|---|---|---|---|
| _[e.g., WhatsApp preview spacing tweak]_ | _[Tester #]_ | _[File / UI / Prompt change]_ | _[Owner]_ | ☐ |
| _[e.g., Readiness deduction tooltip clarity]_ | _[Tester #]_ | _[File / UI / Prompt change]_ | _[Owner]_ | ☐ |
| _[e.g., Live latency loading message]_ | _[Tester #]_ | _[File / UI / Prompt change]_ | _[Owner]_ | ☐ |

---

## Summary Metrics (Fill After Testing)

- **Round 2 Average Score:** `_ / 5` (`n = _`)
- **Round 3 Average Score:** `_ / 5` (`n = _`)
- **Client Reply "Would Send As-Is" Rate:** `_ / _`
- **Highest-Impact Fix Shipped:** _[Summarize in 1 line]_
