"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Navbar } from "@/components/Navbar";
import { AiBadge } from "@/components/AiBadge";
import { Bookmark, BookmarkCheck, CheckCircle2, AlertTriangle, XCircle, HelpCircle, Sparkles, Gem, ChevronDown, Bot } from "lucide-react";

type Check = { label: string; status: "ok" | "warn" | "fail" | "unknown"; detail: string };
type Explanation = {
  score: number;
  formula: { fit: number; growth: number; fitWeight: number; growthWeight: number; learned: boolean };
  parts: { label: string; earned: number; weight: number; pct: number }[];
  reasons: string[];
  eligibility: Check[];
  eligible: boolean;
  skillsYouBring: string[];
  skillsYouBuild: { skill: string; evidence: string; hoursSoFar: number; goal: boolean }[];
  nextSteps: string[];
  skillGap?: { requiredYouHaventListed: string[]; closes: { skill: string; hoursToGo: number }[]; notCovered: string[] };
};
type Card = {
  id: string;
  title: string;
  organization: string;
  city: string | null;
  isRemote: boolean;
  categories: string[];
  startDate: string | null;
  daysOfWeek: string[];
  explanation: Explanation;
  similarity?: number;
};
type Data = {
  matches: Card[];
  hiddenGems: Card[];
  learnedFrom: { positives: number; negatives: number; hasProfileVector: boolean };
  vectorEngine: string;
  total: number;
};

const CHECK_ICON = {
  ok: <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" aria-hidden="true" />,
  warn: <AlertTriangle className="h-4 w-4 shrink-0 text-amber-600" aria-hidden="true" />,
  fail: <XCircle className="h-4 w-4 shrink-0 text-rose-600" aria-hidden="true" />,
  unknown: <HelpCircle className="h-4 w-4 shrink-0 text-slate-400" aria-hidden="true" />,
};

function ScoreRing({ score }: { score: number }) {
  const pct = Math.max(0, Math.min(100, score));
  return (
    <span className="relative inline-flex h-16 w-16 shrink-0 items-center justify-center" aria-label={`Match score ${score} out of 100`}>
      <svg viewBox="0 0 36 36" className="h-16 w-16 -rotate-90" aria-hidden="true">
        <circle cx="18" cy="18" r="15.5" fill="none" strokeWidth="3.5" className="stroke-slate-200" />
        <circle cx="18" cy="18" r="15.5" fill="none" strokeWidth="3.5" strokeLinecap="round" strokeDasharray={`${pct * 0.974} 100`} className="stroke-brand-600" />
      </svg>
      <span className="absolute text-lg font-bold text-slate-900">{score}</span>
    </span>
  );
}

function MatchCard({ c, gem, saved, onSave }: { c: Card; gem?: boolean; saved: boolean; onSave: () => void }) {
  const [open, setOpen] = useState(false);
  const e = c.explanation;
  const when = c.startDate
    ? new Date(`${c.startDate}T12:00:00Z`).toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" })
    : c.daysOfWeek.length
      ? c.daysOfWeek.join(", ")
      : null;
  return (
    <li className={`card overflow-hidden ${gem ? "border-violet-200" : ""}`}>
      <div className="flex gap-4 p-5">
        <ScoreRing score={e.score} />
        <div className="min-w-0 flex-1">
          {gem && (
            <p className="mb-1 inline-flex items-center gap-1 rounded-full bg-violet-100 px-2 py-0.5 text-xs font-medium text-violet-800">
              <Gem className="h-3 w-3" aria-hidden="true" /> Hidden gem
            </p>
          )}
          <Link href={`/opportunities/${c.id}`} className="block font-semibold text-slate-900 hover:text-brand-700">
            {c.title}
          </Link>
          <p className="text-sm text-slate-500">{[c.organization, c.isRemote ? "Remote" : c.city, when].filter(Boolean).join(" · ")}</p>
          <ul className="mt-2 space-y-0.5 text-sm text-slate-700">
            {e.reasons.slice(0, 3).map((r) => (
              <li key={r} className="flex gap-1.5">
                <span className="text-brand-600" aria-hidden="true">✓</span>
                <span>{r}</span>
              </li>
            ))}
          </ul>
          {e.skillsYouBuild.length > 0 && (
            <p className="mt-2 flex flex-wrap gap-1.5">
              {e.skillsYouBuild.map((s) => (
                <span key={s.skill} className={`rounded-full px-2 py-0.5 text-xs font-medium ${s.goal ? "bg-brand-100 text-brand-800" : "bg-slate-100 text-slate-700"}`}>
                  {s.goal ? "★ " : ""}Builds {s.skill}
                </span>
              ))}
            </p>
          )}
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2 border-t border-slate-100 px-5 py-3">
        <Link href={`/opportunities/${c.id}`} className="btn-primary text-sm">
          View and apply
        </Link>
        <button type="button" onClick={onSave} disabled={saved} className="btn-secondary text-sm">
          {saved ? <BookmarkCheck className="mr-1.5 h-4 w-4" /> : <Bookmark className="mr-1.5 h-4 w-4" />}
          {saved ? "Saved" : "Save"}
        </button>
        <Link href={`/hero?about=${c.id}`} className="btn-secondary text-sm">
          <Bot className="mr-1.5 h-4 w-4" />
          Ask ServiceHero AI
        </Link>
        <button
          type="button"
          onClick={() => setOpen(!open)}
          aria-expanded={open}
          className="ml-auto inline-flex items-center gap-1 text-sm font-medium text-brand-700 hover:underline"
        >
          How this score works <ChevronDown className={`h-4 w-4 transition ${open ? "rotate-180" : ""}`} aria-hidden="true" />
        </button>
      </div>

      {open && (
        <div className="grid gap-5 border-t border-slate-100 bg-slate-50 p-5 sm:grid-cols-2">
          <section>
            <h3 className="text-sm font-semibold text-slate-900">Score</h3>
            {e.formula.growthWeight > 0 ? (
              <>
                <p className="mt-1 text-sm text-slate-600">{`${e.score} = ${e.formula.fitWeight} × fit ${e.formula.fit} + ${e.formula.growthWeight} × growth ${e.formula.growth}`}</p>
                <p className="text-xs text-slate-500">
                  {e.formula.learned ? "These weights were learned from what students applied to." : `Fit counts ${Math.round(e.formula.fitWeight * 100)}%, growth toward your goal skills ${Math.round(e.formula.growthWeight * 100)}%.`}
                </p>
              </>
            ) : (
              <>
                <p className="mt-1 text-sm text-slate-600">{`${e.score} = your fit score`}</p>
                <p className="text-xs text-slate-500">
                  Pick goal skills on <Link href="/growth" className="underline">Skill Growth</Link> and growth toward them will count too.
                </p>
              </>
            )}
            <ul className="mt-3 space-y-2">
              {e.parts.map((p) => (
                <li key={p.label}>
                  <div className="flex justify-between text-xs text-slate-600">
                    <span>{p.label}</span>
                    <span>{`${p.earned} of ${p.weight}`}</span>
                  </div>
                  <div className="mt-0.5 h-1.5 overflow-hidden rounded-full bg-slate-200" aria-hidden="true">
                    <div className="h-full rounded-full bg-brand-500" style={{ width: `${Math.max(2, Math.min(100, p.pct))}%` }} />
                  </div>
                </li>
              ))}
            </ul>
          </section>
          <section className="space-y-4">
            <div>
              <h3 className="text-sm font-semibold text-slate-900">Can you do it?</h3>
              <ul className="mt-1 space-y-1">
                {e.eligibility.map((ch) => (
                  <li key={ch.label} className="flex gap-2 text-sm text-slate-700">
                    {CHECK_ICON[ch.status]}
                    <span>
                      <strong className="font-medium">{ch.label}:</strong> {ch.detail}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
            {e.skillsYouBring.length > 0 && (
              <div>
                <h3 className="text-sm font-semibold text-slate-900">Skills you bring</h3>
                <p className="text-sm text-slate-700">{e.skillsYouBring.join(", ")}</p>
              </div>
            )}
            {e.skillsYouBuild.length > 0 && (
              <div>
                <h3 className="text-sm font-semibold text-slate-900">Skills you&apos;d build</h3>
                <ul className="text-sm text-slate-700">
                  {e.skillsYouBuild.map((s) => (
                    <li key={s.skill}>
                      {s.skill} <span className="text-slate-500">({s.hoursSoFar} h so far)</span>
                      {s.evidence && <span className="block text-xs italic text-slate-500">&ldquo;{s.evidence}&rdquo;</span>}
                    </li>
                  ))}
                </ul>
              </div>
            )}
            {e.skillGap && (e.skillGap.requiredYouHaventListed.length > 0 || e.skillGap.closes.length > 0 || e.skillGap.notCovered.length > 0) && (
              <div>
                <h3 className="text-sm font-semibold text-slate-900">Skill gap</h3>
                <ul className="list-disc pl-5 text-sm text-slate-700">
                  {e.skillGap.requiredYouHaventListed.length > 0 && <li>{`Asks for skills not on your profile yet: ${e.skillGap.requiredYouHaventListed.join(", ")}`}</li>}
                  {e.skillGap.closes.map((c) => (
                    <li key={c.skill}>{`Helps close your ${c.skill} gap (${c.hoursToGo} verified hours to your goal)`}</li>
                  ))}
                  {e.skillGap.notCovered.length > 0 && <li className="text-slate-500">{`Doesn't build your goal skills: ${e.skillGap.notCovered.join(", ")}`}</li>}
                </ul>
              </div>
            )}
            <div>
              <h3 className="text-sm font-semibold text-slate-900">Next steps</h3>
              <ol className="list-decimal pl-5 text-sm text-slate-700">
                {e.nextSteps.map((s) => (
                  <li key={s}>{s}</li>
                ))}
              </ol>
            </div>
          </section>
        </div>
      )}
    </li>
  );
}

export default function MatchesPage() {
  const [data, setData] = useState<Data | null>(null);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState<Set<string>>(new Set());

  useEffect(() => {
    fetch("/api/student/matches")
      .then(async (r) => {
        const d = await r.json();
        if (!r.ok) throw new Error(d.error || "Couldn't load your matches.");
        setData(d);
      })
      .catch((e) => setError(e.message));
  }, []);

  async function save(id: string) {
    const r = await fetch("/api/saved", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ opportunityId: id }) });
    if (r.ok) setSaved((s) => new Set(s).add(id));
  }

  const learned = data?.learnedFrom;
  return (
    <div className="min-h-screen">
      <Navbar />
      <main className="mx-auto max-w-4xl px-4 py-8 sm:px-6">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <AiBadge label="AI matching" className="mb-2" />
            <h1 className="flex items-center gap-2 text-2xl font-bold text-slate-900 sm:text-3xl">
              <Sparkles className="h-6 w-6 text-violet-600" aria-hidden="true" /> Your AI matches
            </h1>
            <p className="mt-1 text-slate-600">Ranked for you by meaning, your schedule and the skills you want to build. Every score shows its math.</p>
          </div>
          <Link href="/hero" className="ai-btn text-sm">
            <Bot className="mr-1.5 h-4 w-4" /> Ask ServiceHero AI
          </Link>
        </div>

        {learned && (
          <p className="mt-4 rounded-lg bg-brand-50 px-3 py-2 text-sm text-brand-900">
            {learned.positives + learned.negatives > 0
              ? `Learning from ${learned.positives} ${learned.positives === 1 ? "opportunity" : "opportunities"} you applied to, saved or finished${learned.negatives ? ` and ${learned.negatives} you skipped` : ""}.`
              : learned.hasProfileVector
                ? "Based on your profile. Apply to, save or skip opportunities and your matches will learn from it."
                : "Tell us about yourself on your profile to get matches by meaning, not just by category."}
          </p>
        )}

        {error && <p className="mt-6 rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-800">{error}</p>}
        {!data && !error && (
          <ul className="mt-6 space-y-4" aria-busy="true" aria-label="Loading your matches">
            {[0, 1, 2].map((i) => (
              <li key={i} className="card h-36 animate-pulse bg-slate-100" />
            ))}
          </ul>
        )}

        {data && (
          <>
            {data.matches.length === 0 ? (
              <div className="card mt-6 p-8 text-center text-slate-600">
                No open opportunities fit you right now.{" "}
                <Link href="/profile" className="font-medium text-brand-700 underline">Update your profile</Link> or{" "}
                <Link href="/opportunities" className="font-medium text-brand-700 underline">browse everything</Link>.
              </div>
            ) : (
              <ul className="mt-6 space-y-4">
                {data.matches.map((c) => (
                  <MatchCard key={c.id} c={c} saved={saved.has(c.id)} onSave={() => save(c.id)} />
                ))}
              </ul>
            )}

            {data.hiddenGems.length > 0 && (
              <section className="mt-10">
                <h2 className="flex items-center gap-2 text-lg font-semibold text-slate-900">
                  <Gem className="h-5 w-5 text-violet-600" aria-hidden="true" /> Beyond your keywords
                </h2>
                <p className="mt-1 text-sm text-slate-600">
                  These are close in meaning to what you like, but none of your interest words appear in them, so a keyword search would have missed them.
                </p>
                <ul className="mt-4 space-y-4">
                  {data.hiddenGems.map((c) => (
                    <MatchCard key={c.id} c={c} gem saved={saved.has(c.id)} onSave={() => save(c.id)} />
                  ))}
                </ul>
              </section>
            )}
            <p className="mt-8 text-xs text-slate-500">
              {`${data.total} open opportunities fit your age and avoid list. Opportunities you can't do (wrong age, ended, full, or on your avoid list) are never shown as matches.`}
            </p>
          </>
        )}
      </main>
    </div>
  );
}
