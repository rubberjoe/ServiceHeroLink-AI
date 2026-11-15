"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Navbar } from "@/components/Navbar";
import { Confetti } from "@/components/Confetti";
import { RecordLink } from "@/components/RecordLink";
import { Printer, Share2 } from "lucide-react";
import { SkillRadar, balanceLabel } from "@/components/SkillRadar";
import { GOAL_HOURS } from "@/lib/skills";

type Row = { id: string; date: string; organization: string; opportunity: string; shift: string; hours: number };
type Badge = { name: string; earned: boolean };
type SkillBadge = { name: string; kind: "skill" | "cause"; hours: number; tier: { name: string; emoji: string } | null; next: number | null };
type Thanks = { id: string; organization: string; message: string; createdAt: string };

const GOAL_PRESETS = [
  { label: "Graduation requirement", hours: 40 },
  { label: "Honor society", hours: 20 },
  { label: "Scholarship application", hours: 50 },
  { label: "Personal goal", hours: 100 },
];
type Match = { id: string; title: string; city: string; matchScore?: number | null; organization?: { name: string } };

const LEVELS = [
  { min: 0, name: "Newcomer" },
  { min: 2, name: "Helper" },
  { min: 10, name: "Contributor" },
  { min: 25, name: "Champion" },
  { min: 50, name: "Community Hero" },
];

function useCountUp(target: number) {
  const [v, setV] = useState(0);
  useEffect(() => {
    let raf = 0;
    const t0 = performance.now();
    const tick = (t: number) => {
      const p = Math.min(1, (t - t0) / 900);
      setV(target * (1 - Math.pow(1 - p, 3)));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target]);
  return Math.round(v * 100) / 100;
}

export default function HoursPage() {
  const [items, setItems] = useState<Row[]>([]);
  const [total, setTotal] = useState(0);
  const [ownPlanHours, setOwnPlanHours] = useState(0);
  const [loading, setLoading] = useState(true);
  const [badges, setBadges] = useState<Badge[]>([]);
  const [streak, setStreak] = useState(0);
  const [matches, setMatches] = useState<Match[]>([]);
  const [celebrate, setCelebrate] = useState<string[]>([]);
  const [skillHours, setSkillHours] = useState<Record<string, number>>({});
  const [balanceScore, setBalanceScore] = useState(0);
  const [goalSkills, setGoalSkills] = useState<string[]>([]);
  const shown = useCountUp(total);
  const [goal, setGoal] = useState(40);
  const [goalLabel, setGoalLabel] = useState("");
  const [due, setDue] = useState("");
  const [goalSet, setGoalSet] = useState(false);
  const [goalSaved, setGoalSaved] = useState(false);
  const [perWeek, setPerWeek] = useState(0);
  const [longest, setLongest] = useState(0);
  const [activeThisWeek, setActiveThisWeek] = useState(false);
  const [skills, setSkills] = useState<SkillBadge[]>([]);
  const [thanks, setThanks] = useState<Thanks[]>([]);
  const [hasRecordLink, setHasRecordLink] = useState(false);

  // Goals live on the server, so they follow the student to every device
  async function saveGoal(g: number, d: string, label: string) {
    setGoal(g);
    setDue(d);
    setGoalLabel(label);
    setGoalSet(true);
    setGoalSaved(false);
    const r = await fetch("/api/student/hours", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ hours: g, due: d || null, label }) }).catch(() => null);
    if (r?.ok) setGoalSaved(true);
  }

  useEffect(() => {
    fetch("/api/student/hours")
      .then((r) => r.json())
      .then((d) => {
        setItems(d.items || []);
        setTotal(d.totalHours || 0);
        setOwnPlanHours(d.ownPlanHours || 0);
        setStreak(d.streakWeeks || 0);
        setLongest(d.longestStreak || 0);
        setActiveThisWeek(!!d.activeThisWeek);
        setPerWeek(d.perWeek || 0);
        setSkills(d.skillBadges || []);
        setThanks(d.thankYous || []);
        setHasRecordLink(!!d.hasRecordLink);
        if (d.goal) {
          setGoal(d.goal.hours);
          setDue(d.goal.due || "");
          setGoalLabel(d.goal.label || "");
          setGoalSet(true);
        } else {
          // One-time move of a goal saved by the old browser-only version
          try {
            const old = JSON.parse(localStorage.getItem("vm_goal") || "null");
            if (old?.goal) {
              saveGoal(old.goal, old.due || "", "");
              localStorage.removeItem("vm_goal");
            }
          } catch {}
        }
        setSkillHours(d.skillHours || {});
        setBalanceScore(d.balance || 0);
        setGoalSkills(d.goalSkills || []);
        const b: Badge[] = d.badges || [];
        setBadges(b);
        // Celebrate badges earned since the last visit (the first visit just records a baseline)
        try {
          const earned = b.filter((x) => x.earned).map((x) => x.name);
          const raw = localStorage.getItem("vm_badges");
          if (raw !== null) {
            const fresh = earned.filter((n) => !(JSON.parse(raw) as string[]).includes(n));
            if (fresh.length) setCelebrate(fresh);
          }
          localStorage.setItem("vm_badges", JSON.stringify(earned));
        } catch {}
      })
      .finally(() => setLoading(false));
    fetch("/api/opportunities")
      .then((r) => r.json())
      .then((d) => {
        const list: Match[] = Array.isArray(d) ? d : d.opportunities || [];
        setMatches(list.filter((o) => o.matchScore != null).sort((a, b) => (b.matchScore ?? 0) - (a.matchScore ?? 0)).slice(0, 3));
      })
      .catch(() => {});
  }, []);

  const level = [...LEVELS].reverse().find((l) => total >= l.min) || LEVELS[0];
  const next = LEVELS.find((l) => l.min > total);
  const pct = Math.min(100, (total / goal) * 100);
  const remaining = Math.max(0, Math.round((goal - total) * 100) / 100);
  let pace = remaining === 0 ? "You've hit your goal. Nice work! 🎉" : `${remaining} hours to go.`;
  if (due && remaining > 0) {
    const days = Math.ceil((new Date(`${due}T23:59:59`).getTime() - Date.now()) / 86400000);
    if (days <= 0) pace += " That date has passed. Pick a new one and keep going.";
    else {
      const weeks = Math.max(1, Math.ceil(days / 7));
      const per = Math.round((remaining / weeks) * 10) / 10;
      pace += ` ${weeks} week${weeks === 1 ? "" : "s"} left: about ${per} hour${per === 1 ? "" : "s"} a week gets you there.`;
    }
  }
  // Projection from the student's real pace over the last 8 weeks
  let projection = "";
  if (remaining > 0 && perWeek > 0) {
    const finish = new Date(Date.now() + (remaining / perWeek) * 7 * 86400000);
    const late = due && finish.getTime() > new Date(`${due}T23:59:59`).getTime();
    projection = `At your current pace (${perWeek} hrs/week) you'll reach ${goal} hours around ${finish.toLocaleDateString("en-US", { month: "long", day: "numeric" })}.${late ? " That's after your due date, so try to add a shift soon." : ""}`;
  } else if (remaining > 0 && items.length > 0) {
    projection = "You haven't logged hours in the last 8 weeks. One shift gets your pace going again.";
  }

  async function share() {
    const text = `I've volunteered ${total} verified hours with ServiceHeroLink!`;
    try {
      if (navigator.share) await navigator.share({ title: "My volunteer hours", text, url: window.location.origin });
      else { await navigator.clipboard.writeText(`${text} ${window.location.origin}`); alert("Copied to clipboard!"); }
    } catch {}
  }

  return (
    <div className="min-h-screen">
      {celebrate.length > 0 && <Confetti onDone={() => setCelebrate([])} />}
      <div className="print:hidden"><Navbar /></div>
      <main className="mx-auto max-w-4xl px-4 py-8 sm:px-6">
        {celebrate.length > 0 && (
          <div role="status" className="fade-up mb-4 rounded-xl bg-amber-100 px-4 py-3 text-amber-900 print:hidden">
            🎉 New badge{celebrate.length > 1 ? "s" : ""} earned: <strong>{celebrate.join(", ")}</strong>
          </div>
        )}
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold text-slate-900 sm:text-3xl">My Volunteer Hours</h1>
            <p className="mt-1 text-slate-600">Hours your organizations confirmed: completed shifts and hours they logged for you.</p>
          </div>
          <div className="flex gap-2 print:hidden">
            <button onClick={share} className="btn-secondary inline-flex items-center gap-2"><Share2 className="h-4 w-4" /> Share</button>
            <button onClick={() => window.print()} className="btn-secondary inline-flex items-center gap-2"><Printer className="h-4 w-4" /> Print / Save as PDF</button>
          </div>
        </div>

        <div className="mt-6 rounded-xl border border-slate-200 bg-white p-5">
          <div className="flex flex-wrap items-center gap-5">
            <span className="relative inline-flex h-24 w-24 items-center justify-center">
              <svg viewBox="0 0 36 36" className="h-24 w-24 -rotate-90" aria-hidden="true">
                <circle cx="18" cy="18" r="15.5" fill="none" strokeWidth="3" className="stroke-slate-200" />
                <circle cx="18" cy="18" r="15.5" fill="none" strokeWidth="3" strokeLinecap="round" strokeDasharray={`${pct * 0.974} 100`} className="stroke-brand-600 transition-all duration-700" />
              </svg>
              <span className="absolute text-sm font-bold text-slate-800">{Math.round(pct)}%</span>
            </span>
            <div>
              <p className="text-sm text-slate-500">Total verified hours</p>
              <p className="text-5xl font-bold text-brand-700">{shown}</p>
              <p className="text-xs text-slate-500">of a {goal}-hour goal{goalLabel ? ` (${goalLabel})` : ""}</p>
              {ownPlanHours > 0 && (
                <p className="mt-1 text-xs text-slate-500">
                  {`Plus ${ownPlanHours} ${ownPlanHours === 1 ? "hour" : "hours"} from your own plans (not verified)`}
                </p>
              )}
            </div>
            <div className="ml-auto text-right">
              <p className="text-sm text-slate-500">Level</p>
              <p className="text-xl font-bold text-slate-900">{level.name}</p>
              <p className="text-xs text-slate-500">{next ? `${Math.round((next.min - total) * 100) / 100} more hours to ${next.name}` : "Top level reached!"}</p>
            </div>
          </div>
        </div>

        <section className="mt-4 rounded-xl border border-slate-200 bg-white p-5 print:break-inside-avoid">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <h2 className="font-semibold text-slate-900">Skills your hours built</h2>
              <p className="text-sm text-slate-500">Each shift&apos;s hours are split across the career skills that listing builds.</p>
            </div>
            <div className="text-right">
              <p className="text-sm text-slate-500">Skill balance</p>
              <p className="text-3xl font-bold text-brand-700">{balanceScore}<span className="text-base font-medium text-slate-400">/100</span></p>
            </div>
          </div>
          <div className="mt-2 flex flex-col items-center gap-4 sm:flex-row sm:items-center">
            <SkillRadar hours={skillHours} goals={goalSkills} />
            <div className="w-full space-y-3 text-sm">
              <p className="text-slate-700">{balanceLabel(balanceScore, total)}</p>
              {goalSkills.length > 0 ? (
                goalSkills.map((g) => {
                  const h = skillHours[g] ?? 0;
                  return (
                    <div key={g}>
                      <div className="flex justify-between"><span className="font-medium text-slate-800">★ {g}</span><span className="text-slate-500">{h} / {GOAL_HOURS} h</span></div>
                      <div className="mt-1 h-2 overflow-hidden rounded-full bg-slate-100">
                        <div className="h-full rounded-full bg-brand-600 transition-all duration-700" style={{ width: `${Math.min(100, (h / GOAL_HOURS) * 100)}%` }} />
                      </div>
                    </div>
                  );
                })
              ) : (
                <p className="text-slate-500">
                  <Link href="/profile" className="font-medium text-brand-700 underline">Pick 2–3 skills you want to build</Link> and we&apos;ll track them here.
                </p>
              )}
              <p className="text-xs text-slate-400">Balance is 0 when every hour builds one skill and 100 when hours are spread evenly across all 8.</p>
            </div>
          </div>
        </section>

        <section className="mt-4 rounded-xl border border-slate-200 bg-white p-5 print:hidden">
          <h2 className="font-semibold text-slate-900">Your volunteer requirement</h2>
          <p className="text-sm text-slate-500">Need hours for school, a scholarship, or an honor society? Set it once and we&apos;ll track your pace.</p>
          <div className="mt-3 flex flex-wrap gap-2">
            {GOAL_PRESETS.map((p) => (
              <button key={p.label} type="button" onClick={() => saveGoal(goalLabel === p.label ? goal : p.hours, due, p.label)}
                className={`rounded-full border px-3 py-1 text-sm transition ${goalLabel === p.label ? "border-brand-600 bg-brand-50 text-brand-800" : "border-slate-200 text-slate-600 hover:bg-slate-50"}`}>
                {p.label}
              </button>
            ))}
          </div>
          <div className="mt-3 flex flex-wrap items-end gap-3 text-sm">
            <label>Hours needed
              <input type="number" min={1} max={5000} className="input mt-1 block w-28" value={goal} onChange={(e) => setGoal(Math.max(1, Number(e.target.value) || 1))} onBlur={() => saveGoal(goal, due, goalLabel)} />
            </label>
            <label>Due by
              <input type="date" className="input mt-1 block" value={due} onChange={(e) => saveGoal(goal, e.target.value, goalLabel)} />
            </label>
            {goalSaved && <span className="pb-2 text-xs text-brand-700">Saved ✓</span>}
          </div>
          <p className="mt-3 text-slate-700">{pace}</p>
          {projection && <p className="mt-1 text-sm text-slate-600">📈 {projection}</p>}
          {!goalSet && <p className="mt-1 text-xs text-slate-400">Pick a preset or type your number to save it.</p>}
          {remaining > 0 && matches[0] && (
            <p className="mt-2 text-sm">
              Suggested next shift: <Link href={`/opportunities/${matches[0].id}`} className="font-medium text-brand-700 underline">{matches[0].title}</Link>{" "}
              <span className="text-slate-500">({Math.round(matches[0].matchScore ?? 0)}% match)</span>
            </p>
          )}
        </section>

        <div className="stagger mt-4 flex flex-wrap gap-2 print:hidden">
          {badges.map((b) => (
            <span key={b.name} className={`rounded-full px-3 py-1 text-sm font-medium ${b.earned ? "bg-brand-100 text-brand-800" : "bg-slate-100 text-slate-400"}`}>
              {b.earned ? "🏅" : "🔒"} {b.name}
            </span>
          ))}
          <span className="rounded-full bg-amber-100 px-3 py-1 text-sm font-medium text-amber-800">🔥 {streak}-week streak</span>
          {longest > streak && <span className="rounded-full bg-slate-100 px-3 py-1 text-sm text-slate-600">Best: {longest} weeks</span>}
        </div>
        {streak > 0 && !activeThisWeek && (
          <p className="mt-2 text-sm text-amber-800 print:hidden">Volunteer before Sunday night to keep your {streak}-week streak alive 🔥</p>
        )}

        {skills.length > 0 && (
          <section className="mt-6 print:hidden">
            <h2 className="text-lg font-semibold text-slate-900">Skill &amp; cause badges</h2>
            <p className="text-sm text-slate-500">Verified hours by skill used and cause served. Great for résumés and college applications.</p>
            <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {skills.map((b) => (
                <div key={b.kind + b.name} className={`rounded-xl border p-4 ${b.tier ? "border-brand-200 bg-white" : "border-dashed border-slate-200 bg-slate-50"}`}>
                  <p className="text-xs uppercase tracking-wide text-slate-400">{b.kind === "skill" ? "Skill" : "Cause"}</p>
                  <p className="font-semibold text-slate-900">{b.tier ? `${b.tier.emoji} ` : "🔒 "}{b.name}</p>
                  <p className="text-sm text-slate-600">{b.hours} verified hrs{b.tier ? ` · ${b.tier.name}` : ""}</p>
                  {b.next && <p className="text-xs text-slate-400">{Math.round((b.next - b.hours) * 100) / 100} hrs to the next tier</p>}
                  {b.tier && <Link href={`/certificate?skill=${encodeURIComponent(b.name)}`} className="mt-1 inline-block text-sm font-medium text-brand-700 underline">Get a certificate</Link>}
                </div>
              ))}
            </div>
          </section>
        )}

        {thanks.length > 0 && (
          <section className="mt-6 print:hidden">
            <h2 className="text-lg font-semibold text-slate-900">Thank-you notes 💌</h2>
            <div className="mt-2 grid gap-3 sm:grid-cols-2">
              {thanks.map((t) => (
                <figure key={t.id} className="rounded-xl border border-amber-200 bg-amber-50 p-4">
                  <blockquote className="text-slate-800">&ldquo;{t.message}&rdquo;</blockquote>
                  <figcaption className="mt-2 text-sm text-slate-500">— {t.organization}, {new Date(t.createdAt).toLocaleDateString()}</figcaption>
                </figure>
              ))}
            </div>
          </section>
        )}

        <div className="mt-6 print:hidden"><RecordLink initial={hasRecordLink} /></div>
        <div className="mt-3 flex gap-4 text-sm print:hidden">
          <Link className="font-medium text-brand-700 underline" href="/certificate">Make a certificate</Link>
          <Link className="font-medium text-brand-700 underline" href="/recap">My year in service</Link>
          <Link className="font-medium text-brand-700 underline" href="/growth">Track the skills you&apos;re building</Link>
          <a className="font-medium text-brand-700 underline" href="/api/student/calendar">Add upcoming shifts to my calendar (.ics)</a>
        </div>

        {matches.length > 0 && (
          <section className="mt-8 print:hidden">
            <h2 className="text-lg font-semibold text-slate-900">Your next step</h2>
            <div className="mt-2 grid gap-3 sm:grid-cols-3">
              {matches.map((m) => (
                <Link key={m.id} href={`/opportunities/${m.id}`} className="card p-4 transition duration-200 hover:-translate-y-0.5 hover:shadow-md">
                  <p className="text-sm font-bold text-brand-700">{Math.round(m.matchScore ?? 0)}% match</p>
                  <p className="mt-1 font-medium text-slate-900">{m.title}</p>
                  <p className="text-sm text-slate-500">{m.organization?.name} · {m.city}</p>
                </Link>
              ))}
            </div>
          </section>
        )}

        <div className="mt-6 overflow-x-auto rounded-xl border border-slate-200 bg-white">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 text-slate-500">
              <tr><th className="p-3">Date</th><th className="p-3">Organization</th><th className="p-3">Opportunity</th><th className="p-3 text-right">Hours</th></tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td className="p-4" colSpan={4}><div className="skeleton h-5 w-full" /></td></tr>
              ) : items.length === 0 ? (
                <tr><td className="p-4 text-slate-500" colSpan={4}>No completed shifts yet. Scan a check-in code at your next shift to start earning hours.</td></tr>
              ) : (
                items.map((i) => (
                  <tr key={i.id} className="border-b border-slate-100 last:border-0">
                    <td className="p-3">{new Date(i.date).toLocaleDateString("en-US", { timeZone: "UTC" })}</td>
                    <td className="p-3">{i.organization}</td>
                    <td className="p-3">{i.opportunity} — {i.shift}</td>
                    <td className="p-3 text-right font-medium">{i.hours}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </main>
    </div>
  );
}
