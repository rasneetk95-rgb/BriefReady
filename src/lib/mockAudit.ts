import { BriefAuditResponse } from "./schema";

/**
 * Returns a mock audit response for development and testing.
 * Simulates Person 3's LLM logic.
 */
export function getMockAuditResponse(rawMessage: string): BriefAuditResponse {
  return {
    originalMessage: rawMessage,
    detectedLanguage: "Hinglish",
    translatedSummary: "I need a modern website by Friday. Keep it simple - just add login, payments, and bookings.",

    confirmed: [
      {
        id: "c1",
        category: "Features",
        statement: "User login system required",
        source_quote: "just add login",
        quote_verified: true
      },
      {
        id: "c2",
        category: "Deadline",
        statement: "Project must be finished by this Friday",
        source_quote: "by Friday",
        quote_verified: true
      }
    ],

    unclear: [
      {
        id: "u1",
        phrase: "modern",
        reason: "Subjective term. Could mean minimalist, high-animation, or specific tech stack.",
        source_quote: "modern website",
        quote_verified: true
      },
      {
        id: "u2",
        phrase: "simple",
        reason: "Contradicts the requested features (payments/bookings are usually complex).",
        source_quote: "simple rakhna",
        quote_verified: true
      }
    ],

    missing: [
      {
        id: "m1",
        field: "Page/Screen Count",
        whyItMatters: "Affects design effort and site structure."
      },
      {
        id: "m2",
        field: "Content Ownership",
        whyItMatters: "Who provides the copy and images? Delays often happen here."
      },
      {
        id: "m3",
        field: "Budget Range",
        whyItMatters: "Helps decide which payment gateway or booking engine is feasible."
      }
    ],

    conflicts: [
      {
        id: "conf1",
        title: "Complexity vs. Timeline",
        quoteA: "by Friday",
        quoteB: "login, payments & bookings",
        explanation: "Building secure payments and bookings in 3-4 days is high-risk for a 'simple' request."
      }
    ],

    icebergWarnings: [
      {
        id: "i1",
        triggerPhrase: "login",
        hiddenComplexity: [
          "Password reset flows",
          "Social auth (Google/Apple)",
          "Session management"
        ]
      },
      {
        id: "i2",
        triggerPhrase: "payments",
        hiddenComplexity: [
          "KYC/Onboarding",
          "Refund logic",
          "Tax calculations",
          "Success/Failure webhooks"
        ]
      }
    ],

    draftBrief: {
      projectGoal: "Create a modern website with specific utility features.",
      pagesOrScreens: "To be confirmed",
      coreFeatures: "Login, Payments, Bookings",
      contentOwnership: "To be confirmed",
      deadline: "This Friday",
      budget: "To be confirmed",
      definitionOfDone: "Website live with login and booking functionality."
    },

    deliverablesChecklist: [
      { id: "d1", item: "UI Design Mockups", status: "To be confirmed" },
      { id: "d2", item: "Authentication System", status: "Confirmed", source_quote: "login" },
      { id: "d3", item: "Payment Gateway Integration", status: "Confirmed", source_quote: "payments" },
      { id: "d4", item: "Booking System", status: "Confirmed", source_quote: "bookings" }
    ],

    questions: [
      // Primary Questions (High Priority)
      {
        id: "q1",
        priority: "High",
        questionText: "Which payment gateway do you prefer?",
        fillInTheBlankOptions: ["Stripe", "Razorpay", "PayPal"],
        riskIfSkipped: "May choose a provider not supported in your region.",
        selected: true,
        group: "primary"
      },
      {
        id: "q2",
        priority: "High",
        questionText: "How many different types of bookings are there?",
        fillInTheBlankOptions: ["Single service", "Recurring", "Multiple staff"],
        riskIfSkipped: "Booking logic could be much more complex than anticipated.",
        selected: true,
        group: "primary"
      },
      {
        id: "q3",
        priority: "High",
        questionText: "Do you have the branding/logo ready?",
        fillInTheBlankOptions: ["Yes, ready", "Need help with it", "Just use a placeholder"],
        riskIfSkipped: "Design delays if assets aren't ready.",
        selected: true,
        group: "primary"
      },
      {
        id: "q4",
        priority: "Medium",
        questionText: "What is the approximate user traffic expected?",
        fillInTheBlankOptions: ["< 100/mo", "1k-10k/mo", "Viral/Scale ready"],
        riskIfSkipped: "Wrong hosting/database choice.",
        selected: true,
        group: "primary"
      },
      {
        id: "q5",
        priority: "High",
        questionText: "Is the 'Friday' deadline fixed for a launch or just a demo?",
        fillInTheBlankOptions: ["Hard Launch", "Internal Demo", "Flexible"],
        riskIfSkipped: "Extreme pressure and potential for bugs if it's a hard launch.",
        selected: true,
        group: "primary"
      },

      // Quick Suggestions
      {
        id: "qs1",
        priority: "Low",
        questionText: "Should we use Next.js for better SEO?",
        fillInTheBlankOptions: ["Yes", "No", "Don't care"],
        riskIfSkipped: "Future-proofing might be harder.",
        selected: false,
        group: "quick_suggestion"
      },
      {
        id: "qs2",
        priority: "Low",
        questionText: "Do you need a Dark Mode?",
        fillInTheBlankOptions: ["Yes", "No", "Maybe later"],
        riskIfSkipped: "Adding it later is double the CSS work.",
        selected: false,
        group: "quick_suggestion"
      },
      {
        id: "qs3",
        priority: "Medium",
        questionText: "Should users be able to login via Google?",
        fillInTheBlankOptions: ["Yes", "Email only", "Both"],
        riskIfSkipped: "User friction if only email is provided.",
        selected: false,
        group: "quick_suggestion"
      },

      // Secondary Questionnaire
      {
        id: "sq1",
        priority: "Low",
        questionText: "Do you need a contact form?",
        fillInTheBlankOptions: ["Yes", "No", "WhatsApp link instead"],
        riskIfSkipped: "Missing a primary way for clients to reach out.",
        selected: false,
        group: "secondary_questionnaire"
      },
      {
        id: "sq2",
        priority: "Low",
        questionText: "Which hosting provider do you prefer?",
        fillInTheBlankOptions: ["Vercel", "AWS", "DigitalOcean"],
        riskIfSkipped: "Setup time varies per provider.",
        selected: false,
        group: "secondary_questionnaire"
      }
    ]
  };
}
