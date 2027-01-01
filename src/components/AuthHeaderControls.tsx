"use client";

import { UserAvatar } from "@/components/AccountPopover";
import type { AuthUserProfile } from "@/lib/historyTypes";

export function GoogleMark() {
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden="true"
      className="h-4 w-4 shrink-0"
    >
      <path
        fill="#4285F4"
        d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47a5.54 5.54 0 0 1-2.4 3.63v3h3.88c2.27-2.09 3.54-5.17 3.54-8.87Z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.09A12 12 0 0 0 12 24Z"
      />
      <path
        fill="#FBBC05"
        d="M5.28 14.29A7.2 7.2 0 0 1 4.9 12c0-.8.14-1.57.38-2.29V6.62H1.29A12 12 0 0 0 0 12c0 1.94.46 3.77 1.29 5.38l3.99-3.09Z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.29 6.62l3.99 3.09c.95-2.85 3.6-4.96 6.72-4.96Z"
      />
    </svg>
  );
}

export interface AuthHeaderControlsProps {
  isAuthConfigured: boolean;
  authReady: boolean;
  user: AuthUserProfile | null;
  onSignInClick: () => void;
}

export function AuthHeaderControls({
  isAuthConfigured,
  authReady,
  user,
  onSignInClick,
}: AuthHeaderControlsProps) {
  // Completely hidden when Supabase env vars are missing.
  if (!isAuthConfigured) {
    return null;
  }

  if (!authReady) {
    return (
      <div
        aria-hidden="true"
        className="h-8 w-28 animate-pulse rounded-xl bg-white/10"
      />
    );
  }

  if (!user) {
    return (
      <button
        type="button"
        onClick={onSignInClick}
        className="inline-flex items-center gap-2 rounded-xl bg-white px-3.5 py-1.5 text-xs font-semibold text-[#14213D] shadow-sm ring-1 ring-white/20 transition-all duration-150 hover:bg-slate-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-300"
      >
        <GoogleMark />
        <span className="whitespace-nowrap">Sign in with Google</span>
      </button>
    );
  }

  // Non-clickable static identity badge (account actions live in the left sidebar / rail).
  return (
    <div
      aria-label={`Signed in as ${user.displayName}`}
      className="inline-flex cursor-default select-none items-center gap-2 rounded-full bg-white/10 py-1 pl-1 pr-3 text-xs font-semibold text-white ring-1 ring-white/15"
    >
      <UserAvatar
        name={user.displayName}
        avatarUrl={user.avatarUrl}
        sizeClassName="h-7 w-7"
        textClassName="text-[11px]"
        ringClassName="ring-1 ring-white/25"
      />
      <span className="hidden max-w-[120px] truncate sm:inline">
        {user.displayName}
      </span>
      <span
        aria-hidden="true"
        className="h-2 w-2 shrink-0 rounded-full bg-emerald-400"
      />
    </div>
  );
}
