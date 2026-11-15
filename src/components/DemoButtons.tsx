"use client";

import { useState } from "react";
import { signIn } from "next-auth/react";
import { Building2, GraduationCap, PlayCircle } from "lucide-react";

type Role = "student" | "organization";
const DEST: Record<Role, string> = { student: "/dashboard", organization: "/org-dashboard" };

/**
 * "Try the demo": one click signs into a ready-made sandbox account, no sign-up.
 * `hero` is the compact white-on-green version for the home page.
 */
export function DemoButtons({ variant = "card" }: { variant?: "card" | "hero" }) {
  const [busy, setBusy] = useState<Role | null>(null);
  const [error, setError] = useState("");

  async function go(role: Role) {
    setBusy(role);
    setError("");
    const res = await signIn("demo", { role, redirect: false, callbackUrl: DEST[role] });
    if (res?.ok && !res.error) window.location.href = DEST[role];
    else {
      setBusy(null);
      setError("The demo isn't available right now. Please try again in a minute.");
    }
  }

  if (variant === "hero") {
    return (
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
        <button type="button" onClick={() => go("student")} disabled={!!busy}
          className="inline-flex items-center justify-center gap-2 rounded-lg border border-amber-300/60 bg-amber-400/90 px-6 py-3 text-base font-semibold text-slate-900 shadow-lg transition hover:-translate-y-0.5 hover:bg-amber-300 disabled:opacity-70">
          <PlayCircle className="h-5 w-5" aria-hidden="true" />
          {busy === "student" ? "Opening demo…" : "Try the demo"}
        </button>
        <button type="button" onClick={() => go("organization")} disabled={!!busy}
          className="text-sm font-medium text-white/90 underline underline-offset-4 hover:text-white disabled:opacity-70">
          {busy === "organization" ? "Opening…" : "or see the organization side"}
        </button>
        {error && <p role="alert" className="text-sm text-amber-200">{error}</p>}
      </div>
    );
  }

  return (
    <div className="rounded-xl border border-brand-200 bg-brand-50/60 p-4">
      <p className="flex items-center gap-2 font-semibold text-slate-900"><PlayCircle className="h-5 w-5 text-brand-600" aria-hidden="true" /> Just looking? Try the demo</p>
      <p className="mt-1 text-sm text-slate-600">One click, no account. Explore a sample student or organization with real-looking data.</p>
      <div className="mt-3 grid gap-2 sm:grid-cols-2">
        <button type="button" onClick={() => go("student")} disabled={!!busy} className="btn-primary inline-flex items-center justify-center gap-2">
          <GraduationCap className="h-4 w-4" aria-hidden="true" /> {busy === "student" ? "Opening…" : "Demo as a student"}
        </button>
        <button type="button" onClick={() => go("organization")} disabled={!!busy} className="btn-secondary inline-flex items-center justify-center gap-2">
          <Building2 className="h-4 w-4" aria-hidden="true" /> {busy === "organization" ? "Opening…" : "Demo as an organization"}
        </button>
      </div>
      {busy && <p className="mt-2 text-xs text-slate-500">Setting up your sample account. The first one can take a few seconds.</p>}
      {error && <p role="alert" className="mt-2 text-sm text-red-700">{error}</p>}
    </div>
  );
}
