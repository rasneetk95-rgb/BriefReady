"use client";

import { useCallback, useMemo, useState } from "react";
import {
  BriefAuditResponse,
  BriefAuditResponseSchema,
  DraftBrief,
} from "@/lib/schema";
import { calculateReadiness } from "@/lib/readiness";

/**
 * Custom hook for managing the BriefReady workspace state.
 */
export function useBriefWorkspace() {
  const [rawInput, setRawInput] = useState("");
  const [auditData, setAuditData] = useState<BriefAuditResponse | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Computed readiness based on the current auditData
  const readiness = useMemo(() => calculateReadiness(auditData), [auditData]);

  /**
   * Triggers the audit process and returns the validated audit response on success.
   */
  const runAudit = useCallback(
    async (inputOverride?: string): Promise<BriefAuditResponse | null> => {
      const message = (inputOverride ?? rawInput).trim();
      if (message.length < 5) {
        setError(
          "Please provide a longer project request (at least 5 characters)."
        );
        return null;
      }

      setIsLoading(true);
      setError(null);

      try {
        const response = await fetch("/api/audit", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ message }),
        });

        const data: unknown = await response.json();

        if (!response.ok) {
          const errorMessage =
            typeof data === "object" &&
            data !== null &&
            "error" in data &&
            typeof data.error === "string"
              ? data.error
              : "Failed to audit the request.";
          throw new Error(errorMessage);
        }

        const parsed = BriefAuditResponseSchema.safeParse(data);
        if (!parsed.success) {
          throw new Error("Received invalid audit response from server.");
        }

        setAuditData(parsed.data);
        return parsed.data;
      } catch (err) {
        setError(
          err instanceof Error ? err.message : "An unknown error occurred."
        );
        return null;
      } finally {
        setIsLoading(false);
      }
    },
    [rawInput]
  );

  /**
   * Hydrates workspace from a saved history item without calling /api/audit.
   */
  const loadAudit = useCallback(
    (params: { message: string; audit: BriefAuditResponse }) => {
      setRawInput(params.message);
      setAuditData(params.audit);
      setError(null);
      setIsLoading(false);
    },
    []
  );

  /**
   * Updates a specific field in the draftBrief (live update).
   */
  const updateDraftBriefField = useCallback(
    (field: keyof DraftBrief, value: string) => {
      setAuditData((prev) => {
        if (!prev) return prev;
        return {
          ...prev,
          draftBrief: {
            ...prev.draftBrief,
            [field]: value,
          },
        };
      });
    },
    []
  );

  /**
   * Updates a checklist item description.
   */
  const updateChecklistItem = useCallback((id: string, text: string) => {
    setAuditData((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        deliverablesChecklist: prev.deliverablesChecklist.map((item) =>
          item.id === id ? { ...item, item: text } : item
        ),
      };
    });
  }, []);

  /**
   * Toggles the "Confirmed" status of a checklist item.
   */
  const toggleChecklistStatus = useCallback((id: string) => {
    setAuditData((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        deliverablesChecklist: prev.deliverablesChecklist.map((item) =>
          item.id === id
            ? {
                ...item,
                status:
                  item.status === "Confirmed" ? "To be confirmed" : "Confirmed",
              }
            : item
        ),
      };
    });
  }, []);

  /**
   * Toggles the selection state of a question.
   */
  const toggleQuestionSelection = useCallback((id: string) => {
    setAuditData((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        questions: prev.questions.map((q) =>
          q.id === id ? { ...q, selected: !q.selected } : q
        ),
      };
    });
  }, []);

  /**
   * Resets the entire workspace.
   */
  const resetWorkspace = useCallback(() => {
    setRawInput("");
    setAuditData(null);
    setError(null);
    setIsLoading(false);
  }, []);

  return {
    rawInput,
    setRawInput,
    auditData,
    isLoading,
    error,
    readiness,
    runAudit,
    loadAudit,
    updateDraftBriefField,
    updateChecklistItem,
    toggleChecklistStatus,
    toggleQuestionSelection,
    resetWorkspace,
  };
}
