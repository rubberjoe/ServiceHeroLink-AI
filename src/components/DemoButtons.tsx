"use client";

import { useState } from "react";
import { signIn } from "next-auth/react";
import { Building2, GraduationCap, PlayCircle, Sparkles, Mic, ScanLine, LineChart, Check } from "lucide-react";

type Role = "student" | "organization";
const DEST: Record<Role, string> = { student: "/dashboard", organization: "/org-dashboard" };

function useDemo() {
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
  return { busy, error, go };
}

const TRY = [
  { icon: Sparkles, text: "Ask ServiceHero AI for opportunities" },
  { icon: Mic, text: "Talk instead of typing" },
  { icon: ScanLine, text: "Scan a volunteer flyer" },
  { icon: LineChart, text: "See AI sign-up forecasts (organization)" },
];

/**
 * "Try the demo": one click signs into a ready-made sandbox account, no sign-up.
 * - `card`: the standard box (login and sign-up pages, with `big` for the top of the page)
 * - `hero`: white-on-purple buttons for the home page hero
 * - `nav`: one compact button for the top bar
 * - `banner`: the thin strip shown on every page while signed out
 */
export function DemoButtons({ variant = "card", big = false }: { variant?: "card" | "hero" | "nav" | "banner"; big?: boolean }) {
  const { busy, error, go } = useDemo();

  if (variant === "nav") {
    return (
      <button type="button" onClick={() => go("student")} disabled={!!busy}
        className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg bg-amber-400 px-3 py-2 text-sm font-semibold text-slate-900 shadow-sm transition hover:bg-amber-300 disabled:opacity-70">
        <PlayCircle className="h-4 w-4" aria-hidden="true" />
        {busy ? "Opening…" : "Try the demo"}
      </button>
    );
  }

  if (variant === "banner") {
    return (
      <div className="border-b border-amber-200 bg-amber-50 px-4 py-2 text-sm text-amber-950 print:hidden">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-center gap-2 text-center sm:flex-row sm:gap-3">
          <p>
            <PlayCircle className="mr-1 inline h-4 w-4 -translate-y-px text-amber-600" aria-hidden="true" />
            <b>You&apos;re signed out.</b> Use a <b>free demo account</b> to try every AI feature, with no sign-up.
          </p>
          <div className="flex gap-2">
            <button type="button" onClick={() => go("student")} disabled={!!busy}
              className="rounded-md bg-amber-400 px-3 py-1 font-semibold text-slate-900 hover:bg-amber-300 disabled:opacity-70">
              {busy === "student" ? "Opening…" : "Student demo"}
            </button>
            <button type="button" onClick={() => go("organization")} disabled={!!busy}
              className="rounded-md border border-amber-300 bg-white px-3 py-1 font-semibold text-amber-900 hover:bg-amber-100 disabled:opacity-70">
              {busy === "organization" ? "Opening…" : "Organization demo"}
            </button>
          </div>
          {error && <p role="alert" className="text-red-700">{error}</p>}
        </div>
      </div>
    );
  }

  if (variant === "hero") {
    return (
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
        <button type="button" onClick={() => go("student")} disabled={!!busy}
          className="inline-flex items-center justify-center gap-2 rounded-lg border border-amber-300/60 bg-amber-400/90 px-6 py-3 text-base font-semibold text-slate-900 shadow-lg transition hover:-translate-y-0.5 hover:bg-amber-300 disabled:opacity-70">
          <PlayCircle className="h-5 w-5" aria-hidden="true" />
          {busy === "student" ? "Opening demo…" : "Try the demo (no sign-up)"}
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
    <div className={big ? "rounded-2xl border-2 border-amber-300 bg-gradient-to-br from-amber-50 to-white p-5 shadow-sm" : "rounded-xl border border-brand-200 bg-brand-50/60 p-4"}>
      {big && <span className="inline-block rounded-full bg-amber-400 px-2.5 py-0.5 text-xs font-bold uppercase tracking-wide text-slate-900">No account needed</span>}
      <p className={`flex items-center gap-2 font-semibold text-slate-900 ${big ? "mt-2 text-lg" : ""}`}>
        <PlayCircle className={`${big ? "h-6 w-6 text-amber-600" : "h-5 w-5 text-brand-600"}`} aria-hidden="true" />
        {big ? "Try the demo account" : "Just looking? Try the demo"}
      </p>
      <p className="mt-1 text-sm text-slate-600">
        One click signs you into a sample student or organization with realistic data. Nothing is real, so click around freely.
      </p>
      {big && (
        <ul className="mt-3 grid gap-1.5 text-sm text-slate-700 sm:grid-cols-2">
          {TRY.map((t) => (
            <li key={t.text} className="flex items-start gap-1.5">
              <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" aria-hidden="true" /> {t.text}
            </li>
          ))}
        </ul>
      )}
      <div className="mt-4 grid gap-2 sm:grid-cols-2">
        <button type="button" onClick={() => go("student")} disabled={!!busy}
          className={big ? "inline-flex items-center justify-center gap-2 rounded-lg bg-amber-400 px-4 py-2.5 font-semibold text-slate-900 shadow-sm hover:bg-amber-300 disabled:opacity-70" : "btn-primary inline-flex items-center justify-center gap-2"}>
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
