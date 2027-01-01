export interface QuestionTemplate {
  id: string;
  category: string;
  priority: "High" | "Medium" | "Low";
  questionText: string;
  fillInTheBlankOptions: string[];
  riskIfSkipped: string;
  group: "primary" | "quick_suggestion" | "secondary_questionnaire";
}

export const QUESTION_TEMPLATES: QuestionTemplate[] = [
  {
    id: "qt-page-count",
    category: "Pages & Screens",
    priority: "High",
    questionText: "How many exact pages or screens are included in v1?",
    fillInTheBlankOptions: [
      "1 landing page",
      "3–5 pages",
      "6–10 pages",
      "Custom list: ____",
    ],
    riskIfSkipped:
      "Open-ended page additions turn a fixed quote into unpaid design and build rework.",
    group: "primary",
  },
  {
    id: "qt-content-ownership",
    category: "Content Ownership",
    priority: "High",
    questionText:
      "Who provides final text copy, logo, and images — and when will they be ready?",
    fillInTheBlankOptions: [
      "Client before kickoff",
      "Freelancer writes copy",
      "Placeholders for now",
      "Ready by: ____",
    ],
    riskIfSkipped:
      "Missing copy and media stall delivery while the original launch deadline stays fixed.",
    group: "primary",
  },
  {
    id: "qt-deadline-firmness",
    category: "Deadline",
    priority: "High",
    questionText:
      "Is the requested deadline a hard public launch or an internal preview milestone?",
    fillInTheBlankOptions: [
      "Hard public launch",
      "Internal demo",
      "Flexible (____ weeks)",
    ],
    riskIfSkipped:
      "Misjudging deadline firmness causes rushed QA, missed launches, or preventable overtime.",
    group: "primary",
  },
  {
    id: "qt-budget-range",
    category: "Budget",
    priority: "High",
    questionText:
      "What confirmed budget range should we scope around (excluding domain/hosting)?",
    fillInTheBlankOptions: [
      "Under ₹25k / $300",
      "₹25k–₹75k / $300–$900",
      "₹75k–₹1.5L / $900–$1.8k",
      "Above ₹1.5L / $1.8k",
    ],
    riskIfSkipped:
      "Quoting without a budget anchor wastes discovery time and mismatches technical expectations.",
    group: "primary",
  },
  {
    id: "qt-auth-complexity",
    category: "Login / Auth",
    priority: "High",
    questionText: "What level of login and user roles does v1 actually need?",
    fillInTheBlankOptions: [
      "No login needed",
      "Email + password reset",
      "Google / OTP only",
      "Multi-role (Admin/User)",
    ],
    riskIfSkipped:
      "A casual 'add login' ask hides password resets, session security, OAuth setup, and role gating.",
    group: "primary",
  },
  {
    id: "qt-payment-scope",
    category: "Payments",
    priority: "High",
    questionText:
      "Which payment provider and checkout flow do you need in v1?",
    fillInTheBlankOptions: [
      "Payment link / QR only",
      "One-time (Razorpay/Stripe)",
      "Subscriptions + invoices",
      "Refunds + webhooks",
    ],
    riskIfSkipped:
      "Payment gateways require KYC approval, tax logic, refund flows, and webhook testing.",
    group: "primary",
  },
  {
    id: "qt-definition-of-done",
    category: "Definition of Done",
    priority: "High",
    questionText:
      "What exact checklist marks this project complete and ready for handover?",
    fillInTheBlankOptions: [
      "Live domain + mobile QA",
      "Staging approved + code",
      "Includes ____ revisions",
      "Other: ____",
    ],
    riskIfSkipped:
      "Without a concrete finish line, feedback rounds and final sign-off drag indefinitely.",
    group: "primary",
  },
  {
    id: "qt-design-references",
    category: "Design References",
    priority: "Medium",
    questionText:
      "Can you share 2–3 reference sites showing what 'modern' or 'clean' means to you?",
    fillInTheBlankOptions: [
      "Minimalist / clean",
      "Bold editorial",
      "Corporate / trust",
      "Links: ____",
    ],
    riskIfSkipped:
      "Subjective style words like 'modern' or 'pop' trigger full homepage redesigns after review.",
    group: "quick_suggestion",
  },
  {
    id: "qt-third-party-integrations",
    category: "Integrations",
    priority: "Medium",
    questionText:
      "Do forms, bookings, or orders need to sync with any external tools in v1?",
    fillInTheBlankOptions: [
      "Email alert only",
      "Google Sheets / Notion",
      "WhatsApp / CRM",
      "No external sync",
    ],
    riskIfSkipped:
      "Third-party APIs introduce account approvals, rate limits, keys, and ongoing maintenance.",
    group: "quick_suggestion",
  },
  {
    id: "qt-cms-editability",
    category: "Content Editing",
    priority: "Medium",
    questionText:
      "Will your team need to edit text, prices, or posts yourself after launch?",
    fillInTheBlankOptions: [
      "No — static site",
      "Yes — simple CMS",
      "Dev handles updates",
    ],
    riskIfSkipped:
      "Adding a CMS or admin editor later requires database modeling and extra dashboard UI.",
    group: "quick_suggestion",
  },
  {
    id: "qt-revision-cap",
    category: "Revisions & Approvals",
    priority: "Low",
    questionText:
      "How many consolidated feedback rounds do you want, and who gives final sign-off?",
    fillInTheBlankOptions: [
      "1 round, 1 approver",
      "2 rounds, 1 approver",
      "Multi-team (lead: ____)",
    ],
    riskIfSkipped:
      "Late feedback from uninvolved stakeholders causes contradictory edits and slipped dates.",
    group: "secondary_questionnaire",
  },
  {
    id: "qt-hosting-handover",
    category: "Hosting & Domain",
    priority: "Low",
    questionText:
      "Who owns the domain, hosting account, and third-party API keys at launch?",
    fillInTheBlankOptions: [
      "Client owns accounts",
      "Client buys (guided)",
      "Vercel (client account)",
    ],
    riskIfSkipped:
      "Unclear ownership delays DNS cutover, SSL setup, and billing transfer after handover.",
    group: "secondary_questionnaire",
  },
];
