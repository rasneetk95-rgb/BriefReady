export interface DemoPreset {
  id: string;
  label: string;
  badge: string;
  description: string;
  text: string;
  expectedHighlights: string[];
}

export const DEMO_PRESETS: DemoPreset[] = [
  {
    id: "classic-vague-brief",
    label: "Vague Brief",
    badge: "Vague",
    description:
      "Short English request packed with subjective buzzwords and missing core scoping decisions.",
    text: "Hi, we need to build a modern website quickly for our startup. Make it clean, sleek, and mobile friendly so it really pops for investors. Let me know how fast you can finish it and what it will cost.",
    expectedHighlights: [
      "Flags subjective words like 'modern', 'quickly', 'clean', 'sleek', and 'pops' in the Unclear tab and Source Inspector Rail",
      "Logs Page/Screen Count, Content Ownership, Budget, Deadline, and Definition of Done in the Missing tab",
      "Locks unresolved Draft Brief fields to 'To be confirmed' with 'Locked — Awaiting Client' badges and -12 deductions",
      "Scores below 50% (Red / High Rework Risk) on the Kickoff Readiness Diagnostic",
    ],
  },
  {
    id: "hinglish-whatsapp-trap",
    label: "Hinglish Trap",
    badge: "Conflict + Iceberg",
    description:
      "Casual Hinglish WhatsApp brief that pairs a 'simple' Friday deadline with login, payments, bookings, and a tight budget.",
    text: "Bhai ek simple clean site by Friday chahiye for our studio. Zyada heavy mat banana — bas modern look rakhna and add login, payments & bookings. Budget tight hai around ₹15,000 max. Copy aur photos hum baad mein bhej denge.",
    expectedHighlights: [
      "Triggers Translated Brief Summary card with the 'Hinglish → English' language pill",
      "Raises Red Conflict Alert VS clash card comparing 'simple clean site by Friday' and '₹15,000 max' against 'login, payments & bookings'",
      "Surfaces Iceberg Traps (Above vs. Below the Surface cards) for login, payments, and bookings",
      "Produces a Red Kickoff Readiness Diagnostic score with deduction breakdown pills (-15, -12, -8, -6)",
    ],
  },
  {
    id: "pii-heavy-client-email",
    label: "PII Email",
    badge: "PII Shield",
    description:
      "Realistic inquiry containing personal identifiers to showcase client-side redaction before any API call leaves the browser.",
    text: "Subject: Portfolio & Consultation Site Inquiry\n\nHi team,\nI run a boutique interior design studio in Pune and we need a 5-page showcase website with a consultation inquiry form before the end of next month.\n\nPlease reach out directly to confirm availability and share your quote:\nName: Rohan Sharma\nEmail: rohan.sharma@example.com\nPhone: +91 98765 00112\nInstagram: @rohan_studio\n\nWe will share finalized project photos once kickoff is approved. Budget is ₹45,000. Thanks!",
    expectedHighlights: [
      "Shows amber '4 personal details detected (unmasked)' badge before toggling Hide Personal Details (PII)",
      "Switches to emerald '4 personal details will be scrubbed locally' and redacts name, email, phone, and @handle inside the browser",
      "POST /api/audit request payload contains only [NAME_REDACTED], [EMAIL_REDACTED], [PHONE_REDACTED], and [HANDLE_REDACTED]",
      "Source Inspector Rail telemetry footer displays '4 details scrubbed locally' while preserving scope (5 pages, ₹45,000)",
    ],
  },
  {
    id: "well-defined-control-brief",
    label: "Clear Control",
    badge: "Control 80%+",
    description:
      "Explicit, fully scoped brief covering all 7 Project Brief fields to prove BriefReady scores 80%+ green and renders emerald zero-state cards.",
    text: "Project Goal: Launch a lead-generation marketing website for our B2B studio so prospective clients can review our services and book discovery calls.\nPages or Screens: 4 pages total — Home, About, Services, and Contact.\nCore Features: Responsive layout, service overview cards, and a contact inquiry form that emails submissions to our studio inbox (no login, no payments, no CMS).\nContent Ownership: Our marketing lead owns and will supply all finalized copy, logo files, and approved photography before kickoff.\nDeadline: Target live launch is 21 days from kickoff (hard launch date agreed).\nBudget: Confirmed fixed fee of $2,500, excluding annual domain renewal.\nDefinition of Done: Deployed live to Vercel on our custom domain, contact form delivery verified end-to-end, mobile QA signed off across breakpoints, and 1 round of minor text revisions completed.",
    expectedHighlights: [
      "Extracts all 7 Draft Brief fields cleanly (0 'Locked — Awaiting Client' fields)",
      "Scores 80%+ Green ('Safe to Kick Off') on the Kickoff Readiness Diagnostic",
      "Renders emerald zero-state cards: 'Clean Source Text', 'No Scope Contradictions Detected', and 'Clear Waters — No Hidden Complexity Traps'",
      "Displays tailored 3-Bucket zero-state cards with zero NaN% bars in Scope Breakdown",
    ],
  },
];
