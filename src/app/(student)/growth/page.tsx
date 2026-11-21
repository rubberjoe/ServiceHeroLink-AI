"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Navbar } from "@/components/Navbar";
import { AiBadge } from "@/components/AiBadge";
import { SkillRadar, balanceLabel } from "@/components/SkillRadar";
import { Sparkles, Quote, Compass, FileText, Trash2, Copy, Check } from "lucide-react";
import { CAREER_SKILLS, GOAL_HOURS, SKILL_BLURBS } from "@/lib/skills";
import { EvidenceList, ExperienceBadge, NextStepCard, ReflectionCoach, SkillPortfolio, type EvidenceItem, type NextStepT, type PortfolioRow, CareerRoadmap, type RoadmapT } from "@/components/SkillEvidence";
import { VoiceButton } from "@/components/VoiceButton";
import { YearInReview } from "@/components/YearInReview";

type Evidence = EvidenceItem;
type Reflection = { id: string; text: string; opportunity: string | null; evidence: Evidence[]; source: string; createdAt: string; experienceConfirmed: boolean };
type Data = {
  aiEnabled: boolean;
  goalSkills: string[];
  careerGoal: string;
  skillHours: Record<string, number>;
  totalHours: number;
  balance: number;
  goals: { skill: string; hours: number; reached: boolean; evidence: number }[];
  reflections: Reflection[];
  practiced: { id: string; title: string }[];
  portfolio: PortfolioRow[];
};
type Plan = {
  goal: string;
  skills: string[];
  why: string;
  source: "ai" | "rules";
  discardedAiPlan?: boolean;
  roadmap?: RoadmapT;
  steps: { title: string; detail: string; opportunity: { id: string; title: string; organization: string; city: string | null } }[];
};
type Bullet = { text: string; skill: string };

function Card({ title, icon, children, sub, id, ai }: { title: string; icon?: React.ReactNode; sub?: string; id?: string; ai?: boolean; children: React.ReactNode }) {
  return (
    <section id={id} className={`${ai ? "ai-surface mt-8" : "card mt-6"} scroll-mt-20 p-5`}>
      <h2 className="flex flex-wrap items-center gap-2 text-lg font-semibold text-slate-900">{icon}{title}{ai && <AiBadge />}</h2>
      {sub && <p className="mt-0.5 text-sm text-slate-500">{sub}</p>}
      <div className="mt-4">{children}</div>
    </section>
  );
}

export default function GrowthPage() {
  const [data, setData] = useState<Data | null>(null);
  const [error, setError] = useState("");

  const [goals, setGoals] = useState<string[]>([]);
  const [savingGoals, setSavingGoals] = useState(false);

  const [text, setText] = useState("");
  const [opp, setOpp] = useState("");
  const [posting, setPosting] = useState(false);
  const [fresh, setFresh] = useState<Evidence[] | null>(null);
  const [next, setNext] = useState<NextStepT | null>(null);

  const [career, setCareer] = useState("");
  const [plan, setPlan] = useState<Plan | null>(null);
  const [planning, setPlanning] = useState(false);

  const [bullets, setBullets] = useState<Bullet[] | null>(null);
  const [bulletSource, setBulletSource] = useState<"ai" | "rules">("rules");
  const [drafting, setDrafting] = useState(false);
  const [copied, setCopied] = useState(false);

  const load = () =>
    fetch("/api/student/growth")
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((d: Data) => {
        setData(d);
        setGoals(d.goalSkills);
        setCareer((c) => c || d.careerGoal);
      })
      .catch(() => setError("Sign in with a student account to see your skill growth."));
  useEffect(() => {
    load();
  }, []);

  async function saveGoals(next: string[]) {
    setSavingGoals(true);
    await fetch("/api/profile", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ goalSkills: next }) });
    setSavingGoals(false);
    load();
  }

  async function addReflection() {
    setPosting(true);
    setError("");
    const r = await fetch("/api/student/growth/reflections", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text, opportunityId: opp || null }),
    });
    const d = await r.json().catch(() => ({}));
    setPosting(false);
    if (!r.ok) return setError(d.error || "Couldn't save that reflection.");
    setFresh(d.evidence);
    setNext(d.nextStep ?? null);
    setText("");
    load();
  }

  async function removeReflection(id: string) {
    await fetch(`/api/student/growth/reflections?id=${id}`, { method: "DELETE" });
    load();
  }

  async function buildPlan() {
    setPlanning(true);
    setError("");
    const r = await fetch("/api/student/growth/career", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ goal: career }) });
    const d = await r.json().catch(() => ({}));
    setPlanning(false);
    if (!r.ok) return setError(d.error || "Couldn't build a plan.");
    setPlan(d);
  }

  async function draft() {
    setDrafting(true);
    const d = await fetch("/api/student/growth/resume", { method: "POST" }).then((r) => r.json()).catch(() => null);
    setDrafting(false);
    setBullets(d?.bullets ?? []);
    setBulletSource(d?.source ?? "rules");
  }

  async function copyBullets() {
    try {
      await navigator.clipboard.writeText((bullets ?? []).map((b) => `• ${b.text}`).join("\n"));
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {}
  }

  const goalsChanged = data && (goals.length !== data.goalSkills.length || goals.some((g) => !data.goalSkills.includes(g)));
  const reached = data?.goals.filter((g) => g.reached).length ?? 0;

  return (
    <div className="min-h-screen">
      <Navbar />
      <main className="mx-auto max-w-4xl px-4 py-8 sm:px-6">
        <AiBadge label="AI skill analysis" className="mb-2" />
        <h1 className="text-2xl font-bold text-slate-900 sm:text-3xl">Skill Growth</h1>
        <p className="mt-1 text-slate-600">Other apps track your hours. ServiceHeroLink plans what you learn next.</p>

        {error && <p role="alert" className="mt-4 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-800">{error}</p>}
        {!data && !error && <div className="skeleton mt-6 h-48 w-full" />}

        {data && (
          <>
            <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
              {[
                ["Skill balance", `${data.balance}/100`],
                ["Verified hours", data.totalHours],
                ["Goal skills reached", `${reached}/${data.goals.length || 0}`],
                ["Skill evidence", data.reflections.reduce((n, r) => n + r.evidence.filter((e) => e.status !== "rejected").length, 0)],
              ].map(([label, v]) => (
                <div key={label} className="card p-4">
                  <p className="text-2xl font-bold text-brand-700">{v}</p>
                  <p className="text-sm text-slate-500">{label}</p>
                </div>
              ))}
            </div>

            <Card title="Skills I want to build" sub="Pick 2 or 3. Your matches will favor opportunities that grow these, with less credit for skills you already have lots of hours in.">
              <div className="grid gap-2 sm:grid-cols-2">
                {CAREER_SKILLS.map((s) => {
                  const on = goals.includes(s);
                  return (
                    <button
                      key={s}
                      type="button"
                      aria-pressed={on}
                      disabled={!on && goals.length >= 3}
                      onClick={() => setGoals(on ? goals.filter((g) => g !== s) : [...goals, s])}
                      className={`rounded-xl border px-3 py-2 text-left text-sm transition disabled:opacity-40 ${on ? "border-brand-600 bg-brand-50" : "border-slate-200 bg-white hover:border-slate-300"}`}
                    >
                      <span className="font-medium text-slate-900">{on ? "★ " : ""}{s}</span>
                      <span className="block text-xs text-slate-500">{SKILL_BLURBS[s]}</span>
                    </button>
                  );
                })}
              </div>
              {goalsChanged && (
                <button className="btn-primary mt-3" disabled={savingGoals} onClick={() => saveGoals(goals)}>
                  {savingGoals ? "Saving…" : "Save my goal skills"}
                </button>
              )}
            </Card>

            <Card title="Where your hours went" sub="Verified hours, split across the skills each listing builds.">
              <div className="flex flex-col items-center gap-4 sm:flex-row">
                <SkillRadar hours={data.skillHours} goals={data.goalSkills} />
                <div className="w-full space-y-3 text-sm">
                  <p className="text-slate-700">{balanceLabel(data.balance, data.totalHours)}</p>
                  {data.goals.map((g) => (
                    <div key={g.skill}>
                      <div className="flex justify-between">
                        <span className="font-medium text-slate-800">★ {g.skill} {g.reached && "🏆"}</span>
                        <span className="text-slate-500">{g.hours} / {GOAL_HOURS} h · {g.evidence} evidence</span>
                      </div>
                      <div className="mt-1 h-2 overflow-hidden rounded-full bg-slate-100">
                        <div className="h-full rounded-full bg-brand-600 transition-all duration-700" style={{ width: `${Math.min(100, (g.hours / GOAL_HOURS) * 100)}%` }} />
                      </div>
                    </div>
                  ))}
                  {data.totalHours === 0 && (
                    <p className="text-slate-500">No verified hours yet. <Link href="/opportunities" className="font-medium text-brand-700 underline">Find an opportunity</Link> that builds your goal skills.</p>
                  )}
                </div>
              </div>
            </Card>

            <Card ai title="Reflect on a shift" icon={<Quote className="h-5 w-5 text-violet-600" aria-hidden="true" />} sub="Write 2-3 sentences about what you actually did. We pick out the skills you used and quote the sentence that proves it.">
              <div className="space-y-3">
                <label className="block text-sm">
                  Which opportunity?
                  <select className="input mt-1 block w-full sm:max-w-md" value={opp} onChange={(e) => setOpp(e.target.value)}>
                    <option value="">Not linked to a listing</option>
                    {data.practiced.map((p) => <option key={p.id} value={p.id}>{p.title}</option>)}
                  </select>
                </label>
                <label className="block text-sm">
                  What did you do?
                  <textarea className="input mt-1 block w-full" rows={3} maxLength={1500} value={text} onChange={(e) => setText(e.target.value)}
                    placeholder="e.g. I showed two new volunteers how to sort cans. A lady only spoke Spanish, so I helped her find what she needed." />
                </label>
                <div className="flex items-center gap-2">
                  <VoiceButton onText={(t) => setText((cur) => (cur ? `${cur} ${t}` : t).slice(0, 1500))} disabled={posting} />
                  <span className="text-xs text-slate-500">Or tap the mic and say it.</span>
                </div>
                <ReflectionCoach text={text} />
                <button className="btn-primary" disabled={posting || text.trim().length < 15} onClick={addReflection}>{posting ? "Reading…" : "Save reflection"}</button>
                {fresh && (
                  <div role="status" className="fade-up rounded-lg bg-brand-50 p-3 text-sm text-brand-900">
                    {fresh.length ? `Found ${fresh.length} skill${fresh.length === 1 ? "" : "s"} in your own words. Check them below: tap "Not right" on any that don't fit.` : "We couldn't spot a specific skill in that one. Try describing one thing you did and how."}
                  </div>
                )}
                {next && <NextStepCard step={next} />}
              </div>
              {data.reflections.length > 0 && (
                <ul className="mt-5 space-y-3">
                  {data.reflections.map((r) => (
                    <li key={r.id} className="rounded-lg border border-slate-200 p-3">
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="text-xs text-slate-500">{new Date(r.createdAt).toLocaleDateString()}{r.opportunity ? ` · ${r.opportunity}` : ""}</p>
                          <ExperienceBadge confirmed={r.experienceConfirmed} />
                        </div>
                        <button onClick={() => removeReflection(r.id)} className="text-slate-400 hover:text-red-600" aria-label="Delete reflection"><Trash2 className="h-4 w-4" /></button>
                      </div>
                      {r.evidence.length ? (
                        <EvidenceList
                          reflectionId={r.id}
                          items={r.evidence}
                          onChange={(items) => setData((d) => (d ? { ...d, reflections: d.reflections.map((x) => (x.id === r.id ? { ...x, evidence: items } : x)) } : d))}
                        />
                      ) : (
                        <p className="mt-1 text-sm text-slate-600">{r.text}</p>
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </Card>

            {data.portfolio?.length > 0 && (
              <Card title="My skill portfolio" sub="Everything you've shown for each skill: verified hours and the evidence in your reflections.">
                <SkillPortfolio rows={data.portfolio} />
              </Card>
            )}

            <Card ai id="career" title="AI career roadmap" icon={<Compass className="h-5 w-5 text-violet-600" aria-hidden="true" />} sub="Type a career you're curious about. We pick the 3 skills it needs and build a plan from real listings near you.">
              <div className="flex flex-col gap-2 sm:flex-row">
                <input className="input flex-1" maxLength={200} value={career} onChange={(e) => setCareer(e.target.value)} placeholder="e.g. I want to be a nurse" onKeyDown={(e) => e.key === "Enter" && career.trim().length >= 3 && buildPlan()} />
                <button className="btn-primary" disabled={planning || career.trim().length < 3} onClick={buildPlan}>{planning ? "Planning…" : "Build my plan"}</button>
              </div>
              {planning && <p className="mt-2 text-sm text-slate-500" role="status">Our AI is reading real listings near you. This can take up to a minute.</p>}
              {plan && (
                <div className="mt-4 space-y-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm text-slate-500">Skills for this path:</span>
                    {plan.skills.map((s) => <span key={s} className="rounded-full bg-brand-100 px-2.5 py-0.5 text-sm font-medium text-brand-800">{s}</span>)}
                  </div>
                  <p className="text-sm text-slate-700">{plan.why}</p>
                  {plan.roadmap && <CareerRoadmap r={plan.roadmap} />}
                  {plan.steps.length === 0 ? (
                    <p className="text-sm text-slate-500">No open listings build these skills right now. Check back soon.</p>
                  ) : (
                    <ol className="space-y-2">
                      {plan.steps.map((s) => (
                        <li key={s.opportunity.id} className="rounded-lg border border-slate-200 p-3">
                          <p className="font-medium text-slate-900">{s.title}</p>
                          <p className="text-sm text-slate-600">{s.detail}</p>
                          <Link href={`/opportunities/${s.opportunity.id}`} className="mt-1 inline-block text-sm font-medium text-brand-700 underline">
                            {s.opportunity.title} · {s.opportunity.organization}{s.opportunity.city ? `, ${s.opportunity.city}` : ""}
                          </Link>
                        </li>
                      ))}
                    </ol>
                  )}
                  {plan.skills.some((s) => !data.goalSkills.includes(s)) && (
                    <button className="btn-secondary" onClick={() => saveGoals(plan.skills)}>Make these my goal skills</button>
                  )}
                  <p className="text-xs text-slate-400">
                    {plan.source === "ai" ? "Written by AI using only listings our code found and checked." : plan.discardedAiPlan ? "The AI's plan mentioned a listing we didn't give it, so we threw it out and built this one from your top matches." : "Built from the listings that grow these skills the most for you."}
                  </p>
                </div>
              )}
            </Card>

            <Card ai title="Résumé bullets" icon={<FileText className="h-5 w-5 text-violet-600" aria-hidden="true" />} sub="Drafts from your verified hours and your own reflections. Edit them so they sound like you.">
              <button className="btn-secondary inline-flex items-center gap-1" disabled={drafting} onClick={draft}>
                <Sparkles className="h-4 w-4" aria-hidden="true" /> {drafting ? "Drafting…" : bullets ? "Draft again" : "Draft my bullets"}
              </button>
              {drafting && <p className="mt-2 text-sm text-slate-500" role="status">Writing bullets from your hours. This can take up to a minute.</p>}
              {bullets && bullets.length === 0 && <p className="mt-3 text-sm text-slate-500">You need some verified hours first. Once an organization confirms your hours, come back here.</p>}
              {bullets && bullets.length > 0 && (
                <div className="mt-3 space-y-2">
                  {bullets.map((b, i) => (
                    <textarea key={i} className="input block w-full text-sm" rows={2} value={b.text}
                      onChange={(e) => setBullets(bullets.map((x, j) => (j === i ? { ...x, text: e.target.value } : x)))} aria-label={`Bullet ${i + 1}`} />
                  ))}
                  <div className="flex items-center gap-3">
                    <button className="btn-secondary inline-flex items-center gap-1" onClick={copyBullets}>
                      {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />} {copied ? "Copied" : "Copy all"}
                    </button>
                    <p className="text-xs text-slate-400">Hours are added by our code from your verified record, never by the AI.{bulletSource === "rules" ? " (Basic drafts: AI isn't turned on.)" : ""}</p>
                  </div>
                </div>
              )}
            </Card>

            <YearInReview />

            {!data.aiEnabled && (
              <p className="mt-6 text-center text-xs text-slate-400">AI features are running in basic mode on this site. Everything still works with simpler rules.</p>
            )}
          </>
        )}
      </main>
    </div>
  );
}
