"use client";

import { useState } from "react";
import { Sparkles } from "lucide-react";
import { useRouter } from "next/navigation";
import { Navbar } from "@/components/Navbar";
import { AiBadge } from "@/components/AiBadge";
import { useT } from "@/lib/i18n";
import { CAUSES, DAYS } from "@/lib/causes";
import { CAREER_SKILLS, SKILL_BLURBS } from "@/lib/skills";
import { VoiceButton } from "@/components/VoiceButton";

type Extras = { age: number | null; zipCode: string | null; skills: string[]; times: string[] };

export default function QuickStart() {
  const router = useRouter();
  const { t } = useT();
  const [interests, setInterests] = useState<string[]>([]);
  const [days, setDays] = useState<string[]>([]);
  const [travel, setTravel] = useState(15);
  const [goals, setGoals] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);
  const [about, setAbout] = useState("");
  const [reading, setReading] = useState(false);
  const [aiNote, setAiNote] = useState("");
  const [extras, setExtras] = useState<Extras | null>(null);
  const toggle = (list: string[], set: (v: string[]) => void, v: string) => set(list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);
  const chip = (on: boolean) => `rounded-full border px-4 py-2 text-sm font-medium transition active:scale-95 disabled:cursor-not-allowed disabled:opacity-40 ${on ? "border-brand-600 bg-brand-600 text-white" : "border-slate-300 bg-white text-slate-700"}`;

  async function save() {
    setSaving(true);
    await fetch("/api/student/quickstart", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ interests, days, travel, goalSkills: goals, about, ...(extras ?? {}) }) });
    router.push("/discover");
  }

  async function readAbout() {
    setReading(true);
    setAiNote("");
    try {
      const r = await fetch("/api/student/ai-profile", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ text: about }) });
      const d = await r.json();
      if (!r.ok) { setAiNote(d.error || t("msg_err")); return; }
      if (d.interests.length) setInterests(d.interests);
      if (d.days.length) setDays(d.days);
      if (d.travel) setTravel(d.travel);
      if (d.goalSkills?.length) setGoals(d.goalSkills);
      setExtras({ age: d.age, zipCode: d.zipCode, skills: d.skills, times: d.times });
      setAiNote(d.summary);
    } catch {
      setAiNote(t("msg_err"));
    } finally {
      setReading(false);
    }
  }
  // The reader can pick causes that have no chip below; show those too so the student can see and remove them.
  const causeChips = CAUSES.concat(interests.filter((i) => !CAUSES.includes(i)));
  const picked = extras ? [
    extras.age ? t("ai_age", { n: extras.age }) : "",
    extras.zipCode ? t("ai_zip", { z: extras.zipCode }) : "",
    ...extras.skills,
    ...extras.times,
  ].filter(Boolean) : [];

  return (
    <div className="min-h-screen">
      <Navbar />
      <main className="mx-auto max-w-2xl px-4 py-8">
        <AiBadge label="AI profile builder" className="mb-2" />
        <h1 className="text-2xl font-bold text-slate-900">{t("qs_title")}</h1>
        <p className="mt-1 text-slate-600">{t("qs_sub")}</p>
        <section className="mt-6 rounded-2xl border border-brand-200 bg-gradient-to-br from-brand-50 to-white p-4">
          <label htmlFor="about" className="flex items-center gap-2 font-semibold text-slate-900">
            <Sparkles className="h-4 w-4 text-brand-600" aria-hidden="true" /> {t("ai_title")}
          </label>
          <textarea id="about" rows={3} maxLength={800} className="input mt-2 w-full resize-none" placeholder={t("ai_ph")} value={about} onChange={(e) => setAbout(e.target.value)} />
          <div className="mt-2 flex items-center gap-2">
            <button className="btn-primary" disabled={reading || about.trim().length < 8} onClick={readAbout}>{reading ? t("ai_busy") : t("ai_go")}</button>
            <VoiceButton onText={(v) => setAbout((cur) => (cur ? `${cur} ${v}` : v).slice(0, 800))} disabled={reading} />
          </div>
          {aiNote && (
            <div role="status" className="fade-up mt-3 text-sm text-slate-700">
              <p>{aiNote}</p>
              {picked.length > 0 && (
                <p className="mt-2 flex flex-wrap items-center gap-1.5">
                  <span className="text-slate-500">{t("ai_also")}</span>
                  {picked.map((x) => <span key={x} className="rounded-full bg-white px-2.5 py-0.5 text-xs font-medium text-brand-800 ring-1 ring-brand-200">{x}</span>)}
                </p>
              )}
              {extras && <p className="mt-2 text-xs text-slate-500">{t("ai_check")}</p>}
            </div>
          )}
        </section>
        <h2 className="mt-6 font-semibold">{t("qs_1")}</h2>
        <div className="mt-2 flex flex-wrap gap-2">{causeChips.map((c) => <button key={c} className={chip(interests.includes(c))} aria-pressed={interests.includes(c)} onClick={() => toggle(interests, setInterests, c)}>{t("c_" + c) === "c_" + c ? c : t("c_" + c)}</button>)}</div>
        <h2 className="mt-6 font-semibold">{t("qs_2")}</h2>
        <div className="mt-2 flex flex-wrap gap-2">{DAYS.map((d) => <button key={d} className={chip(days.includes(d))} aria-pressed={days.includes(d)} onClick={() => toggle(days, setDays, d)}>{t("d_" + d)}</button>)}</div>
        <h2 className="mt-6 font-semibold">{t("qs_3")} <span className="text-brand-700">{travel} {t("miles")}</span></h2>
        <input type="range" min={2} max={50} value={travel} onChange={(e) => setTravel(+e.target.value)} className="mt-2 w-full" aria-label={t("qs_3")} />
        <h2 className="mt-6 font-semibold">{t("qs_4")}</h2>
        <p className="text-sm text-slate-500">{t("qs_4_sub")}</p>
        <div className="mt-2 flex flex-wrap gap-2">
          {CAREER_SKILLS.map((s) => {
            const on = goals.includes(s);
            return (
              <button key={s} title={SKILL_BLURBS[s]} className={chip(on)} aria-pressed={on} disabled={!on && goals.length >= 3}
                onClick={() => toggle(goals, setGoals, s)}>{t("sk_" + s)}</button>
            );
          })}
        </div>
        <button className="btn-primary mt-8" disabled={saving || interests.length === 0} onClick={save}>{saving ? t("saving") : t("show_matches")}</button>
      </main>
    </div>
  );
}
