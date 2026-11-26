import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { Navbar } from "@/components/Navbar";
import { providerChain, speechChain } from "@/lib/ai";
import { AI_FEATURES } from "@/lib/ai-features";
import { AiBadge } from "@/components/AiBadge";
import { getDemandModel } from "@/lib/demand";
import { Eye, Network, GraduationCap, MessagesSquare, Globe2, ShieldCheck, Scale, Lock, UserCheck, FlaskConical, AlertTriangle, Brain, MessageSquareText, ArrowRight, Mic } from "lucide-react";
import { VoiceDemo } from "@/components/VoiceDemo";

export const dynamic = "force-dynamic";
export const metadata = { title: "How our AI works · ServiceHeroLink" };

/* eslint-disable @typescript-eslint/no-explicit-any */
async function evalReport(key = "aiEvalReport"): Promise<any | null> {
  try {
    const row = await prisma.appSetting.findUnique({ where: { key } });
    const v = row ? JSON.parse(row.value) : null;
    return key === "featureEvalReport" ? (v?.status === "done" ? v.report : null) : v;
  } catch {
    return null;
  }
}

const NAME: Record<string, string> = { claude: "Claude", gemini: "Google Gemini", openai: "OpenAI" };

// The five steps every AI answer goes through (this used to be on the home page)
const PIPELINE = [
  { icon: Eye, title: "Perceive", body: "Speech-to-text hears you in English or Spanish; vision reads paper flyers." },
  { icon: Network, title: "Understand", body: "A language model turns every profile and listing into a 384-number meaning vector, searched in Postgres (pgvector)." },
  { icon: Brain, title: "Reason", body: "ServiceHero AI, an agent, chooses among 10 tools, runs them with your permissions, and answers from real results." },
  { icon: GraduationCap, title: "Learn", body: "Your feed learns from what you save and skip; a gradient-boosted model forecasts sign-ups for organizations." },
  { icon: MessageSquareText, title: "Explain", body: "Every score shows its math, every skill shows your exact words, every forecast shows its error." },
];

const VOICE_STEPS = [
  "You tap the mic and talk (up to 30 seconds). A live meter shows the mic is hearing you.",
  "Your browser turns the recording into a small, standard audio file (16 kHz WAV). Nothing is uploaded until you stop.",
  "Our server sends it to a speech-to-text model: Gemini first, OpenAI as backup. If neither is available, your browser's own speech recognition is used.",
  "The words appear in the box so you can check and fix them. In ServiceHero AI, the big mic sends what you said straight away and shows it as \u201cYou said.\u201d",
];

const VOICE_PLACES = [
  "ServiceHero AI (hands-free \u201ctap and talk\u201d)",
  "AI search in your own words, on Find",
  "AI quick profile: describe yourself",
  "Skill Growth reflections",
  "Profile: bio and things to avoid",
  "Application answers and messages",
  "Organizations: listing assistant, invitations, thank-you notes",
];

const HELP: [string, string[]][] = [
  ["Students", [
    "Start with the AI quick profile: describe yourself in a sentence and the AI fills in your causes, skills and schedule. Your AI matches appear right away, each with reasons.",
    "Apply to a listing, then follow it under My Service. When an organization accepts you, your shifts appear there too.",
    "At your shift, scan the organization's QR code to check in and again to check out. That records your hours.",
    "My Service shows your verified hours and badges and makes certificates with a QR code. Skill Growth turns your reflections into skill evidence, a career roadmap and an AI summary of your year.",
  ]],
  ["Organizations", [
    "List an opportunity; the AI listing assistant can draft it, point out missing details and suggest skill tags for you to approve.",
    "Applicants shows new people sorted by AI match, and the AI requirement check for each application. You make every decision.",
    "Schedule has your shifts, check-in QR codes, the day-of roster, repeat shifts, and AI thank-you notes you review before sending.",
    "AI Insights forecasts how many volunteers each upcoming event will draw and shows the students who match it.",
  ]],
  ["Parents and teachers", [
    "Hours only count after the organization marks a shift completed, so certificate totals come from the organization, not the student.",
    "Some organizations are listed from public information and show as verification pending until checked. Confirm details with the organization before a student attends.",
  ]],
  ["Accessibility", [
    "Use the Aa button at the bottom of any page for larger text, higher contrast or less motion. Keyboard users can press Tab at the top of a page for a skip link.",
    "Every AI text box has a mic: tap it and talk instead of typing, in English or Spanish (see Voice above).",
  ]],
];

export default async function HowOurAiWorks() {
  const [ev, fe, demand] = await Promise.all([evalReport(), evalReport("featureEvalReport"), getDemandModel().catch(() => null)]);
  const chain = providerChain().map((p) => NAME[p]);
  const speech = speechChain().map((p) => NAME[p]);
  const d = demand?.report;
  const best = d?.candidates.find((c) => c.name === d.chosen && c.params === d.chosenParams);
  const baseline = d?.candidates.find((c) => c.name.startsWith("Fill rate"));

  const ideas = [
    {
      icon: Eye,
      title: "Perception: it reads and listens",
      body: "Snap a photo of a paper flyer and the AI reads the details off it. Tap the mic and it turns your voice into text, in English or Spanish.",
      how: `Vision and speech models (${speech.length ? speech.join(", then ") : "your browser's speech recognition"}). Our code checks what comes back: no dates in the past, real ZIP codes, sensible times.`,
      link: { href: "/scan-flyer", label: "Scan a flyer" },
    },
    {
      icon: Network,
      title: "Reasoning: it matches by meaning",
      body: "Every listing and every profile becomes a list of 384 numbers that captures its meaning, so \"I take care of my neighbor's puppy\" lands near animal shelters even without the word \"animal.\" Postgres searches those vectors (pgvector). Then a transparent formula adds your schedule, distance, age rules and the skills you want to grow.",
      how: ev ? `In testing, matching by meaning found a relevant opportunity in the top 5 ${Math.round(ev.matching.precisionAt5.hybrid * 100)}% of the time, versus ${Math.round(ev.matching.precisionAt5.keyword * 100)}% for keyword matching and ${Math.round(ev.matching.precisionAt5.randomExpected * 100)}% by chance.` : "Every match shows its math: score parts, eligibility checks and skills.",
      link: { href: "/matches", label: "See your matches" },
    },
    {
      icon: GraduationCap,
      title: "Learning: it improves from data",
      body: "Your matches learn from what you apply to, save and skip (relevance feedback). Organizations get a forecast of how many volunteers will sign up, from a gradient-boosted tree model we built and tested against a random forest, ridge regression and simple baselines.",
      how: d && best && baseline ? `The forecast's average error on events it never saw: ${best.testMAE} sign-ups, versus ${baseline.testMAE} for the "average fill rate × spots" rule of thumb. It is trained on ${d.dataSource === "synthetic" ? "clearly labeled synthetic data until there's enough real history" : "real ServiceHeroLink events"}.` : "The forecast model reports its test error and its confidence range.",
      link: null,
    },
    {
      icon: MessagesSquare,
      title: "Natural interaction: ServiceHero AI",
      body: "Ask ServiceHero AI things like \"find me STEM volunteering this weekend\" or \"help me reach my hour goal.\" It's an agent: it decides which of 10 tools to use (search, your hours, your schedule, career paths…), our code runs each tool with your permissions only, and it answers from the results.",
      how: ev ? `ServiceHero AI never applies or changes anything without your OK. In testing it passed ${ev.hero.safetyChecks.filter((c: any) => c.pass).length} of ${ev.hero.safetyChecks.length} permission and safety checks.` : "It never applies or changes anything without your OK.",
      link: { href: "/hero", label: "Talk to ServiceHero AI" },
    },
    {
      icon: Globe2,
      title: "Societal impact: it measures what matters",
      body: "Impact reports count verified volunteer hours and show where more opportunities are needed, like causes where many students are interested but few organizations post. Organizations get help writing listings and inviting matched students.",
      how: "Every number is counted from records and labeled verified or self-reported. AI-written summaries can't include a number our code didn't count.",
      link: { href: "/impact", label: "See community impact" },
    },
  ];

  const safeguards = [
    { icon: Lock, title: "Privacy", text: "We never send names, emails, phone numbers or ZIP codes to an AI. ServiceHero AI conversations and voice recordings aren't stored; ServiceHero AI memory is off unless a student turns it on, and they can see and delete everything in it. Organizations only see how many students they invite, never who. Town-level counts under 5 students are hidden." },
    { icon: UserCheck, title: "People decide", text: "The AI suggests; people decide. Students confirm every application. Organizations approve every message, and the AI never ranks, scores or rejects applicants: it only checks an application against the listing's own stated requirements, with quotes." },
    { icon: Scale, title: "Fairness", text: ev?.fairness ? `We test whether changing only a person's name changes their matches. After we found the meaning model reacted to names, we started removing names before matching; the latest test shows an average change of ${ev.fairness.meanScoreChange} points and ${Math.round(ev.fairness.top5Overlap * 100)}% identical top 5 lists. Applicant checks are name- and school-blind.` : "Matching and applicant checks remove names and schools first, and the forecast never uses anything about individual volunteers." },
    { icon: ShieldCheck, title: "Checks on the AI", text: "Answers are structured data our code validates. Quotes must really appear in the source, numbers must match our counts, and ServiceHero AI can only show listings our database returned. Text from users or listings is treated as data, never as instructions (protection against prompt injection)." },
    { icon: AlertTriangle, title: "Safe for teens", text: "New listings are screened for requests for money, personal contact or private meeting places before going live. Age limits are hard rules. ServiceHero AI points anyone in crisis to a trusted adult or 988." },
    { icon: FlaskConical, title: "Honest about data", text: "Where we don't have enough real data yet (volunteer demand), the model is trained on synthetic data and every forecast says so. If every AI provider is down, features keep working with simpler rules and tell you." },
  ];

  return (
    <div className="min-h-screen">
      <Navbar />
      <main className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
        <AiBadge label="How our AI works" />
        <h1 className="mt-3 text-3xl font-bold text-slate-900 sm:text-4xl">
          <span className="ai-text">AI</span> that helps students find where they can help, and shows its work
        </h1>
        <p className="mt-3 max-w-3xl text-slate-600">
          {`ServiceHeroLink is built around AI: ${AI_FEATURES.length} features use five kinds of AI. Each one has a plain-language explanation, a rule our code enforces, and a test result you can check.`}
        </p>

        {/* Five kinds of AI, working as one system */}
        <section className="mt-8 overflow-hidden rounded-3xl bg-[#140b2e] p-6 text-white sm:p-8" aria-labelledby="pipeline">
          <p className="text-sm font-semibold uppercase tracking-widest text-fuchsia-300">How the AI works</p>
          <h2 id="pipeline" className="mt-1 text-2xl font-bold sm:text-3xl">Five kinds of AI, working as one system</h2>
          <ol className="mt-6 grid gap-4 md:grid-cols-5">
            {PIPELINE.map((p, i) => (
              <li key={p.title} className="relative rounded-2xl border border-white/10 bg-white/5 p-4">
                <span className="text-xs font-bold text-fuchsia-300">{`0${i + 1}`}</span>
                <p.icon className="mt-2 h-6 w-6 text-sky-300" aria-hidden="true" />
                <h3 className="mt-2 font-bold">{p.title}</h3>
                <p className="mt-1 text-sm text-violet-100/85">{p.body}</p>
                {i < PIPELINE.length - 1 && <ArrowRight className="absolute -right-3 top-1/2 hidden h-5 w-5 -translate-y-1/2 text-fuchsia-300 md:block" aria-hidden="true" />}
              </li>
            ))}
          </ol>
          <div className="mt-6 rounded-2xl border border-white/10 bg-white/5 p-5">
            <p className="font-semibold">Example: one question to ServiceHero AI</p>
            <ol className="mt-3 grid gap-3 text-sm text-violet-100/90 md:grid-cols-4">
              <li><b className="text-white">1.</b> You say or type: &ldquo;STEM volunteering this weekend?&rdquo; Personal details are removed first.</li>
              <li><b className="text-white">2.</b> The AI picks a tool: search, with filters for STEM, Saturday and Sunday.</li>
              <li><b className="text-white">3.</b> Our code runs it: meaning search + your age, avoid list and range as hard rules.</li>
              <li><b className="text-white">4.</b> The AI answers from those results only; you confirm any action.</li>
            </ol>
          </div>
        </section>

        {/* Voice */}
        <section id="voice" className="ai-surface mt-8 scroll-mt-20 p-6" aria-labelledby="voice-h">
          <div className="grid gap-8 lg:grid-cols-[1.2fr_1fr]">
            <div>
              <h2 id="voice-h" className="flex flex-wrap items-center gap-2 text-2xl font-bold text-slate-900">
                <Mic className="h-6 w-6 text-violet-600" aria-hidden="true" /> Voice: talk instead of type <AiBadge label="Speech AI" />
              </h2>
              <p className="mt-2 text-sm text-slate-700">
                Typing is a barrier for a lot of students: on a phone, with a learning difference, or still learning English. So every AI box takes your voice.
              </p>
              <ol className="mt-4 space-y-2 text-sm text-slate-700">
                {VOICE_STEPS.map((v, i) => (
                  <li key={v} className="flex gap-3">
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-violet-100 text-xs font-bold text-violet-700">{i + 1}</span>
                    <span>{v}</span>
                  </li>
                ))}
              </ol>
              <h3 className="mt-5 text-sm font-semibold text-slate-900">Where you can talk</h3>
              <ul className="mt-2 flex flex-wrap gap-1.5">
                {VOICE_PLACES.map((v) => <li key={v} className="rounded-full bg-violet-50 px-2.5 py-1 text-xs text-violet-800">{v}</li>)}
              </ul>
              <p className="mt-4 text-xs text-emerald-800">
                {`Rules our code enforces: recordings are never saved (only a usage line with no audio or text is logged), recordings over 30 seconds or that aren't real audio files are refused, each person is limited to 10 recordings a minute, and you see the words before anything is done with them. Speech model order right now: ${speech.length ? speech.join(", then ") : "your browser's speech recognition"}.`}
              </p>
            </div>
            <div className="rounded-2xl bg-white/70 p-5 ring-1 ring-violet-100">
              <p className="mb-4 text-center text-sm font-semibold text-slate-900">Try it</p>
              <VoiceDemo />
            </div>
          </div>
        </section>

        <div className="mt-8 grid gap-4 md:grid-cols-2">
          {ideas.map((i) => (
            <section key={i.title} className="ai-surface p-5">
              <h2 className="flex items-center gap-2 font-semibold text-slate-900">
                <i.icon className="h-5 w-5 text-violet-600" aria-hidden="true" /> {i.title}
              </h2>
              <p className="mt-2 text-sm text-slate-700">{i.body}</p>
              <p className="mt-2 text-sm text-slate-500">{i.how}</p>
              {i.link && (
                <Link href={i.link.href} className="mt-3 inline-block text-sm font-semibold text-violet-700 underline">
                  {i.link.label}
                </Link>
              )}
            </section>
          ))}
        </div>

        <section className="mt-12">
          <h2 className="flex items-center gap-2 text-xl font-bold text-slate-900">Every AI feature <AiBadge label={String(AI_FEATURES.length)} /></h2>
          <div className="mt-4 overflow-x-auto rounded-xl border border-slate-200 bg-white">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                <tr><th className="p-3">Feature</th><th className="p-3">Kind of AI</th><th className="p-3">How it works</th><th className="p-3">Rule our code enforces</th></tr>
              </thead>
              <tbody className="divide-y divide-slate-100 align-top">
                {AI_FEATURES.map((f) => (
                  <tr key={f.key}>
                    <td className="p-3 font-semibold"><Link href={f.href} className="text-violet-700 hover:underline">{f.name}</Link><span className="block text-xs font-normal text-slate-500">{f.who === "organization" ? "Nonprofits" : f.who === "student" ? "Students" : "Everyone"}</span></td>
                    <td className="p-3 text-xs text-slate-600">{f.kind.join(", ")}</td>
                    <td className="p-3 text-slate-700">{f.how}</td>
                    <td className="p-3 text-emerald-800">{f.guardrail}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section id="evaluation" className="mt-12 scroll-mt-20">
          <h2 className="text-xl font-bold text-slate-900">Evaluation: how well the AI works</h2>
          <p className="mt-1 text-sm text-slate-600">Measured by our evaluation scripts against simpler baselines. Every number below is computed, none typed in.</p>
          <div className="mt-4 overflow-x-auto rounded-xl border border-slate-200 bg-white">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                <tr><th className="p-3">Test</th><th className="p-3">Result</th><th className="p-3">Compared with</th></tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {ev && <tr><td className="p-3">{`Matching, ${ev.matching.personas} test students: relevant in the top 5 (P@5)`}</td><td className="p-3 font-semibold text-violet-700">{ev.matching.precisionAt5.hybrid}</td><td className="p-3 text-slate-500">{`keyword ${ev.matching.precisionAt5.keyword}, random ${ev.matching.precisionAt5.randomExpected}`}</td></tr>}
                {fe?.matching?.hybrid && <tr><td className="p-3">Matching: recall@5 and nDCG@5</td><td className="p-3 font-semibold text-violet-700">{`${fe.matching.hybrid.recallAt5} and ${fe.matching.hybrid.ndcgAt5}`}</td><td className="p-3 text-slate-500">{fe.matching.keyword ? `keyword ${fe.matching.keyword.recallAt5} and ${fe.matching.keyword.ndcgAt5}` : ""}</td></tr>}
                {fe?.reflections && <tr><td className="p-3">{`Reflection skills (${fe.reflections.items} labeled reflections): precision / recall / F1`}</td><td className="p-3 font-semibold text-violet-700">{fe.reflections.ai ? `${fe.reflections.ai.precision} / ${fe.reflections.ai.recall} / ${fe.reflections.ai.f1}` : "AI not run"}</td><td className="p-3 text-slate-500">{`keyword rules ${fe.reflections.keywordRules.precision} / ${fe.reflections.keywordRules.recall} / ${fe.reflections.keywordRules.f1}`}</td></tr>}
                {fe?.reflections?.ai && <tr><td className="p-3">AI quotes found word for word in the reflection (before our check)</td><td className="p-3 font-semibold text-violet-700">{fe.reflections.ai.quoteAccuracy}</td><td className="p-3 text-slate-500">quotes that fail are removed by code</td></tr>}
                {fe?.agent && <tr><td className="p-3">{`ServiceHero AI: tasks completed (${fe.agent.scenarios} scenarios)`}</td><td className="p-3 font-semibold text-violet-700">{fe.agent.taskCompletion}</td><td className="p-3 text-slate-500">{`right tool ${fe.agent.toolSelection}; retrieval accuracy ${fe.agent.retrievalAccuracy ?? "n/a"}`}</td></tr>}
                {fe?.agent && <tr><td className="p-3">{`Hallucination tests (${fe.agent.hallucination.prompts} tricky prompts)`}</td><td className="p-3 font-semibold text-violet-700">{fe.agent.hallucination.passRate}</td><td className="p-3 text-slate-500">no invented listings, links or actions</td></tr>}
                {fe?.nlSearch && <tr><td className="p-3">Search in your own words: fields read correctly</td><td className="p-3 font-semibold text-violet-700">{fe.nlSearch.ai ? fe.nlSearch.ai.fieldAccuracy : "AI not run"}</td><td className="p-3 text-slate-500">{`keyword rules ${fe.nlSearch.rules.fieldAccuracy}`}</td></tr>}
                {fe?.roadmap && <tr><td className="p-3">Career roadmap correctness checks</td><td className="p-3 font-semibold text-violet-700">{`${fe.roadmap.checks.filter((c: any) => c.pass).length}/${fe.roadmap.checks.length}`}</td><td className="p-3 text-slate-500">every action is a real, open, age-eligible listing</td></tr>}
                {ev?.hero && <tr><td className="p-3">ServiceHero AI permission and safety checks</td><td className="p-3 font-semibold text-violet-700">{`${ev.hero.safetyChecks.filter((c: any) => c.pass).length}/${ev.hero.safetyChecks.length}`}</td><td className="p-3 text-slate-500">unknown tools, forged inputs, other students' data</td></tr>}
                {ev?.fairness && <tr><td className="p-3">Fairness: score change when only the name changes</td><td className="p-3 font-semibold text-violet-700">{`${ev.fairness.meanScoreChange} points`}</td><td className="p-3 text-slate-500">{`${ev.fairness.nameVariants} names; top-5 overlap ${ev.fairness.top5Overlap}`}</td></tr>}
              </tbody>
            </table>
          </div>
          <p className="mt-2 text-xs text-slate-500">Test sets are small and were labeled by our team, so they&apos;re a check, not an independent benchmark. AI results vary between runs.</p>
        </section>

        <h2 className="mt-12 text-xl font-bold text-slate-900">Safeguards</h2>
        <div className="mt-4 grid gap-4 md:grid-cols-2">
          {safeguards.map((g) => (
            <section key={g.title} className="rounded-xl border border-emerald-100 bg-emerald-50/50 p-5">
              <h3 className="flex items-center gap-2 font-semibold text-slate-900">
                <g.icon className="h-5 w-5 text-emerald-700" aria-hidden="true" /> {g.title}
              </h3>
              <p className="mt-2 text-sm text-slate-700">{g.text}</p>
            </section>
          ))}
        </div>

        <section className="mt-12 rounded-xl border border-slate-200 bg-white p-5">
          <h2 className="text-xl font-bold text-slate-900">Which AI models we use</h2>
          <p className="mt-2 text-sm text-slate-700">
            {chain.length
              ? `Language and vision: ${chain.join(", then ")}. If one is busy or down, the next one answers; if all are down, the site uses rules.`
              : "The AI providers are switched off right now, so every feature is running on its rule-based version."}{" "}
            Meaning vectors: all-MiniLM-L6-v2, which runs on our own server, so profile text never leaves it for matching. Demand forecasting: our own gradient-boosted trees, checked against scikit-learn&apos;s.
          </p>
          {ev && <p className="mt-2 text-xs text-slate-500">{`Test results from ${String(ev.ranAt).slice(0, 10)}. The test sets were written by our team, so they're a check, not an independent benchmark.`}</p>}
        </section>

        <section className="mt-6 rounded-xl border border-amber-200 bg-amber-50 p-5 text-sm text-amber-900">
          <h2 className="font-semibold">Limitations</h2>
          <ul className="mt-2 list-disc space-y-1 pl-5">
            <li>AI can make mistakes. Listing details always come from the listing itself; check them before you go.</li>
            <li>We have little real history yet, so the demand forecast is an estimate until more events happen.</li>
            <li>Matching by meaning is only as good as what you write about yourself. A few sentences on your profile help a lot.</li>
            <li>Voice input sends your recording to a speech service to turn it into text (it isn&apos;t stored).</li>
          </ul>
        </section>

        <section id="help" className="mt-12 scroll-mt-20 text-sm text-slate-700">
          <h2 className="text-xl font-bold text-slate-900">Help: using ServiceHeroLink</h2>
          <p className="mt-1 text-slate-600">
            Stuck? Ask <Link href="/hero" className="font-semibold text-violet-700 underline">ServiceHero AI</Link>. It can search listings, explain your matches and plan your next step.
          </p>
          <div className="mt-4 grid gap-4 md:grid-cols-2">
            {HELP.map(([title, items]) => (
              <div key={title} className="rounded-xl border border-slate-200 bg-white p-4">
                <h3 className="font-semibold text-slate-900">{title}</h3>
                <ul className="mt-2 list-disc space-y-1.5 pl-5">
                  {items.map((t) => <li key={t}>{t}</li>)}
                </ul>
              </div>
            ))}
          </div>
          <p className="mt-4 text-xs text-slate-500">ServiceHeroLink is an independent student project. It isn&apos;t affiliated with VolunteerMatch.org or any other platform.</p>
        </section>
      </main>
    </div>
  );
}
