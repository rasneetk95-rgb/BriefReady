"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { User } from "@supabase/supabase-js";
import type {
  AuditHistoryItem,
  AuditRecordDetail,
  AuditSnapshot,
  AuthUserProfile,
  SaveStatus,
} from "@/lib/historyTypes";
import { maskAuditForStorage } from "@/lib/maskForStorage";
import type { PiiMatchedValue } from "@/lib/piiRedactor";
import { BriefAuditResponseSchema } from "@/lib/schema";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/config";

const PAGE_SIZE = 20;
const AUTOSAVE_DEBOUNCE_MS = 1000;

interface PendingPatch {
  recordId: string;
  snapshot: AuditSnapshot;
  extraMatches: ReadonlyArray<PiiMatchedValue>;
}

interface PendingCreateTracker {
  generation: number;
  initialSerialized: string;
  latestSnapshot: AuditSnapshot;
  latestMatches: ReadonlyArray<PiiMatchedValue>;
}

type FailedSaveOp =
  | {
      kind: "create";
      generation: number;
      snapshot: AuditSnapshot;
      extraMatches: ReadonlyArray<PiiMatchedValue>;
    }
  | {
      kind: "patch";
      recordId: string;
      snapshot: AuditSnapshot;
      extraMatches: ReadonlyArray<PiiMatchedValue>;
    };

function mapSupabaseUser(user: User | null): AuthUserProfile | null {
  if (!user) return null;

  const meta = user.user_metadata as Record<string, unknown> | undefined;
  const fullName =
    typeof meta?.full_name === "string" && meta.full_name.trim()
      ? meta.full_name.trim()
      : typeof meta?.name === "string" && meta.name.trim()
        ? meta.name.trim()
        : null;

  const avatarUrl =
    typeof meta?.avatar_url === "string" && meta.avatar_url.trim()
      ? meta.avatar_url.trim()
      : typeof meta?.picture === "string" && meta.picture.trim()
        ? meta.picture.trim()
        : null;

  const email = user.email ?? null;
  const displayName =
    fullName ?? (email ? email.split("@")[0] ?? "Account" : "Account");

  return {
    id: user.id,
    displayName,
    email,
    avatarUrl,
  };
}

function serializeSnapshot(snapshot: AuditSnapshot): string {
  return JSON.stringify({
    message: snapshot.message,
    summary: snapshot.summary,
    audit: snapshot.audit,
  });
}

function isAuditHistoryItem(value: unknown): value is AuditHistoryItem {
  if (typeof value !== "object" || value === null) return false;
  const candidate = value as Record<string, unknown>;
  return (
    typeof candidate.id === "string" &&
    typeof candidate.title === "string" &&
    typeof candidate.created_at === "string" &&
    typeof candidate.updated_at === "string"
  );
}

export function useAuditHistory() {
  const configured = isSupabaseConfigured();

  const [authReady, setAuthReady] = useState<boolean>(!configured);
  const [user, setUser] = useState<AuthUserProfile | null>(null);
  const [isSigningOut, setIsSigningOut] = useState<boolean>(false);

  const [historyItems, setHistoryItems] = useState<AuditHistoryItem[]>([]);
  const [historyLoading, setHistoryLoading] = useState<boolean>(false);
  const [historyLoadingMore, setHistoryLoadingMore] = useState<boolean>(false);
  const [historyError, setHistoryError] = useState<string | null>(null);
  const [hasMore, setHasMore] = useState<boolean>(false);
  const [nextOffset, setNextOffset] = useState<number>(0);
  const [openingItemId, setOpeningItemId] = useState<string | null>(null);

  const [activeRecordId, setActiveRecordId] = useState<string | null>(null);
  const [saveStatus, setSaveStatus] = useState<SaveStatus>("idle");

  const activeRecordIdRef = useRef<string | null>(null);
  const userRef = useRef<AuthUserProfile | null>(null);
  const sessionGenerationRef = useRef<number>(0);
  const debounceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pendingPatchRef = useRef<PendingPatch | null>(null);
  const pendingCreateRef = useRef<PendingCreateTracker | null>(null);
  const failedSaveRef = useRef<FailedSaveOp | null>(null);
  const inFlightOpsRef = useRef<Set<Promise<void>>>(new Set());
  const mountedRef = useRef<boolean>(true);
  const lastSavedByIdRef = useRef<Map<string, string>>(new Map());

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      if (debounceTimerRef.current !== null) {
        clearTimeout(debounceTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    userRef.current = user;
  }, [user]);

  useEffect(() => {
    activeRecordIdRef.current = activeRecordId;
  }, [activeRecordId]);

  const trackInFlight = useCallback((promise: Promise<void>) => {
    inFlightOpsRef.current.add(promise);
    void promise.finally(() => {
      inFlightOpsRef.current.delete(promise);
    });
    return promise;
  }, []);

  const clearDebounceTimer = useCallback(() => {
    if (debounceTimerRef.current !== null) {
      clearTimeout(debounceTimerRef.current);
      debounceTimerRef.current = null;
    }
  }, []);

  const resetClientHistoryState = useCallback(() => {
    clearDebounceTimer();
    pendingPatchRef.current = null;
    pendingCreateRef.current = null;
    failedSaveRef.current = null;
    lastSavedByIdRef.current.clear();
    activeRecordIdRef.current = null;
    setActiveRecordId(null);
    setHistoryItems([]);
    setHistoryError(null);
    setHasMore(false);
    setNextOffset(0);
    setSaveStatus("idle");
    setOpeningItemId(null);
  }, [clearDebounceTimer]);

  const fetchHistory = useCallback(
    async (options?: { reset?: boolean }) => {
      if (!configured || !userRef.current) return;
      const isReset = options?.reset ?? true;
      const offsetToLoad = isReset ? 0 : nextOffset;

      if (isReset) {
        setHistoryLoading(true);
      } else {
        setHistoryLoadingMore(true);
      }
      setHistoryError(null);

      try {
        const response = await fetch(
          `/api/audits?limit=${PAGE_SIZE}&offset=${offsetToLoad}`,
          { method: "GET", cache: "no-store" }
        );

        const payload: unknown = await response.json().catch(() => null);
        if (!response.ok) {
          const message =
            typeof payload === "object" &&
            payload !== null &&
            "error" in payload &&
            typeof payload.error === "string"
              ? payload.error
              : "Failed to load audit history.";
          throw new Error(message);
        }

        if (
          typeof payload !== "object" ||
          payload === null ||
          !("items" in payload) ||
          !Array.isArray(payload.items)
        ) {
          throw new Error("Unexpected history response.");
        }

        const fetchedItems = payload.items.filter(isAuditHistoryItem);
        const fetchedHasMore =
          "hasMore" in payload && typeof payload.hasMore === "boolean"
            ? payload.hasMore
            : false;
        const fetchedNextOffset =
          "nextOffset" in payload && typeof payload.nextOffset === "number"
            ? payload.nextOffset
            : offsetToLoad + fetchedItems.length;

        if (!mountedRef.current || !userRef.current) return;

        setHistoryItems((prev) => {
          if (isReset) return fetchedItems;
          const existingIds = new Set(prev.map((item) => item.id));
          const uniqueNew = fetchedItems.filter(
            (item) => !existingIds.has(item.id)
          );
          return [...prev, ...uniqueNew];
        });
        setHasMore(fetchedHasMore);
        setNextOffset(fetchedNextOffset);
      } catch (err) {
        if (!mountedRef.current) return;
        setHistoryError(
          err instanceof Error ? err.message : "Failed to load audit history."
        );
      } finally {
        if (mountedRef.current) {
          setHistoryLoading(false);
          setHistoryLoadingMore(false);
        }
      }
    },
    [configured, nextOffset]
  );

  // Initialize Supabase auth session listener.
  useEffect(() => {
    if (!configured) {
      setAuthReady(true);
      setUser(null);
      return;
    }

    const supabase = createSupabaseBrowserClient();
    if (!supabase) {
      setAuthReady(true);
      setUser(null);
      return;
    }

    let cancelled = false;

    const loadInitialUser = async () => {
      try {
        const {
          data: { user: currentUser },
        } = await supabase.auth.getUser();
        if (cancelled) return;
        const mapped = mapSupabaseUser(currentUser);
        setUser(mapped);
        userRef.current = mapped;
      } finally {
        if (!cancelled) {
          setAuthReady(true);
        }
      }
    };

    void loadInitialUser();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      if (cancelled) return;
      const mapped = mapSupabaseUser(session?.user ?? null);
      const prevUserId = userRef.current?.id ?? null;
      userRef.current = mapped;
      setUser(mapped);
      setAuthReady(true);

      if (!mapped) {
        sessionGenerationRef.current += 1;
        resetClientHistoryState();
      } else if (prevUserId && prevUserId !== mapped.id) {
        sessionGenerationRef.current += 1;
        resetClientHistoryState();
      }
    });

    return () => {
      cancelled = true;
      subscription.unsubscribe();
    };
  }, [configured, resetClientHistoryState]);

  const executePatch = useCallback(
    (patch: PendingPatch): Promise<void> => {
      const serialized = serializeSnapshot(patch.snapshot);
      if (lastSavedByIdRef.current.get(patch.recordId) === serialized) {
        return Promise.resolve();
      }

      const masked = maskAuditForStorage(
        {
          message: patch.snapshot.message,
          summary: patch.snapshot.summary,
          audit: patch.snapshot.audit,
        },
        patch.extraMatches
      );

      if (mountedRef.current && activeRecordIdRef.current === patch.recordId) {
        setSaveStatus("saving");
      }

      const task = (async () => {
        try {
          const response = await fetch(`/api/audits/${patch.recordId}`, {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(masked),
          });

          const payload: unknown = await response.json().catch(() => null);
          if (!response.ok) {
            throw new Error("Save failed");
          }

          lastSavedByIdRef.current.set(patch.recordId, serialized);

          if (
            failedSaveRef.current?.kind === "patch" &&
            failedSaveRef.current.recordId === patch.recordId
          ) {
            failedSaveRef.current = null;
          }

          if (!mountedRef.current) return;

          if (
            typeof payload === "object" &&
            payload !== null &&
            "id" in payload &&
            typeof payload.id === "string" &&
            "title" in payload &&
            typeof payload.title === "string" &&
            "updated_at" in payload &&
            typeof payload.updated_at === "string"
          ) {
            const updatedId = payload.id;
            const updatedTitle = payload.title;
            const updatedAt = payload.updated_at;
            setHistoryItems((prev) =>
              prev.map((item) =>
                item.id === updatedId
                  ? { ...item, title: updatedTitle, updated_at: updatedAt }
                  : item
              )
            );
          }

          if (
            activeRecordIdRef.current === patch.recordId &&
            pendingPatchRef.current?.recordId !== patch.recordId
          ) {
            setSaveStatus("saved");
          }
        } catch {
          failedSaveRef.current = {
            kind: "patch",
            recordId: patch.recordId,
            snapshot: patch.snapshot,
            extraMatches: patch.extraMatches,
          };
          if (mountedRef.current && activeRecordIdRef.current === patch.recordId) {
            setSaveStatus("error");
          }
        }
      })();

      return trackInFlight(task);
    },
    [trackInFlight]
  );

  const flushPendingSave = useCallback(async () => {
    clearDebounceTimer();

    const pending = pendingPatchRef.current;
    pendingPatchRef.current = null;
    if (pending) {
      await executePatch(pending);
    }

    if (inFlightOpsRef.current.size > 0) {
      await Promise.allSettled(Array.from(inFlightOpsRef.current));
    }
  }, [clearDebounceTimer, executePatch]);

  const executeCreate = useCallback(
    (
      snapshot: AuditSnapshot,
      extraMatches: ReadonlyArray<PiiMatchedValue>,
      generation: number
    ): Promise<void> => {
      if (!configured || !userRef.current) {
        return Promise.resolve();
      }

      const initialSerialized = serializeSnapshot(snapshot);
      pendingCreateRef.current = {
        generation,
        initialSerialized,
        latestSnapshot: snapshot,
        latestMatches: extraMatches,
      };

      const masked = maskAuditForStorage(
        {
          message: snapshot.message,
          summary: snapshot.summary,
          audit: snapshot.audit,
        },
        extraMatches
      );

      if (mountedRef.current && sessionGenerationRef.current === generation) {
        setSaveStatus("saving");
      }

      const task = (async () => {
        try {
          const response = await fetch("/api/audits", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(masked),
          });

          const payload: unknown = await response.json().catch(() => null);
          if (!response.ok || !isAuditHistoryItem(payload)) {
            throw new Error("Save failed");
          }

          const tracker = pendingCreateRef.current;
          if (tracker && tracker.generation === generation) {
            pendingCreateRef.current = null;
          }

          lastSavedByIdRef.current.set(payload.id, initialSerialized);
          if (
            failedSaveRef.current?.kind === "create" &&
            failedSaveRef.current.generation === generation
          ) {
            failedSaveRef.current = null;
          }

          if (mountedRef.current) {
            setHistoryItems((prev) => {
              const withoutDup = prev.filter((item) => item.id !== payload.id);
              return [payload, ...withoutDup];
            });
          }

          const latestMatches = tracker?.latestMatches ?? extraMatches;
          const latestSnapshot = tracker?.latestSnapshot ?? snapshot;
          const latestSerialized = serializeSnapshot(latestSnapshot);
          const hasEditsDuringCreate = latestSerialized !== initialSerialized;

          if (
            mountedRef.current &&
            sessionGenerationRef.current === generation
          ) {
            activeRecordIdRef.current = payload.id;
            setActiveRecordId(payload.id);
            if (hasEditsDuringCreate) {
              await executePatch({
                recordId: payload.id,
                snapshot: latestSnapshot,
                extraMatches: latestMatches,
              });
            } else {
              setSaveStatus("saved");
            }
          } else if (hasEditsDuringCreate) {
            await executePatch({
              recordId: payload.id,
              snapshot: latestSnapshot,
              extraMatches: latestMatches,
            });
          }
        } catch {
          const tracker = pendingCreateRef.current;
          const snapshotToRetry =
            tracker && tracker.generation === generation
              ? tracker.latestSnapshot
              : snapshot;
          const matchesToRetry =
            tracker && tracker.generation === generation
              ? tracker.latestMatches
              : extraMatches;

          if (tracker && tracker.generation === generation) {
            pendingCreateRef.current = null;
          }

          failedSaveRef.current = {
            kind: "create",
            generation,
            snapshot: snapshotToRetry,
            extraMatches: matchesToRetry,
          };

          if (
            mountedRef.current &&
            sessionGenerationRef.current === generation
          ) {
            setSaveStatus("error");
          }
        }
      })();

      return trackInFlight(task);
    },
    [configured, executePatch, trackInFlight]
  );

  /**
   * Starts a brand-new saved record after a live audit completes (when signed in).
   * Always flushes any pending edits on the previous record first.
   */
  const createSavedAudit = useCallback(
    async (
      snapshot: AuditSnapshot,
      extraMatches: ReadonlyArray<PiiMatchedValue> = []
    ) => {
      if (!configured || !userRef.current) return;

      await flushPendingSave();

      sessionGenerationRef.current += 1;
      const newGeneration = sessionGenerationRef.current;
      activeRecordIdRef.current = null;
      setActiveRecordId(null);
      failedSaveRef.current = null;

      await executeCreate(snapshot, extraMatches, newGeneration);
    },
    [configured, executeCreate, flushPendingSave]
  );

  /**
   * Schedules a ~1000ms debounced autosave bound strictly to the current recordId.
   */
  const scheduleAutosave = useCallback(
    (
      snapshot: AuditSnapshot,
      extraMatches: ReadonlyArray<PiiMatchedValue> = []
    ) => {
      if (!configured || !userRef.current) return;

      const recordId = activeRecordIdRef.current;
      if (!recordId) {
        // If a create POST is currently in-flight for this session, capture the edit on the tracker.
        const tracker = pendingCreateRef.current;
        if (tracker && tracker.generation === sessionGenerationRef.current) {
          tracker.latestSnapshot = snapshot;
          tracker.latestMatches = extraMatches;
        }
        return;
      }

      const serialized = serializeSnapshot(snapshot);
      if (lastSavedByIdRef.current.get(recordId) === serialized) {
        return;
      }

      pendingPatchRef.current = {
        recordId,
        snapshot,
        extraMatches,
      };
      setSaveStatus("saving");
      clearDebounceTimer();

      debounceTimerRef.current = setTimeout(() => {
        debounceTimerRef.current = null;
        const queued = pendingPatchRef.current;
        if (!queued) return;
        pendingPatchRef.current = null;
        void executePatch(queued);
      }, AUTOSAVE_DEBOUNCE_MS);
    },
    [clearDebounceTimer, configured, executePatch]
  );

  /**
   * Retries the most recent failed create or patch without modifying on-screen data.
   */
  const retryLastSave = useCallback(async () => {
    const failed = failedSaveRef.current;
    if (!failed || !userRef.current) return;

    failedSaveRef.current = null;
    if (failed.kind === "create") {
      await executeCreate(
        failed.snapshot,
        failed.extraMatches,
        failed.generation
      );
      return;
    }

    await executePatch({
      recordId: failed.recordId,
      snapshot: failed.snapshot,
      extraMatches: failed.extraMatches,
    });
  }, [executeCreate, executePatch]);

  /**
   * Flushes edits on the current record and detaches from it (used by Reset / New Audit).
   */
  const detachActiveRecord = useCallback(async () => {
    await flushPendingSave();
    sessionGenerationRef.current += 1;
    activeRecordIdRef.current = null;
    setActiveRecordId(null);
    failedSaveRef.current = null;
    setSaveStatus("idle");
  }, [flushPendingSave]);

  /**
   * Loads a single saved audit record, flushing edits on the previous record first.
   */
  const loadHistoryItem = useCallback(
    async (id: string): Promise<AuditRecordDetail | null> => {
      if (!configured || !userRef.current) return null;

      await flushPendingSave();
      setOpeningItemId(id);
      setHistoryError(null);

      try {
        const response = await fetch(`/api/audits/${id}`, {
          method: "GET",
          cache: "no-store",
        });

        const payload: unknown = await response.json().catch(() => null);
        if (!response.ok) {
          const message =
            typeof payload === "object" &&
            payload !== null &&
            "error" in payload &&
            typeof payload.error === "string"
              ? payload.error
              : "Failed to open saved audit.";
          throw new Error(message);
        }

        if (typeof payload !== "object" || payload === null) {
          throw new Error("Invalid saved audit response.");
        }

        const record = payload as Record<string, unknown>;
        const parsedAudit = BriefAuditResponseSchema.safeParse(record.audit);
        if (
          typeof record.id !== "string" ||
          typeof record.title !== "string" ||
          typeof record.message !== "string" ||
          typeof record.summary !== "string" ||
          typeof record.created_at !== "string" ||
          typeof record.updated_at !== "string" ||
          !parsedAudit.success
        ) {
          throw new Error("Saved audit data could not be validated.");
        }

        const detail: AuditRecordDetail = {
          id: record.id,
          title: record.title,
          message: record.message,
          summary: record.summary,
          audit: parsedAudit.data,
          created_at: record.created_at,
          updated_at: record.updated_at,
        };

        sessionGenerationRef.current += 1;
        activeRecordIdRef.current = detail.id;
        setActiveRecordId(detail.id);
        failedSaveRef.current = null;
        lastSavedByIdRef.current.set(
          detail.id,
          serializeSnapshot({
            message: detail.message,
            summary: detail.summary,
            audit: detail.audit,
          })
        );
        setSaveStatus("saved");
        return detail;
      } catch (err) {
        setHistoryError(
          err instanceof Error ? err.message : "Failed to open saved audit."
        );
        return null;
      } finally {
        if (mountedRef.current) {
          setOpeningItemId(null);
        }
      }
    },
    [configured, flushPendingSave]
  );

  const deleteHistoryItem = useCallback(
    async (id: string): Promise<boolean> => {
      if (!configured || !userRef.current) return false;
      setHistoryError(null);

      // Cancel any queued patch targeting the deleted record.
      if (pendingPatchRef.current?.recordId === id) {
        clearDebounceTimer();
        pendingPatchRef.current = null;
      }

      try {
        const response = await fetch(`/api/audits/${id}`, {
          method: "DELETE",
        });

        if (!response.ok) {
          throw new Error("Failed to delete audit.");
        }

        lastSavedByIdRef.current.delete(id);
        if (
          failedSaveRef.current?.kind === "patch" &&
          failedSaveRef.current.recordId === id
        ) {
          failedSaveRef.current = null;
        }

        setHistoryItems((prev) => prev.filter((item) => item.id !== id));

        if (activeRecordIdRef.current === id) {
          sessionGenerationRef.current += 1;
          activeRecordIdRef.current = null;
          setActiveRecordId(null);
          setSaveStatus("idle");
        }

        return true;
      } catch (err) {
        setHistoryError(
          err instanceof Error ? err.message : "Failed to delete audit."
        );
        return false;
      }
    },
    [clearDebounceTimer, configured]
  );

  const signInWithGoogle = useCallback(async () => {
    const supabase = createSupabaseBrowserClient();
    if (!supabase) return;

    const redirectTo = `${window.location.origin}/auth/callback?next=/`;
    await supabase.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo },
    });
  }, []);

  const signOut = useCallback(async () => {
    if (!configured) return;
    setIsSigningOut(true);

    try {
      await flushPendingSave();
      const supabase = createSupabaseBrowserClient();
      if (supabase) {
        await supabase.auth.signOut();
      }
    } finally {
      sessionGenerationRef.current += 1;
      userRef.current = null;
      setUser(null);
      resetClientHistoryState();
      if (mountedRef.current) {
        setIsSigningOut(false);
      }
    }
  }, [configured, flushPendingSave, resetClientHistoryState]);

  return {
    isAuthConfigured: configured,
    authReady,
    user,
    isSigningOut,
    historyItems,
    historyLoading,
    historyLoadingMore,
    historyError,
    hasMore,
    openingItemId,
    activeRecordId,
    saveStatus,
    fetchHistory,
    createSavedAudit,
    scheduleAutosave,
    flushPendingSave,
    retryLastSave,
    detachActiveRecord,
    loadHistoryItem,
    deleteHistoryItem,
    signInWithGoogle,
    signOut,
  };
}
