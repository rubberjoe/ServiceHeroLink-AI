import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { Navbar } from "@/components/Navbar";
import { providerChain, speechChain } from "@/lib/ai";
import { AI_FEATURES } from "@/lib/ai-features";
import { AiBadge } from "@/components/AiBadge";
import { getDemandModel } from "@/lib/demand";
import { Eye, Network, GraduationCap, MessagesSquare, Globe2, ShieldCheck, Scale, Lock, UserCheck, FlaskConical, AlertTriangle } from "lucide-react";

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

        <section className="mt-6 rounded-xl border border-slate-200 bg-white p-5 text-sm text-slate-700">
          <h2 className="font-semibold text-slate-900">What could go wrong, and what we do about it</h2>
          <p className="mt-1 text-slate-600">Unintended consequences we found or expect, and the guard in the code for each.</p>
          <dl className="mt-3 space-y-3">
            {[
              ["Bias from names", "Our fairness test found that changing only a student's name (\"Emily\" vs. \"Jamal\") moved their matches. Now names are taken out of text before matching, and organizations check applications against requirements name-blind, with quotes and never a score."],
              ["A filter bubble", "Learning a student's taste could keep showing the same kind of thing. \"Hidden gems\" add listings close in meaning that a keyword search would miss, and every match shows why it was picked."],
              ["Made-up answers", "An AI can invent listings or facts. ServiceHero AI can only show real, open listings our code looked up; quotes it gives as evidence are checked word for word, and anything that fails is removed."],
              ["Unsafe listings for minors", "A new listing that asks for money, personal information or a private meeting place is held for an admin before anyone can see it."],
              ["Students' privacy", "We never send a student's name, email or ZIP to an AI. Typed text is scrubbed of emails, phone numbers and addresses, matching runs on our own server, and town-level numbers are only shown when there are enough students to stay anonymous."],
              ["Inflated hours", "Only hours an organization confirms count as verified. Hours students log themselves are labeled self-reported everywhere."],
              ["Doing things for you", "ServiceHero AI never applies, saves or changes anything until you tap \"Yes, do it\"."],
              ["When the AI is down or overused", "Every feature falls back to simple rules and says so, and each person has a limit on AI requests so one user can't use up the service for everyone."],
            ].map(([title, text]) => (
              <div key={title}>
                <dt className="font-medium text-slate-900">{title}</dt>
                <dd className="text-slate-600">{text}</dd>
              </div>
            ))}
          </dl>
        </section>

        <section className="mt-6 rounded-xl border border-amber-200 bg-amber-50 p-5 text-sm text-amber-900">
          <h2 className="font-semibold">Limitations</h2>
          <ul className="mt-2 list-disc space-y-1 pl-5">
            <li>AI can make mistakes. Listing details always come from the listing itself; check them before you go.</li>
            <li>We have little real history yet, so the demand forecast is an estimate until more events happen.</li>
            <li>Matching by meaning is only as good as what you write about yourself. A few sentences on your profile help a lot.</li>
            <li>Voice input sends your recording to a speech service to turn it into text (it isn&apos;t stored).</li>
            <li>Read aloud and Talk mode use your browser&apos;s built-in voice, so answers aren&apos;t sent anywhere to be spoken.</li>
          </ul>
        </section>
      </main>
    </div>
  );
}
