import { BriefAuditResponse } from "./schema";

/**
 * Returns a mock audit response for development and testing.
 * Simulates Person 3's LLM logic.
 */
export function getMockAuditResponse(rawMessage: string): BriefAuditResponse {
  // Verifies specific quotes are in the message
  const quoteVerified = (q: string) => rawMessage.toLowerCase().includes(q.toLowerCase());

  return {
    originalMessage: rawMessage,
    detectedLanguage: "Hinglish",
    translatedSummary: "I need a simple website by Friday. Keep it clean - just add login, payments, and bookings. Budget is around ₹15,000 max. Copy and photos will be sent later.",

    confirmed: [
      {
        id: "c1",
        category: "Features",
        statement: "User login system required",
        source_quote: "login",
        quote_verified: quoteVerified("login")
      },
      {
        id: "c2",
        category: "Deadline",
        statement: "Project must be finished by this Friday",
        source_quote: "by Friday",
        quote_verified: quoteVerified("by Friday")
      },
      {
        id: "c3",
        category: "Features",
        statement: "Payment gateway integration",
        source_quote: "payments",
        quote_verified: quoteVerified("payments")
      },
      {
        id: "c4",
        category: "Features",
        statement: "Booking system required",
        source_quote: "bookings",
        quote_verified: quoteVerified("bookings")
      },
      {
        id: "c5",
        category: "Budget",
        statement: "Tight budget of ₹15,000 max",
        source_quote: "₹15,000 max",
        quote_verified: quoteVerified("₹15,000 max")
      },
      {
        id: "c6",
        category: "Content Ownership",
        statement: "Client will send copy and photos later",
        source_quote: "Copy aur photos hum baad mein bhej denge",
        quote_verified: quoteVerified("Copy aur photos hum baad mein bhej denge")
      }
    ],

    unclear: [
      {
        id: "u1",
        phrase: "simple",
        reason: "Subjective term. Could mean minimalist, high-animation, or specific tech stack.",
        source_quote: "simple",
        quote_verified: quoteVerified("simple")
      },
      {
        id: "u2",
        phrase: "clean",
        reason: "Contradicts the requested features (payments/bookings are usually complex).",
        source_quote: "clean",
        quote_verified: quoteVerified("clean")
      }
    ],

    missing: [
      {
        id: "m1",
        field: "Page/Screen Count",
        whyItMatters: "Affects design effort and site structure."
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
      projectGoal: "Create a website for our studio with specific utility features.",
      pagesOrScreens: "To be confirmed",
      coreFeatures: "Login, Payments, Bookings",
      contentOwnership: "Client will send copy and photos later",
      deadline: "This Friday",
      budget: "₹15,000 max",
      definitionOfDone: "Website live with login and booking functionality."
    },

    deliverablesChecklist: [
      { id: "d1", item: "UI Design Mockups", status: "To be confirmed" },
      { id: "d2", item: "Authentication System", status: "Confirmed", source_quote: "login" },
      { id: "d3", item: "Payment Gateway Integration", status: "Confirmed", source_quote: "payments" },
      { id: "d4", item: "Booking System", status: "Confirmed", source_quote: "bookings" },
      { id: "d5", item: "Copy & Photos Supply", status: "Confirmed", source_quote: "Copy aur photos hum baad mein bhej denge" }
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

      // Secondary Questionnaire
      {
        id: "sq1",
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
