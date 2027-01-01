# BriefReady — 3-Minute Live Demo Script

**Team FourmulaX** | Total Target Runtime: **3:00 (180 seconds)**  
**Recommended Setup Before Presenting:** Open the deployed Vercel URL in a clean browser tab, zoom to `100%–110%`, and keep Browser DevTools (**Network** tab) ready for Beat 5. Confirm `USE_MOCK_API=false` with the live LLM pipeline configured (or mock fallback ready if venue Wi-Fi drops).

---

## Beat 1 (0:00 – 0:30) — Pre-Audit Homepage & Hinglish Trap Submission

- **Exact Click Path:**
  1. Open the **Pre-Audit Homepage**. Point to the header badges (**`Stateless & Private — Nothing Saved`** and **`Reset Workspace`**) and briefly gesture to the **4-card Feature Bento** below the composer.
  2. In the **`LOAD A SAMPLE BRIEF:`** bar, click **`Hinglish Trap`**.
  3. Click **`Audit Project Brief`**.
- **What to Say:**
  > "Freelancers don't get neat specs — they get messy Hinglish WhatsApp chats like this: *'simple clean site by Friday, add login, payments & bookings, ₹15,000 max.'* Watch how BriefReady audits it inside a stateless workspace — zero database, zero silent assumptions."
- **Visual Anchor:** The **Post-Audit Resizable Split-Screen Workspace** opens with the **`Translated Brief Summary`** card (`Hinglish → English`, **`Edit`**, **`Copy Summary`**) and a Red **`Kickoff Readiness Diagnostic`** gauge (`High Rework Risk`).

---

## Beat 2 (0:30 – 1:10) — Conflict Alerts, Source Inspector Rail & Iceberg Traps

- **Exact Click Path:**
  1. Point to the **`Red Conflict Alert`** `VS` clash card comparing **`CLIENT STATEMENT A`** vs. **`CLASHES WITH STATEMENT B`**.
  2. In the left **3-Layer Source Inspector Rail**, toggle **`Conflicts`** ON (alongside **`Unclear`** and **`Confirmed`**) to highlight both clashing quotes inline. Point to the **Flagged Phrases** panel (verbatim vs. **`Paraphrased`** badges) and the bottom telemetry bar reading **`X/Y quotes code-verified`**.
  3. Under the **`Deep-Dive Audit Explorer`** (4-Sector Elliptical Hub), click **`Hidden Complexity`** (**`Icebergs`**) to show the **Above vs. Below the Surface** cards for `"login"` and `"payments"`.
- **What to Say:**
  > "BriefReady catches the direct clash — *'by Friday'* vs. *'login, payments & bookings'* — and pins exact source highlights in our 3-Layer Source Inspector Rail. Every quote badge is verified deterministically in TypeScript code. Below the waterline, **Iceberg Traps** unpack what *'simple login and payments'* really hides: password resets, KYC, refunds, and webhooks."

---

## Beat 3 (1:10 – 1:50) — `"To be confirmed"` Locking & Live Readiness Gauge Jump

- **Exact Click Path:**
  1. In the **`Deep-Dive Audit Explorer`**, click **`Project Brief & Deliverables`** (**`Brief`**).
  2. Point out the 7-field inline-editable grid (`Project Goal` full-width) where unmentioned fields carry an amber left border and **`Locked — Awaiting Client`** status.
  3. Call out the **`Kickoff Readiness Diagnostic`** radial SVG arc gauge, **`X/7 brief fields confirmed`** bar, and deduction breakdown pills (`-15` conflicts, `-12` locked fields, `-8` vague phrases, `-6` iceberg traps).
  4. Replace **`"To be confirmed"`** in **Budget** (and optionally **Pages or Screens**) with concrete confirmed text (e.g., `₹65,000 fixed fee`).
- **What to Say:**
  > "Generic AI tools invent fake budgets and timelines. BriefReady locks every missing field to **'To be confirmed.'** The moment the client confirms a detail and we edit it inline, the Readiness Gauge recalculates live — **+12 points per unlocked field**, zero reload."
- **Visual Anchor:** SVG arc animates smoothly upward and the **`X/7 brief fields confirmed`** bar advances in real time.

---

## Beat 4 (1:50 – 2:30) — Client Reply & Questions + Zero-Leak Copy Check

- **Exact Click Path:**
  1. Click **`Client Reply & Questions`** (**`Reply`**) in the **`Deep-Dive Audit Explorer`**.
  2. Show **`Prioritized Client Questions`**, **`Quick-Add Suggestions`**, and expand the collapsible **`Second Questionnaire (Deeper Scoping)`**.
  3. Point to the clickable Fill-in-the-Blank chips and the muted internal coaching note: **`Risk if skipped: ... (Not copied to client)`**.
  4. Toggle between **`WhatsApp`** and **`Email`** live previews (pointing to the emerald **`Zero internal notes leaked`** badge), then click **`Copy Client Reply (WhatsApp / Email)`**.
- **What to Say:**
  > "To turn a risky brief green, we build a polite WhatsApp or Email reply with fill-in-the-blank options clients can answer in 30 seconds. Notice the internal **'Risk if skipped'** coaching note stays strictly in the UI — our formatter strips it deterministically so it never leaks to the client. And if 0 questions are checked, the copy button auto-disables."

---

## Beat 5 (2:30 – 3:00) — Pre-Upload PII Shield Proof & Close

- **Exact Click Path:**
  1. Click **`Edit / New`** in the left rail (noting **`← Back to Audit Results`** + char count in the composer) — or click **`Reset Workspace`**.
  2. Click the **`PII Email`** pill under **`LOAD A SAMPLE BRIEF:`**. Point to the amber badge: **`4 personal details detected (unmasked)`**.
  3. Flip **`Hide Personal Details (PII)`** ON — badge switches to emerald: **`4 personal details will be scrubbed locally`**.
  4. Click **`Audit Project Brief`**, then show the `POST /api/audit` request payload in DevTools **Network** tab (all 4 details redacted as `[NAME_REDACTED]`, `[EMAIL_REDACTED]`, `[PHONE_REDACTED]`, `[HANDLE_REDACTED]`) and the left rail telemetry badge: **`4 details scrubbed locally`**.
- **What to Say:**
  > "Real client emails carry private data. Flipping **Hide Personal Details (PII)** scrubs names, emails, phone numbers, and `@handles` right inside the browser before `POST /api/audit` ever leaves the tab. Stateless, zero silent assumptions, quote-verified briefs — we're Team FourmulaX. Thank you!"

---

## Quick Backup Cue (If Asked About False Positives)

- **Judge Question:** *"Does BriefReady flag every brief as risky?"*
- **Click Path:** Click **`Clear Control`** -> **`Audit Project Brief`** -> Show **`80%+ Green — Safe to Kick Off`**, **`No Scope Contradictions Detected`**, **`Clean Source Text`**, **`Clear Waters — No Hidden Complexity Traps`**, and tailored **3-Bucket Sorter** zero-state cards.
