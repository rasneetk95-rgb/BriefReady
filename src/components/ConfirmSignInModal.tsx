"use client";

import { useEffect } from "react";
import { AlertTriangle, X } from "lucide-react";

export interface ConfirmSignInModalProps {
  isOpen: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmSignInModal({
  isOpen,
  onConfirm,
  onCancel,
}: ConfirmSignInModalProps) {
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onCancel();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onCancel]);

  if (!isOpen) {
    return null;
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-signin-title"
    >
      <button
        type="button"
        aria-label="Cancel sign in"
        onClick={onCancel}
        className="fixed inset-0 bg-[#14213D]/40 backdrop-blur-[2px]"
      />

      <div className="relative z-10 w-full max-w-md overflow-hidden rounded-2xl bg-white shadow-2xl ring-1 ring-slate-200">
        <div className="flex items-start justify-between gap-3 border-b border-slate-100 px-5 py-4">
          <div className="flex items-center gap-2.5">
            <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-600 ring-1 ring-amber-200">
              <AlertTriangle className="h-5 w-5" />
            </span>
            <h2
              id="confirm-signin-title"
              className="text-base font-bold tracking-tight text-[#14213D]"
            >
              Sign in with Google?
            </h2>
          </div>

          <button
            type="button"
            onClick={onCancel}
            aria-label="Close modal"
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="px-5 py-4">
          <p className="text-sm leading-relaxed text-slate-600">
            Signing in with Google reloads the page, so your current guest audit result will not carry over into your saved history. Copy anything you need before continuing.
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-end gap-2 border-t border-slate-100 bg-slate-50/80 px-5 py-3.5">
          <button
            type="button"
            onClick={onCancel}
            className="rounded-xl bg-white px-4 py-2 text-xs font-semibold text-slate-700 ring-1 ring-slate-200 transition-colors hover:bg-slate-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-400"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="rounded-xl bg-[#0D7377] px-4 py-2 text-xs font-semibold text-white shadow-sm transition-colors hover:bg-[#095d60] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0D7377]"
          >
            Continue to Google
          </button>
        </div>
      </div>
    </div>
  );
}
