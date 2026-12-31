import { BriefAuditResponse } from "./schema";

/**
 * Pure logic to calculate the "Readiness Meter".
 * Helps freelancers decide if they have enough info to start or if they need to ask more questions.
 */
export function calculateReadiness(audit: BriefAuditResponse | null) {
  // Default state when no audit has been performed yet
  if (!audit) {
    return {
      score: 0,
      status: "Needs Clarification" as const,
      color: "amber" as const,
      resolvedCount: 0,
      totalBriefFields: 7,
    };
  }

  let score = 100;
  const TBC_TEXT = "to be confirmed";

  // 1. Deduct for incomplete draft brief fields (-12 each)
  const briefFields = Object.values(audit.draftBrief);
  const totalBriefFields = briefFields.length;
  let resolvedCount = 0;

  briefFields.forEach((value) => {
    if (value.trim().toLowerCase() === TBC_TEXT) {
      score -= 12;
    } else {
      resolvedCount++;
    }
  });

  // 2. Deduct for unclear items (-8 each)
  score -= audit.unclear.length * 8;

  // 3. Deduct for conflicts (-15 each)
  score -= audit.conflicts.length * 15;

  // 4. Deduct for iceberg warnings (-6 each)
  score -= audit.icebergWarnings.length * 6;

  // Clamp score between 5 and 100
  score = Math.max(5, Math.min(100, score));

  // Determine status and color based on thresholds
  let status: "High Rework Risk" | "Needs Clarification" | "Safe to Kick Off";
  let color: "red" | "amber" | "green";

  if (score < 50) {
    status = "High Rework Risk";
    color = "red";
  } else if (score < 80) {
    status = "Needs Clarification";
    color = "amber";
  } else {
    status = "Safe to Kick Off";
    color = "green";
  }

  return {
    score,
    status,
    color,
    resolvedCount,
    totalBriefFields,
  };
}
