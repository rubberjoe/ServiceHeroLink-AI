"use client";

import { useState } from "react";
import { BadgeCheck } from "lucide-react";
import { cn } from "@/lib/utils";

export function VerifiedBadge({
  status,
  size = "sm",
  className,
}: {
  status?: string | null;
  size?: "sm" | "md";
  className?: string;
}) {
  const [open, setOpen] = useState(false);

  if (status === "VERIFIED") {
    return (
      <span className={cn("relative inline-flex items-center", className)}>
        <button
          type="button"
          className={cn(
            "inline-flex items-center gap-1 rounded-full bg-brand-50 font-medium text-brand-800",
            size === "sm" ? "px-2 py-0.5 text-xs" : "px-2.5 py-1 text-sm"
          )}
          onClick={() => setOpen(!open)}
          aria-label="Verified by ServiceHeroLink"
        >
          <BadgeCheck className={size === "sm" ? "h-3.5 w-3.5" : "h-4 w-4"} aria-hidden="true" />
          Verified
        </button>
        {open && (
          <span
            role="tooltip"
            className="absolute left-0 top-full z-20 mt-1 w-56 rounded-lg border border-slate-200 bg-white p-3 text-xs font-normal text-slate-600 shadow-lg"
          >
            <strong className="text-slate-800">Verified by ServiceHeroLink</strong>
            <br />
            This organization&apos;s profile was reviewed by ServiceHeroLink moderators.
            Verification does not guarantee safety or legitimacy of every activity.
            <button
              type="button"
              className="mt-2 block text-brand-600 underline"
              onClick={() => setOpen(false)}
            >
              Close
            </button>
          </span>
        )}
      </span>
    );
  }

  if (status === "PENDING") {
    return (
      <span
        className={cn(
          "inline-flex items-center rounded-full bg-amber-50 font-medium text-amber-800",
          size === "sm" ? "px-2 py-0.5 text-xs" : "px-2.5 py-1 text-sm",
          className
        )}
      >
        Verification pending
      </span>
    );
  }

  if (status === "REJECTED" || status === "SUSPENDED") {
    return null;
  }

  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full bg-slate-100 font-medium text-slate-600",
        size === "sm" ? "px-2 py-0.5 text-xs" : "px-2.5 py-1 text-sm",
        className
      )}
    >
      Unverified
    </span>
  );
}
