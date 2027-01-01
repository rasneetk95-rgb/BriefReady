import type { BriefAuditResponse } from "./schema";

export interface AuditHistoryItem {
  id: string;
  title: string;
  created_at: string;
  updated_at: string;
}

export interface AuditRecordDetail extends AuditHistoryItem {
  message: string;
  summary: string;
  audit: BriefAuditResponse;
}

export type SaveStatus = "idle" | "saving" | "saved" | "error";

export interface AuthUserProfile {
  id: string;
  displayName: string;
  email: string | null;
  avatarUrl: string | null;
}

export interface AuditSnapshot {
  message: string;
  summary: string;
  audit: BriefAuditResponse;
}
