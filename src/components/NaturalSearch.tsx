"use client";

import { useState } from "react";
import Link from "next/link";
import { Loader2, Sparkles } from "lucide-react";
import type { HeroCard } from "@/lib/hero/types";
import { VoiceButton } from "@/components/VoiceButton";

type Result = {
  criteria: Record<string, unknown>;
  source: "ai" | "rules";
  cards: HeroCard[];
  summary: { found?: number; hiddenBecauseNotEligible?: number; relaxedFilters?: string[] };
};

const LABEL: Record<string, string> = { query: "Topic", causes: "Causes", days: "Days", timeOfDay: "Time", withinMiles: "Within (mi)", buildsSkill: "Builds", beginnerFriendly: "Beginner-friendly" };

/** "Find STEM volunteering this weekend near me": the AI reads it into criteria; our code searches. */
export function NaturalSearch() {
  const [q, setQ] = useState("");
  const [busy, setBusy] = useState(false);
  const [res, setRes] = useState<Result | null>(null);
  const [err, setErr] = useState("");

  async function go(e?: React.FormEvent) {
    e?.preventDefault();
    if (q.trim().length < 3 || busy) return;
    setBusy(true);
    setErr("");
    const r = await fetch("/api/opportunities/nl-search", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ q }) });
    const d = await r.json().catch(() => ({}));
    setBusy(false);
    if (r.ok) setRes(d);
    else {
      setRes(null);
      setErr(d.error || "Search failed. Try again.");
    }
  }

  const chips = res
    ? Object.entries(res.criteria)
        .filter(([k, v]) => k !== "limit" && v !== undefined && v !== null && !(Array.isArray(v) && !v.length))
        .map(([k, v]) => `${LABEL[k] ?? k}: ${Array.isArray(v) ? v.join(", ") : v === true ? "yes" : String(v)}`)
    : [];

  return (
    <div className="ai-surface mb-8 mt-2 p-4 pt-5">
      <span className="ai-chip ai-panel-label">AI search: type it the way you'd say it</span>
      <form onSubmit={go} className="flex flex-col gap-2 sm:flex-row">
        <label htmlFor="nl-search" className="sr-only">
          Search in your own words
        </label>
        <div className="relative flex-1">
          <Sparkles className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-violet-500" aria-hidden="true" />
          <input
            id="nl-search"
            className="input pl-10"
            maxLength={200}
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder='Ask in your own words, e.g. "animal volunteering Saturday mornings, no experience"'
          />
        </div>
        <VoiceButton onText={(t) => setQ((c) => (c ? `${c} ${t}` : t))} disabled={busy} />
        <button className="ai-btn" disabled={busy || q.trim().length < 3}>
          {busy ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : "Search"}
        </button>
      </form>
      {err && <p className="mt-2 text-sm text-rose-700">{err}</p>}
      {res && (
        <div className="mt-3" role="status">
          <div className="flex flex-wrap items-center gap-1.5 text-xs">
            <span className="text-slate-500">{res.source === "ai" ? "The AI read this as:" : "Read by keyword rules as:"}</span>
            {chips.map((c) => (
              <span key={c} className="rounded-full bg-violet-50 px-2 py-0.5 text-violet-800">
                {c}
              </span>
            ))}
          </div>
          {res.summary.relaxedFilters && res.summary.relaxedFilters.length > 0 && (
            <p className="mt-1 text-xs text-amber-700">{`Nothing matched everything, so we loosened: ${res.summary.relaxedFilters.join(", ")}.`}</p>
          )}
          {res.cards.length ? (
            <ul className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {res.cards.map((c) => (
                <li key={c.id}>
                  <Link href={`/opportunities/${c.id}`} className="block h-full rounded-xl border border-slate-200 p-3 transition hover:border-brand-300">
                    <span className="flex items-start justify-between gap-2">
                      <span className="font-medium text-slate-900">{c.title}</span>
                      <span className="shrink-0 rounded-full bg-brand-50 px-2 py-0.5 text-xs font-semibold text-brand-700">{c.score}%</span>
                    </span>
                    <span className="block text-sm text-slate-600">{[c.organization, c.city, c.when].filter(Boolean).join(" · ")}</span>
                    {c.reasons[0] && <span className="mt-1 block text-xs text-slate-500">{c.reasons[0]}</span>}
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-2 text-sm text-slate-500">No open listings you&apos;re eligible for match that. Try fewer details.</p>
          )}
          {!!res.summary.hiddenBecauseNotEligible && <p className="mt-2 text-xs text-slate-400">{`${res.summary.hiddenBecauseNotEligible} listings were left out because of your age, avoid list, or no open spots.`}</p>}
        </div>
      )}
    </div>
  );
}
