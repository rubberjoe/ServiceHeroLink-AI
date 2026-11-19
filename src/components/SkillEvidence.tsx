"use client";

import { useState } from "react";
import Link from "next/link";
import { Check, X, Undo2, ShieldCheck, User, HelpCircle, Lightbulb, Loader2, ArrowRight } from "lucide-react";

export type EvidenceItem = {
  skill: string;
  quote: string;
  confidence: number;
  explanation: string;
  confidenceWhy: string;
  kind: "stated" | "overlooked";
  by: "ai" | "keywords";
  status: "suggested" | "accepted" | "rejected";
};

/** "Self-reported" vs "experience confirmed by the organization". A skill is never called verified. */
export function ExperienceBadge({ confirmed }: { confirmed: boolean }) {
  return confirmed ? (
    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-medium text-emerald-800" title="The organization marked this shift completed. The skills below are still your own account.">
      <ShieldCheck className="h-3 w-3" aria-hidden="true" /> Experience confirmed by the organization
    </span>
  ) : (
    <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-700" title="Based only on what you wrote.">
      <User className="h-3 w-3" aria-hidden="true" /> Self-reported
    </span>
  );
}

/** One reflection's skills: quote, why, confidence (and how it was set), and the student's say. */
export function EvidenceList({ reflectionId, items, onChange }: { reflectionId: string; items: EvidenceItem[]; onChange: (items: EvidenceItem[]) => void }) {
  const [open, setOpen] = useState<number | null>(null);
  const [busy, setBusy] = useState<number | null>(null);

  async function set(index: number, status: EvidenceItem["status"]) {
    setBusy(index);
    const r = await fetch("/api/student/growth/reflections", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id: reflectionId, index, status }) });
    const d = await r.json().catch(() => ({}));
    setBusy(null);
    if (r.ok) onChange(d.evidence);
  }

  return (
    <ul className="mt-2 space-y-2">
      {items.map((e, i) => (
        <li key={`${e.skill}-${i}`} className={`rounded-lg border p-2.5 text-sm ${e.status === "rejected" ? "border-slate-200 bg-slate-50 opacity-60" : "border-brand-100 bg-white"}`}>
          <div className="flex flex-wrap items-center gap-2">
            <span className={`font-semibold ${e.status === "rejected" ? "text-slate-500 line-through" : "text-brand-700"}`}>{e.kind === "overlooked" ? `You may have overlooked: ${e.skill}` : `Practiced ${e.skill}`}</span>
            <span className="inline-flex items-center gap-1 text-xs text-slate-500" aria-label={`Confidence ${Math.round(e.confidence * 100)} percent`}>
              <span className="h-1.5 w-12 overflow-hidden rounded-full bg-slate-200" aria-hidden="true">
                <span className="block h-full rounded-full bg-brand-500" style={{ width: `${Math.round(e.confidence * 100)}%` }} />
              </span>
              {`${Math.round(e.confidence * 100)}%`}
            </span>
            {e.status === "accepted" && <span className="text-xs font-medium text-emerald-700">You confirmed this</span>}
            {e.status === "rejected" && <span className="text-xs font-medium text-slate-500">You said this isn&apos;t right</span>}
          </div>
          <q className="mt-1 block italic text-slate-700">{e.quote}</q>
          {e.explanation && <p className="mt-1 text-xs text-slate-600">{e.explanation}</p>}
          <div className="mt-1.5 flex flex-wrap items-center gap-3">
            <button type="button" className="inline-flex items-center gap-1 text-xs text-slate-500 hover:text-slate-700" onClick={() => setOpen(open === i ? null : i)} aria-expanded={open === i}>
              <HelpCircle className="h-3.5 w-3.5" aria-hidden="true" /> How was this decided?
            </button>
            {e.status !== "accepted" && e.status !== "rejected" && (
              <>
                <button type="button" disabled={busy === i} onClick={() => set(i, "accepted")} className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700 hover:underline">
                  <Check className="h-3.5 w-3.5" aria-hidden="true" /> That&apos;s right
                </button>
                <button type="button" disabled={busy === i} onClick={() => set(i, "rejected")} className="inline-flex items-center gap-1 text-xs font-medium text-rose-700 hover:underline">
                  <X className="h-3.5 w-3.5" aria-hidden="true" /> Not right
                </button>
              </>
            )}
            {e.status !== "suggested" && (
              <button type="button" disabled={busy === i} onClick={() => set(i, "suggested")} className="inline-flex items-center gap-1 text-xs text-slate-500 hover:underline">
                <Undo2 className="h-3.5 w-3.5" aria-hidden="true" /> Undo
              </button>
            )}
          </div>
          {open === i && (
            <div className="mt-2 rounded-md bg-slate-50 p-2 text-xs text-slate-600">
              <p>{e.by === "ai" ? "The AI read your reflection and copied these exact words as evidence. Our code checked that the quote is really in what you wrote." : "Found by keyword rules (the AI was off)."}</p>
              <p className="mt-1">{`Confidence: ${e.confidenceWhy}.`}</p>
              <p className="mt-1">This is your own account of what you did, not an independent check of the skill. If it&apos;s wrong, tap &ldquo;Not right&rdquo; and it won&apos;t count.</p>
            </div>
          )}
        </li>
      ))}
    </ul>
  );
}

/** Asks follow-up questions to make a reflection more specific. It never writes it for you. */
export function ReflectionCoach({ text }: { text: string }) {
  const [busy, setBusy] = useState(false);
  const [advice, setAdvice] = useState<{ questions: string[]; tips: string[]; source: string } | null>(null);
  const [err, setErr] = useState("");
  async function go() {
    setBusy(true);
    setErr("");
    const r = await fetch("/api/student/growth/reflections/coach", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ text }) });
    const d = await r.json().catch(() => ({}));
    setBusy(false);
    if (r.ok) setAdvice(d);
    else setErr(d.error || "Couldn't get coaching right now.");
  }
  return (
    <div>
      <button type="button" onClick={go} disabled={busy || text.trim().length < 10} className="inline-flex items-center gap-1.5 text-sm font-medium text-violet-700 hover:underline disabled:opacity-50">
        {busy ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : <Lightbulb className="h-4 w-4" aria-hidden="true" />}
        {busy ? "Thinking…" : "Coach me before I save"}
      </button>
      {err && <p className="mt-1 text-sm text-rose-700">{err}</p>}
      {advice && (advice.questions.length > 0 || advice.tips.length > 0) && (
        <div role="status" className="mt-2 rounded-lg border border-violet-200 bg-violet-50 p-3 text-sm text-violet-950">
          {advice.questions.length > 0 && (
            <>
              <p className="font-medium">Think about:</p>
              <ul className="mt-1 list-disc pl-5">
                {advice.questions.map((q) => (
                  <li key={q}>{q}</li>
                ))}
              </ul>
            </>
          )}
          {advice.tips.length > 0 && <p className="mt-2">{advice.tips.join(" ")}</p>}
          <p className="mt-2 text-xs text-violet-800">Only add what really happened. The coach asks questions; it doesn&apos;t write your reflection.</p>
        </div>
      )}
    </div>
  );
}

export type NextStepT = { id: string; title: string; organization: string; score: number; skill: string | null; why: string };

export function NextStepCard({ step }: { step: NextStepT }) {
  return (
    <Link href={`/opportunities/${step.id}`} className="mt-3 flex items-center gap-3 rounded-xl border border-brand-200 bg-brand-50/60 p-3 transition hover:border-brand-400">
      <div className="min-w-0 flex-1">
        <p className="text-xs font-medium uppercase tracking-wide text-brand-700">Your next step</p>
        <p className="font-semibold text-slate-900">{step.title}</p>
        <p className="text-sm text-slate-600">{`${step.organization} · ${step.why}`}</p>
      </div>
      <ArrowRight className="h-5 w-5 shrink-0 text-brand-700" aria-hidden="true" />
    </Link>
  );
}

export type PortfolioRow = { skill: string; verifiedHours: number; evidence: number; confirmedExperience: number; selfReported: number; latestQuote: string | null; goal: boolean; limited: boolean };

/** All 8 skills: verified hours, reflection evidence (and how much is from confirmed experience). */
export function SkillPortfolio({ rows }: { rows: PortfolioRow[] }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left text-sm">
        <thead className="border-b border-slate-200 text-xs text-slate-500">
          <tr>
            <th className="p-2">Skill</th>
            <th className="p-2 text-right">Verified hours</th>
            <th className="p-2 text-right">Reflection evidence</th>
            <th className="p-2">Latest evidence</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.skill} className="border-b border-slate-100 align-top last:border-0">
              <td className="p-2 font-medium text-slate-900">
                {r.goal ? "★ " : ""}
                {r.skill}
                {r.limited && <span className="ml-1.5 rounded-full bg-amber-50 px-1.5 py-0.5 text-[10px] font-medium text-amber-800">Limited evidence</span>}
              </td>
              <td className="p-2 text-right">{r.verifiedHours}</td>
              <td className="p-2 text-right">
                {r.evidence}
                {r.evidence > 0 && <span className="block text-[11px] text-slate-500">{`${r.confirmedExperience} confirmed · ${r.selfReported} self-reported`}</span>}
              </td>
              <td className="max-w-xs p-2 text-xs italic text-slate-600">{r.latestQuote ? `“${r.latestQuote}”` : "–"}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="mt-2 text-xs text-slate-500">
        Verified hours come from shifts an organization marked completed. Reflection evidence is your own account; &ldquo;confirmed&rdquo; means the organization confirmed you were there, not that it checked the skill.
      </p>
    </div>
  );
}

export type RoadmapT = {
  current: { skill: string; verifiedHours: number; evidence: number; status: "strong" | "some" | "gap" }[];
  goals: { skill: string; hoursToGo: number; evidenceToGo: number; text: string }[];
  actions: { kind: "volunteer" | "reflect"; text: string; opportunityId?: string; skill: string | null }[];
  gaps: string[];
  progress: number;
};

const STATUS_STYLE = { strong: "bg-emerald-50 text-emerald-800", some: "bg-sky-50 text-sky-800", gap: "bg-amber-50 text-amber-800" } as const;
const STATUS_LABEL = { strong: "Strong", some: "Started", gap: "Skill gap" } as const;

/** Current position → development goals → recommended actions, all from the student's own records. */
export function CareerRoadmap({ r }: { r: RoadmapT }) {
  return (
    <div className="rounded-xl border border-slate-200 p-4">
      <div className="flex items-center justify-between gap-3">
        <p className="font-semibold text-slate-900">Your roadmap</p>
        <span className="text-xs text-slate-500">{`${r.progress}% of the way on these skills`}</span>
      </div>
      <div className="mt-1 h-2 overflow-hidden rounded-full bg-slate-100" role="progressbar" aria-valuenow={r.progress} aria-valuemin={0} aria-valuemax={100} aria-label="Roadmap progress">
        <div className="h-full rounded-full bg-brand-500" style={{ width: `${r.progress}%` }} />
      </div>
      <ol className="mt-4 grid gap-3 md:grid-cols-3">
        <li className="rounded-lg bg-slate-50 p-3">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">1 · Current position</p>
          <ul className="mt-2 space-y-1.5 text-sm">
            {r.current.map((c) => (
              <li key={c.skill} className="flex flex-wrap items-center justify-between gap-1">
                <span className="text-slate-800">{c.skill}</span>
                <span className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${STATUS_STYLE[c.status]}`}>{STATUS_LABEL[c.status]}</span>
                <span className="w-full text-xs text-slate-500">{`${c.verifiedHours} verified h · ${c.evidence} reflection ${c.evidence === 1 ? "example" : "examples"}`}</span>
              </li>
            ))}
          </ul>
        </li>
        <li className="rounded-lg bg-slate-50 p-3">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">2 · Development goals</p>
          {r.goals.length ? (
            <ul className="mt-2 list-disc space-y-1 pl-4 text-sm text-slate-700">
              {r.goals.map((g) => (
                <li key={g.skill}>{g.text}</li>
              ))}
            </ul>
          ) : (
            <p className="mt-2 text-sm text-slate-700">You&apos;ve shown all three skills. Keep going and reflect on new challenges.</p>
          )}
        </li>
        <li className="rounded-lg bg-slate-50 p-3">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">3 · Recommended actions</p>
          <ul className="mt-2 space-y-1.5 text-sm">
            {r.actions.map((a, i) => (
              <li key={i}>
                {a.opportunityId ? (
                  <Link href={`/opportunities/${a.opportunityId}`} className="font-medium text-brand-700 underline">
                    {a.text}
                  </Link>
                ) : (
                  <span className="text-slate-700">{a.text}</span>
                )}
                {a.skill && <span className="block text-xs text-slate-500">{`Builds ${a.skill}`}</span>}
              </li>
            ))}
          </ul>
        </li>
      </ol>
      <p className="mt-3 text-xs text-slate-500">Hours and examples come from your records, not from the AI. A skill is &ldquo;strong&rdquo; at 10 verified hours and 2 reflection examples.</p>
    </div>
  );
}
