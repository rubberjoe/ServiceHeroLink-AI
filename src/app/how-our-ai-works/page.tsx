import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { Navbar } from "@/components/Navbar";
import { providerChain, speechChain } from "@/lib/ai";
import { getDemandModel } from "@/lib/demand";
import { Eye, Network, GraduationCap, MessagesSquare, Globe2, ShieldCheck, Scale, Lock, UserCheck, FlaskConical, AlertTriangle } from "lucide-react";

export const dynamic = "force-dynamic";
export const metadata = { title: "How our AI works · ServiceHeroLink" };

/* eslint-disable @typescript-eslint/no-explicit-any */
async function evalReport(): Promise<any | null> {
  try {
    const row = await prisma.appSetting.findUnique({ where: { key: "aiEvalReport" } });
    return row ? JSON.parse(row.value) : null;
  } catch {
    return null;
  }
}

const NAME: Record<string, string> = { claude: "Claude", gemini: "Google Gemini", openai: "OpenAI" };

export default async function HowOurAiWorks() {
  const [ev, demand] = await Promise.all([evalReport(), getDemandModel().catch(() => null)]);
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
    { icon: Lock, title: "Privacy", text: "We never send names, emails, phone numbers or ZIP codes to an AI. ServiceHero AI conversations and voice recordings aren't stored. Organizations only see how many students they invite, never who. Town-level counts under 5 students are hidden." },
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
        <p className="text-sm font-semibold uppercase tracking-wide text-brand-700">How our AI works</p>
        <h1 className="mt-1 text-3xl font-bold text-slate-900 sm:text-4xl">AI that helps students find where they can help, and shows its work</h1>
        <p className="mt-3 max-w-3xl text-slate-600">
          ServiceHeroLink uses AI in five ways. Each one has a plain-language explanation, a safeguard, and a test result you can check.
        </p>

        <div className="mt-8 grid gap-4 md:grid-cols-2">
          {ideas.map((i) => (
            <section key={i.title} className="card p-5">
              <h2 className="flex items-center gap-2 font-semibold text-slate-900">
                <i.icon className="h-5 w-5 text-brand-600" aria-hidden="true" /> {i.title}
              </h2>
              <p className="mt-2 text-sm text-slate-700">{i.body}</p>
              <p className="mt-2 text-sm text-slate-500">{i.how}</p>
              {i.link && (
                <Link href={i.link.href} className="mt-3 inline-block text-sm font-medium text-brand-700 underline">
                  {i.link.label}
                </Link>
              )}
            </section>
          ))}
        </div>

        <h2 className="mt-12 text-xl font-bold text-slate-900">Safeguards</h2>
        <div className="mt-4 grid gap-4 md:grid-cols-2">
          {safeguards.map((g) => (
            <section key={g.title} className="rounded-xl border border-slate-200 bg-white p-5">
              <h3 className="flex items-center gap-2 font-semibold text-slate-900">
                <g.icon className="h-5 w-5 text-slate-600" aria-hidden="true" /> {g.title}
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
      </main>
    </div>
  );
}
