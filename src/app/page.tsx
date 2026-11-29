import Link from "next/link";
import { Navbar } from "@/components/Navbar";
import { HeroStats } from "@/components/HeroStats";
import { InstallButton } from "@/components/InstallButton";
import { DemoButtons } from "@/components/DemoButtons";
import { Reveal } from "@/components/Reveal";
import { AiBadge } from "@/components/AiBadge";
import { VoiceDemo } from "@/components/VoiceDemo";
import { prisma } from "@/lib/prisma";
import { providerChain } from "@/lib/ai";
import { AI_FEATURES, type AiFeature } from "@/lib/ai-features";
import {
  ArrowRight, Sparkles, Bot, Mic, ShieldCheck, Scale, Lock, UserCheck,
  FlaskConical, Quote, Ban, Layers, Clock, Map as MapIcon, BookOpen, Building2, CheckCircle2, Search,
} from "lucide-react";

export const dynamic = "force-dynamic";

/* eslint-disable @typescript-eslint/no-explicit-any */
async function report(key: string): Promise<any | null> {
  try {
    const row = await prisma.appSetting.findUnique({ where: { key } });
    const v = row ? JSON.parse(row.value) : null;
    return key === "featureEvalReport" ? (v?.status === "done" ? v.report : null) : v;
  } catch {
    return null;
  }
}

const NAME: Record<string, string> = { claude: "Claude", gemini: "Gemini", openai: "OpenAI" };
const pct = (x: number) => `${Math.round(x * 100)}%`;

const VOICE_PLACES = [
  "Ask ServiceHero AI anything, hands-free",
  "Search for opportunities in your own words",
  "Describe yourself to build your profile",
  "Reflect on a shift to earn skill evidence",
  "Answer application questions",
  "Organizations: describe a listing or a thank-you",
];

const GUARDRAILS = [
  { icon: Ban, title: "Hard rules live in code", body: "Age limits, your avoid list and full listings are enforced by our code. The AI can't override them." },
  { icon: Layers, title: "Grounded, never invented", body: "Every listing the AI mentions comes from the database. A plan that names anything else is thrown out." },
  { icon: Quote, title: "Proof checked word for word", body: "A skill is only kept if the AI quotes your real words; a rewrite is rejected if it adds a number you didn't write." },
  { icon: UserCheck, title: "People stay in control", body: "The AI suggests; you confirm. Students accept or reject skills; organizations approve tags and messages." },
  { icon: Lock, title: "Private by design", body: "Names, emails, phones and ZIP codes are removed before text reaches an AI. Chats and recordings aren't stored. Memory is off unless you turn it on." },
  { icon: Scale, title: "Tested for fairness", body: "Matching is name-blind and applicant checks are name- and school-blind, and we test that swapping names changes nothing." },
];

const ALSO = [
  { icon: Clock, title: "My Service: hours, shifts, certificates", href: "/service" },
  { icon: MapIcon, title: "Map view on Find", href: "/opportunities?view=map" },
  { icon: Building2, title: "Organization pages", href: "/organizations" },
  { icon: BookOpen, title: "Student stories", href: "/stories" },
];

function FeatureCard({ f }: { f: AiFeature }) {
  return (
    <Link href={f.href} className="ai-surface group flex h-full flex-col p-5 transition duration-200 hover:-translate-y-1">
      <div className="flex flex-wrap items-center gap-1.5">
        {f.kind.map((k) => (
          <span key={k} className="rounded-full bg-violet-50 px-2 py-0.5 text-[11px] font-semibold text-violet-700">{k}</span>
        ))}
      </div>
      <h3 className="mt-3 flex items-center gap-1.5 text-lg font-bold text-slate-900">
        <Sparkles className="h-4 w-4 text-violet-600" aria-hidden="true" />
        {f.name}
      </h3>
      <p className="mt-1.5 text-sm text-slate-700">{f.does}</p>
      <p className="mt-2 text-xs text-slate-500"><span className="font-semibold text-slate-700">How: </span>{f.how}</p>
      <p className="mt-2 flex-1 text-xs text-emerald-800"><ShieldCheck className="mr-1 inline h-3.5 w-3.5" aria-hidden="true" />{f.guardrail}</p>
      <span className="mt-3 inline-flex items-center gap-1 text-sm font-semibold text-violet-700">Try it <ArrowRight className="h-3.5 w-3.5 transition group-hover:translate-x-1" aria-hidden="true" /></span>
    </Link>
  );
}

export default async function HomePage() {
  const [ev, fe] = await Promise.all([report("aiEvalReport"), report("featureEvalReport")]);
  const chain = providerChain().map((p) => NAME[p]);
  const students = AI_FEATURES.filter((f) => f.who !== "organization");
  const orgs = AI_FEATURES.filter((f) => f.who === "organization");
  const safety = ev?.hero?.safetyChecks as { pass: boolean }[] | undefined;

  return (
    <div className="min-h-screen">
      <Navbar />

      {/* ── Hero: AI first ─────────────────────────────────────────────────── */}
      <section className="relative overflow-hidden bg-gradient-to-br from-[#1e1048] via-[#2a0f5c] to-[#0b2447] text-white">
        <div className="blob left-[-6rem] top-10 h-80 w-80 bg-violet-500" aria-hidden="true" />
        <div className="blob bottom-[-4rem] right-1/3 h-72 w-72 bg-fuchsia-500 [animation-delay:-5s]" aria-hidden="true" />
        <div className="blob right-[-4rem] top-[-4rem] h-80 w-80 bg-sky-400 [animation-delay:-10s]" aria-hidden="true" />
        <div className="relative mx-auto grid max-w-7xl items-center gap-10 px-4 py-14 sm:px-6 sm:py-20 lg:grid-cols-[1.1fr_1fr] lg:px-8">
          <div>
            <div className="fade-up mb-5 inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1 text-sm backdrop-blur">
              <Sparkles className="ai-pulse h-4 w-4 text-fuchsia-200" aria-hidden="true" />
              An AI platform for student volunteering
            </div>
            <h1 className="fade-up text-4xl font-extrabold tracking-tight sm:text-5xl lg:text-6xl">
              Volunteering, <span className="ai-text-light">matched, coached and explained by AI</span>
            </h1>
            <p className="fade-up mt-6 max-w-2xl text-lg text-violet-100 [animation-delay:0.3s]">
              ServiceHeroLink uses AI to find opportunities that fit each student, turn what they did into proof of real career skills, and plan
              the next step toward the career they want, while helping nonprofits recruit the volunteers they need. Every AI answer is grounded
              in real data and shows its reasoning.
            </p>
            <div className="fade-up mt-8 flex flex-col gap-3 [animation-delay:0.5s] sm:flex-row sm:flex-wrap">
              <Link href="/hero" className="ai-btn px-6 py-3 text-base">
                <Mic className="h-5 w-5" aria-hidden="true" /> Talk to ServiceHero AI
              </Link>
              <DemoButtons variant="hero" />
              <Link href="/how-our-ai-works" className="inline-flex items-center justify-center gap-2 rounded-lg border border-white/30 bg-white/10 px-6 py-3 text-base font-semibold text-white backdrop-blur transition hover:bg-white/20">
                How our AI works <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
            <a href="#voice" className="fade-up mt-5 inline-flex items-center gap-2 rounded-full bg-white/10 px-4 py-2 text-sm font-medium text-white ring-1 ring-white/20 backdrop-blur [animation-delay:0.55s] hover:bg-white/20">
              <Mic className="ai-pulse h-4 w-4 text-fuchsia-200" aria-hidden="true" /> No typing needed: just talk to it, in English or Spanish
            </a>
            <p className="fade-up mt-4 text-sm text-violet-200/80 [animation-delay:0.6s]">
              {`Runs on ${chain.length ? chain.join(" → ") : "Claude → Gemini → OpenAI"} with automatic backup, plus our own on-server meaning model and machine-learning forecasts.`}
            </p>
          </div>

          {/* Example of ServiceHero AI at work (labeled as an example) */}
          <div className="fade-up [animation-delay:0.4s]" aria-label="Example ServiceHero AI conversation">
            <div className="ai-glow rounded-2xl bg-white p-5 text-slate-900">
              <div className="flex items-center justify-between">
                <p className="flex items-center gap-2 font-semibold"><Bot className="h-5 w-5 text-violet-600" aria-hidden="true" /> ServiceHero AI</p>
                <span className="text-[11px] font-medium uppercase tracking-wide text-slate-400">Example</span>
              </div>
              <p className="mt-4 ml-auto w-fit max-w-[85%] rounded-2xl rounded-tr-sm bg-violet-600 px-3 py-2 text-sm text-white">
                <span className="mb-0.5 flex items-center gap-1 text-[11px] font-medium text-white/80"><Mic className="h-3 w-3" aria-hidden="true" /> You said</span>
                I want to be a vet. Anything this Saturday?
              </p>
              <ul className="mt-3 space-y-1 text-xs text-slate-500">
                <li className="flex items-center gap-1.5"><CheckCircle2 className="h-3.5 w-3.5 text-violet-500" aria-hidden="true" /> Planned a career path: Animals, Healthcare</li>
                <li className="flex items-center gap-1.5"><CheckCircle2 className="h-3.5 w-3.5 text-violet-500" aria-hidden="true" /> Searched opportunities (Saturday, your age, your range)</li>
                <li className="flex items-center gap-1.5"><CheckCircle2 className="h-3.5 w-3.5 text-violet-500" aria-hidden="true" /> Checked your skill gaps</li>
              </ul>
              <p className="mt-3 rounded-2xl rounded-tl-sm bg-slate-100 px-3 py-2 text-sm">
                A shelter dog-walking shift Saturday at 9 fits you and builds <b>Professionalism</b>, your weakest goal skill so far. Want me to draft your application?
              </p>
              <div className="mt-3 rounded-xl border border-slate-200 p-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-sm font-semibold">Shelter Dog Walking</p>
                    <p className="text-xs text-slate-500">Sat 9:00 · 3.1 mi · ages 14+</p>
                  </div>
                  <span className="ai-chip">91% match</span>
                </div>
                <div className="mt-2 grid grid-cols-3 gap-1 text-[10px] text-slate-500">
                  {["Meaning", "Schedule", "Skill growth"].map((k, i) => (
                    <div key={k}>
                      <div className="h-1.5 overflow-hidden rounded-full bg-slate-100"><div className="h-full rounded-full bg-gradient-to-r from-violet-500 to-sky-400" style={{ width: `${[94, 100, 78][i]}%` }} /></div>
                      {k}
                    </div>
                  ))}
                </div>
              </div>
              <div className="mt-3 flex gap-2">
                <span className="rounded-full bg-violet-50 px-3 py-1 text-xs font-medium text-violet-700">Confirm: draft application</span>
                <span className="rounded-full bg-slate-100 px-3 py-1 text-xs text-slate-600">Not now</span>
              </div>
            </div>
          </div>
        </div>

        {/* Measured, not claimed */}
        <div className="relative mx-auto max-w-7xl px-4 pb-12 sm:px-6 lg:px-8">
          <dl className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {[
              ev && { k: "AI matching accuracy", v: pct(ev.matching.precisionAt5.hybrid), d: `of top-5 matches relevant, vs ${pct(ev.matching.precisionAt5.keyword)} for keyword search and ${pct(ev.matching.precisionAt5.randomExpected)} by chance` },
              ev?.fairness && { k: "Name bias", v: `${ev.fairness.meanScoreChange} pts`, d: `average score change when we swapped in ${ev.fairness.nameVariants} different names` },
              safety && { k: "Agent safety checks", v: `${safety.filter((c) => c.pass).length}/${safety.length}`, d: "permission, data-access and tool-misuse tests passed by ServiceHero AI" },
              { k: "AI features", v: String(AI_FEATURES.length), d: "for students and nonprofits, each with a rule our code enforces" },
            ]
              .filter(Boolean)
              .map((s) => s as { k: string; v: string; d: string })
              .map((s) => (
                <div key={s.k} className="rounded-xl border border-white/15 bg-white/5 p-4 backdrop-blur">
                  <dt className="text-xs font-semibold uppercase tracking-wide text-violet-200">{s.k}</dt>
                  <dd className="mt-1 text-3xl font-extrabold">{s.v}</dd>
                  <dd className="mt-1 text-xs text-violet-100/80">{s.d}</dd>
                </div>
              ))}
          </dl>
          <p className="mt-3 text-xs text-violet-200/70">
            {ev ? `Measured by our evaluation scripts on ${String(ev.ranAt).slice(0, 10)}. ` : ""}
            <Link href="/how-our-ai-works#evaluation" className="underline">See the methods and limits</Link>
          </p>
        </div>
      </section>

      {/* ── Demo account: try everything without signing up ─────────────── */}
      <section id="demo" className="scroll-mt-16 border-b border-amber-200 bg-gradient-to-r from-amber-50 via-white to-amber-50">
        <div className="mx-auto grid max-w-7xl items-center gap-6 px-4 py-10 sm:px-6 lg:grid-cols-[1fr_1.1fr] lg:px-8">
          <div>
            <span className="inline-block rounded-full bg-amber-400 px-3 py-1 text-xs font-bold uppercase tracking-wide text-slate-900">Free demo account</span>
            <h2 className="mt-3 text-2xl font-bold text-slate-900 sm:text-3xl">Try the whole site right now, no sign-up</h2>
            <p className="mt-2 text-slate-700">
              Signed out? One click opens a ready-made demo student or nonprofit with realistic data, so you can try ServiceHero AI, voice, the flyer scanner,
              Skill Growth and the AI sign-up forecasts. Nothing in the demo is real, so click around freely.
            </p>
          </div>
          <DemoButtons big />
        </div>
      </section>

      {/* ── Voice: talk instead of type ──────────────────────────────────── */}
      <section id="voice" className="scroll-mt-16 border-b border-violet-100 bg-gradient-to-br from-violet-50 via-white to-sky-50">
        <div className="mx-auto grid max-w-7xl items-center gap-10 px-4 py-14 sm:px-6 lg:grid-cols-2 lg:px-8">
          <div>
            <AiBadge label="AI speech-to-text" />
            <h2 className="mt-3 text-3xl font-bold text-slate-900 sm:text-4xl">
              Talk instead of type. <span className="ai-text">The AI listens.</span>
            </h2>
            <p className="mt-3 text-slate-600">
              Every AI box on ServiceHeroLink has a mic. Say what you&apos;re looking for, what you did at your shift, or what you can&apos;t do, and the AI turns
              your voice into text, in English or Spanish. It helps students who find typing slow, are still learning English, or are on a phone.
            </p>
            <ul className="mt-5 grid gap-2 text-sm text-slate-700 sm:grid-cols-2">
              {VOICE_PLACES.map((v) => (
                <li key={v} className="flex items-start gap-2"><Mic className="mt-0.5 h-4 w-4 shrink-0 text-violet-600" aria-hidden="true" /> {v}</li>
              ))}
            </ul>
            <p className="mt-4 text-xs text-slate-500">You always see the words before anything happens. Recordings are turned into text and never saved.</p>
          </div>
          <div className="ai-surface p-6">
            <VoiceDemo />
          </div>
        </div>
      </section>

      {/* ── The problem ────────────────────────────────────────────────────── */}
      <section className="bg-white">
        <div className="mx-auto grid max-w-7xl gap-8 px-4 py-14 sm:px-6 md:grid-cols-3 lg:px-8">
          <Reveal className="md:col-span-1">
            <p className="text-sm font-semibold uppercase tracking-widest text-violet-700">The problem</p>
            <h2 className="mt-2 text-2xl font-bold text-slate-900 sm:text-3xl">Volunteering is hard to find, and its value is hard to show</h2>
          </Reveal>
          {[
            { t: "Students", b: "scroll through listings that don't fit their age, schedule or goals, and can't explain what skills they actually built." },
            { t: "Nonprofits", b: "struggle to write listings teens understand, to know how many volunteers will show up, and to reach the right students." },
          ].map((x, i) => (
            <Reveal key={x.t} delay={i * 0.1} className="rounded-2xl bg-slate-50 p-6">
              <p className="font-semibold text-slate-900">{x.t}</p>
              <p className="mt-1 text-slate-600">{x.b}</p>
              <p className="mt-3 text-sm font-medium text-violet-700">
                <Sparkles className="mr-1 inline h-4 w-4" aria-hidden="true" />
                {i === 0 ? "AI matches by meaning, proves skills with their own words, and plans a path to their career." : "AI drafts and checks listings, forecasts sign-ups, and recruits matched students, with the nonprofit approving every step."}
              </p>
            </Reveal>
          ))}
        </div>
      </section>

      {/* ── The AI features ────────────────────────────────────────────────── */}
      <section className="border-t border-slate-200 bg-gradient-to-b from-violet-50/60 to-white">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
          <Reveal className="text-center">
            <AiBadge label={`${AI_FEATURES.length} AI features`} />
            <h2 className="mt-3 text-3xl font-bold text-slate-900 sm:text-4xl">
              Built around <span className="ai-text">AI</span>, from the first search to the career plan
            </h2>
            <p className="mx-auto mt-3 max-w-2xl text-slate-600">Each feature says what the AI does, how it works, and the rule our code enforces so it stays accurate and safe.</p>
          </Reveal>
          <h3 className="mt-12 text-sm font-semibold uppercase tracking-widest text-slate-500">For students</h3>
          <div className="mt-5 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {students.map((f, i) => (
              <Reveal key={f.key} delay={(i % 3) * 0.08}>
                <FeatureCard f={f} />
              </Reveal>
            ))}
          </div>
          <h3 className="mt-12 text-sm font-semibold uppercase tracking-widest text-slate-500">For nonprofits</h3>
          <div className="mt-5 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {orgs.map((f, i) => (
              <Reveal key={f.key} delay={(i % 3) * 0.08}>
                <FeatureCard f={f} />
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* ── Pointer to the full explanation (moved to /how-our-ai-works) ─── */}
      <section className="bg-[#140b2e] text-white">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-4 py-10 sm:flex-row sm:px-6 lg:px-8">
          <div>
            <p className="text-sm font-semibold uppercase tracking-widest text-fuchsia-300">How the AI works</p>
            <p className="mt-1 text-xl font-bold sm:text-2xl">Five kinds of AI working as one system: perceive, understand, reason, learn, explain.</p>
          </div>
          <Link href="/how-our-ai-works" className="ai-btn shrink-0 px-6 py-3 text-base">
            See how it works <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      </section>

      {/* ── Responsible AI ─────────────────────────────────────────────────── */}
      <section className="bg-white">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
          <Reveal className="text-center">
            <p className="text-sm font-semibold uppercase tracking-widest text-emerald-700">Responsible AI</p>
            <h2 className="mt-2 text-3xl font-bold text-slate-900 sm:text-4xl">AI that a 13-year-old, a parent and a nonprofit can trust</h2>
          </Reveal>
          <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {GUARDRAILS.map((g, i) => (
              <Reveal key={g.title} delay={(i % 3) * 0.08} className="rounded-2xl border border-emerald-100 bg-emerald-50/50 p-6">
                <g.icon className="h-6 w-6 text-emerald-700" aria-hidden="true" />
                <h3 className="mt-3 font-bold text-slate-900">{g.title}</h3>
                <p className="mt-1 text-sm text-slate-600">{g.body}</p>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* ── Evaluation ─────────────────────────────────────────────────────── */}
      {(ev || fe) && (
        <section className="border-t border-slate-200 bg-slate-50">
          <div className="mx-auto max-w-5xl px-4 py-16 sm:px-6 lg:px-8">
            <Reveal className="text-center">
              <p className="text-sm font-semibold uppercase tracking-widest text-violet-700">
                <FlaskConical className="mr-1 inline h-4 w-4" aria-hidden="true" /> Measured, not claimed
              </p>
              <h2 className="mt-2 text-3xl font-bold text-slate-900">How well the AI actually works</h2>
              <p className="mx-auto mt-2 max-w-2xl text-sm text-slate-600">Every number comes from our evaluation scripts, compared against simpler baselines. Test sets are small; see the limits on the AI page.</p>
            </Reveal>
            <div className="mt-8 overflow-x-auto rounded-2xl border border-slate-200 bg-white">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                  <tr><th className="p-3">What we tested</th><th className="p-3">AI</th><th className="p-3">Baseline</th></tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {ev && <tr><td className="p-3">Matching: relevant in top 5 (P@5)</td><td className="p-3 font-semibold text-violet-700">{ev.matching.precisionAt5.hybrid}</td><td className="p-3 text-slate-500">{`keyword ${ev.matching.precisionAt5.keyword} · random ${ev.matching.precisionAt5.randomExpected}`}</td></tr>}
                  {fe?.matching?.hybrid && <tr><td className="p-3">Matching: recall@5 / nDCG@5</td><td className="p-3 font-semibold text-violet-700">{`${fe.matching.hybrid.recallAt5} / ${fe.matching.hybrid.ndcgAt5}`}</td><td className="p-3 text-slate-500">{fe.matching.keyword ? `keyword ${fe.matching.keyword.recallAt5} / ${fe.matching.keyword.ndcgAt5}` : "–"}</td></tr>}
                  {fe?.reflections?.ai && <tr><td className="p-3">Reflection skills: F1 · exact-quote accuracy</td><td className="p-3 font-semibold text-violet-700">{`${fe.reflections.ai.f1} · ${fe.reflections.ai.quoteAccuracy}`}</td><td className="p-3 text-slate-500">{`keyword rules F1 ${fe.reflections.keywordRules.f1}`}</td></tr>}
                  {fe?.agent && <tr><td className="p-3">ServiceHero AI: task completion · hallucination tests passed</td><td className="p-3 font-semibold text-violet-700">{`${fe.agent.taskCompletion} · ${fe.agent.hallucination.passRate}`}</td><td className="p-3 text-slate-500">–</td></tr>}
                  {ev?.fairness && <tr><td className="p-3">Fairness: score change when only the name changes</td><td className="p-3 font-semibold text-violet-700">{`${ev.fairness.meanScoreChange} pts`}</td><td className="p-3 text-slate-500">{`top-5 overlap ${ev.fairness.top5Overlap}`}</td></tr>}
                  {safety && <tr><td className="p-3">Agent permission and safety checks</td><td className="p-3 font-semibold text-violet-700">{`${safety.filter((c) => c.pass).length}/${safety.length}`}</td><td className="p-3 text-slate-500">–</td></tr>}
                </tbody>
              </table>
            </div>
          </div>
        </section>
      )}

      {/* ── Non-AI tools: present, but quiet ───────────────────────────────── */}
      <section className="border-t border-slate-200 bg-white">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
          <p className="text-sm font-semibold text-slate-500">Also included (standard tools, no AI)</p>
          <ul className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {ALSO.map((a) => (
              <li key={a.title}>
                <Link href={a.href} className="flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-500 hover:bg-slate-50 hover:text-slate-700">
                  <a.icon className="h-4 w-4" aria-hidden="true" /> {a.title}
                </Link>
              </li>
            ))}
          </ul>
          <div className="mt-6 text-slate-500">
            <HeroStats />
          </div>
        </div>
      </section>

      {/* ── CTA ────────────────────────────────────────────────────────────── */}
      <section className="bg-white pb-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <Reveal variant="zoom" className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-violet-700 via-fuchsia-700 to-sky-700 px-6 py-12 text-center text-white sm:px-16">
            <div className="blob left-[-3rem] top-[-3rem] h-48 w-48 bg-fuchsia-300" aria-hidden="true" />
            <div className="blob bottom-[-4rem] right-[-2rem] h-56 w-56 bg-sky-300 [animation-delay:-7s]" aria-hidden="true" />
            <Sparkles className="float-slow relative mx-auto h-12 w-12 opacity-90" aria-hidden="true" />
            <h2 className="relative mt-4 text-2xl font-bold sm:text-3xl">Let AI find where you&apos;ll make the biggest difference</h2>
            <p className="relative mx-auto mt-3 max-w-xl text-violet-100">Free for students and nonprofits. Describe yourself in one sentence and the AI builds your profile.</p>
            <div className="relative mt-8 flex flex-col justify-center gap-3 sm:flex-row sm:flex-wrap">
              <Link href="/register?role=student" className="shine inline-flex items-center justify-center gap-2 rounded-lg bg-white px-6 py-3 text-base font-semibold text-violet-700 shadow">
                <Search className="h-4 w-4" aria-hidden="true" /> I&apos;m a student
              </Link>
              <Link href="/register?role=organization" className="rounded-lg border border-white/40 bg-white/10 px-6 py-3 text-base font-semibold text-white backdrop-blur hover:bg-white/20">
                I&apos;m a nonprofit
              </Link>
              <InstallButton label="Install the app" className="justify-center rounded-lg border border-white/40 bg-white/10 px-6 py-3 text-base font-semibold text-white backdrop-blur hover:bg-white/20" />
            </div>
          </Reveal>
        </div>
      </section>

      <footer className="border-t border-slate-200 bg-slate-50 py-8">
        <div className="mx-auto max-w-7xl px-4 text-center text-sm text-slate-500">
          <p>© {new Date().getFullYear()} ServiceHeroLink. AI that connects students with meaningful service.</p>
          <p className="mt-2 space-x-3">
            <a href="/how-our-ai-works" className="font-semibold text-violet-700 hover:underline">How our AI works</a>
            <a href="/how-our-ai-works#help" className="hover:underline">Help</a>
            <a href="/privacy" className="hover:underline">Privacy</a>
            <a href="/opportunities" className="hover:underline">Browse</a>
            <a href="/stories" className="hover:underline">Stories</a>
          </p>
        </div>
      </footer>
    </div>
  );
}
