"use client";

import {
  type RefObject,
  useEffect,
  useRef,
  useState,
} from "react";
import { Loader2, LogOut, ShieldCheck } from "lucide-react";
import type { AuthUserProfile } from "@/lib/historyTypes";

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "U";
  if (parts.length === 1) return parts[0].slice(0, 1).toUpperCase();
  return `${parts[0][0] ?? ""}${parts[parts.length - 1][0] ?? ""}`.toUpperCase();
}

export interface UserAvatarProps {
  name: string;
  avatarUrl: string | null;
  sizeClassName?: string;
  textClassName?: string;
  ringClassName?: string;
}

export function UserAvatar({
  name,
  avatarUrl,
  sizeClassName = "h-7 w-7",
  textClassName = "text-[11px]",
  ringClassName = "ring-1 ring-white/25",
}: UserAvatarProps) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);

  const showImage = Boolean(avatarUrl) && failedSrc !== avatarUrl;

  if (showImage && avatarUrl) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={avatarUrl}
        alt={name}
        referrerPolicy="no-referrer"
        onError={() => setFailedSrc(avatarUrl)}
        className={`${sizeClassName} shrink-0 rounded-full object-cover ${ringClassName}`}
      />
    );
  }

  return (
    <span
      aria-hidden="true"
      className={`inline-flex ${sizeClassName} shrink-0 items-center justify-center rounded-full bg-[#0D7377] font-bold text-white ${textClassName} ${ringClassName}`}
    >
      {getInitials(name)}
    </span>
  );
}

export interface AccountPopoverProps {
  isOpen: boolean;
  onClose: () => void;
  user: AuthUserProfile;
  onSignOut: () => void;
  isSigningOut?: boolean;
  placement?: "bottom-end" | "top-start" | "right-end";
  triggerRef?: RefObject<HTMLElement | null>;
}

export function AccountPopover({
  isOpen,
  onClose,
  user,
  onSignOut,
  isSigningOut = false,
  placement = "bottom-end",
  triggerRef,
}: AccountPopoverProps) {
  const popoverRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        // Stop propagation so Escape closes only this popover first when inside the sidebar.
        event.stopPropagation();
        onClose();
      }
    };

    const handlePointerDown = (event: PointerEvent) => {
      const target = event.target;
      if (!(target instanceof Node)) return;
      if (popoverRef.current?.contains(target)) return;
      if (triggerRef?.current?.contains(target)) return;
      onClose();
    };

    // Capture phase ensures Escape closes the popover before a parent dialog's window listener.
    window.addEventListener("keydown", handleKeyDown, true);
    document.addEventListener("pointerdown", handlePointerDown);

    return () => {
      window.removeEventListener("keydown", handleKeyDown, true);
      document.removeEventListener("pointerdown", handlePointerDown);
    };
  }, [isOpen, onClose, triggerRef]);

  const positionClasses =
    placement === "top-start"
      ? "bottom-full left-0 mb-2 origin-bottom-left"
      : placement === "right-end"
        ? "bottom-0 left-full ml-3 origin-bottom-left"
        : "right-0 top-full mt-2 origin-top-right";

  return (
    <div
      ref={popoverRef}
      role="dialog"
      aria-label="Account menu"
      aria-hidden={!isOpen}
      className={`absolute z-[60] w-[280px] max-w-[calc(100vw-2rem)] rounded-2xl border border-slate-200 bg-white p-4 text-slate-900 shadow-xl transition-all duration-150 ease-out ${positionClasses} ${
        isOpen
          ? "pointer-events-auto scale-100 opacity-100 visible"
          : "pointer-events-none scale-95 opacity-0 invisible"
      }`}
    >
      <div className="flex flex-col items-center text-center">
        {user.email && (
          <p className="w-full truncate text-xs font-medium text-slate-500">
            {user.email}
          </p>
        )}

        <div className={user.email ? "mt-3" : ""}>
          <UserAvatar
            name={user.displayName}
            avatarUrl={user.avatarUrl}
            sizeClassName="h-14 w-14"
            textClassName="text-lg"
            ringClassName="ring-2 ring-[#0D7377]/20 shadow-sm"
          />
        </div>

        <p className="mt-3 w-full truncate text-base font-bold tracking-tight text-[#14213D]">
          {user.displayName}
        </p>

        <span className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-medium text-slate-600 ring-1 ring-slate-200/80">
          <ShieldCheck className="h-3 w-3 shrink-0 text-[#0D7377]" />
          Google Account &middot; History Synced
        </span>
      </div>

      <div className="mt-4 border-t border-slate-100 pt-3">
        <button
          type="button"
          onClick={onSignOut}
          disabled={isSigningOut}
          tabIndex={isOpen ? 0 : -1}
          className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm font-semibold text-slate-700 transition-colors hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0D7377] disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isSigningOut ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <LogOut className="h-4 w-4 shrink-0" />
          )}
          <span>Sign out</span>
        </button>
      </div>
    </div>
  );
}
