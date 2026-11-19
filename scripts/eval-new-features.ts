/**
 * Evaluation of the skill analyzer, matching, career roadmap, natural-language search and
 * ServiceHero AI (task completion, retrieval, hallucination). Every number is measured here;
 * nothing is typed in by hand.
 *
 *   npm run eval:features              rules, retrieval and roadmap checks (database, no AI)
 *   npm run eval:features -- --ai      also the AI parts (needs a provider key)
 *   add --pace=8000                    wait 8 s between AI items (Gemini free tier is ~8-10 requests/min)
 *
 * Datasets (labels drafted by the AI coding assistant; see each file's _note):
 *   evals/reflections-labeled.json, evals/personas.json, evals/agent-scenarios.json,
 *   evals/hallucination-prompts.json, evals/nl-search-queries.json
 * Writes evals/new-features-report.json and .md.
 */
import fs from "fs";
import type { StudentProfile } from "@prisma/client";
import { prisma } from "../src/lib/prisma";
import { aiEnabled, askAI, providerChain, quoteIsInText, redactForAI, untrusted } from "../src/lib/ai";
import { EvidenceSchema, REFLECTION_SYSTEM, keywordEvidence, validateEvidence } from "../src/lib/reflections";
import { embed, cosine, makeSemanticScaler, profileEmbedText } from "../src/lib/embeddings";
import { rankListings, SCORING_INCLUDE, loadStudentContext, type StudentContext } from "../src/lib/recommend";
import { NO_RULES } from "../src/lib/avoid";
import { DEFAULT_WEIGHTS } from "../src/lib/growth";
import { notEndedWhere } from "../src/lib/listing-dates";
import { buildRoadmap, keywordCareerCauses, planCareer, skillStatus } from "../src/lib/career";
import { GOAL_HOURS, CAREER_SKILLS, type CareerSkill } from "../src/lib/skills";
import { parseSearch, rulesCriteria } from "../src/lib/nl-search";
import { DEMO_DOMAIN } from "../src/lib/demo-shared";
import type { SkillRow } from "../src/lib/next-step";

const useAi = process.argv.includes("--ai") && aiEnabled();
const pace = Number(process.argv.find((a) => a.startsWith("--pace="))?.split("=")[1] ?? 0);
const wait = () => (useAi && pace > 0 ? new Promise((r) => setTimeout(r, pace)) : Promise.resolve());
const r3 = (x: number) => Math.round(x * 1000) / 1000;
const mean = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0);
const read = <T>(p: string): T => JSON.parse(fs.readFileSync(p, "utf8"));

// ─── Reflection skill analyzer ──────────────────────────────────────────────

type Pair = { gold: string[]; got: string[] };
export function prf(pairs: Pair[]) {
  let tp = 0, fp = 0, fn = 0;
  for (const p of pairs) {
    tp += p.got.filter((s) => p.gold.includes(s)).length;
    fp += p.got.filter((s) => !p.gold.includes(s)).length;
    fn += p.gold.filter((s) => !p.got.includes(s)).length;
  }
  const precision = tp + fp ? tp / (tp + fp) : 1;
  const recall = tp + fn ? tp / (tp + fn) : 1;
  const f1 = precision + recall ? (2 * precision * recall) / (precision + recall) : 0;
  const exact = mean(pairs.map((p) => Number(p.gold.length === p.got.length && p.gold.every((g) => p.got.includes(g)))));
  const vague = pairs.filter((p) => !p.gold.length);
  return {
    precision: r3(precision),
    recall: r3(recall),
    f1: r3(f1),
    unsupportedSkillRate: r3(tp + fp ? fp / (tp + fp) : 0), // predicted skills a labeler didn't see
    exactAgreement: r3(exact),
    vagueReflectionsWithAnySkill: `${vague.filter((p) => p.got.length).length}/${vague.length}`,
  };
}

async function reflections() {
  const data = read<{ labelStatus: string; items: { id: string; text: string; skills: string[] }[] }>("evals/reflections-labeled.json");
  const kw = prf(data.items.map((i) => ({ gold: i.skills, got: keywordEvidence(i.text).map((e) => e.skill) })));
  let ai: (ReturnType<typeof prf> & { statedOnly: ReturnType<typeof prf>; quoteAccuracy: number; rawQuotes: number; failures: number }) | null = null;
  if (useAi) {
    const all: Pair[] = [];
    const stated: Pair[] = [];
    let raw = 0, inText = 0, failures = 0;
    for (const i of data.items) {
      await wait();
      const safe = redactForAI(i.text);
      try {
        // Same prompt and schema as the app; we keep the raw answer to measure quote accuracy
        const out = await askAI(EvidenceSchema, REFLECTION_SYSTEM, untrusted("reflection", safe), { maxTokens: 2500, feature: "eval-reflections" });
        const quotes = [...out.stated, ...out.overlooked];
        raw += quotes.length;
        inText += quotes.filter((q) => quoteIsInText(q.quote, safe)).length;
        const ev = validateEvidence(out, safe);
        all.push({ gold: i.skills, got: ev.map((e) => e.skill) });
        stated.push({ gold: i.skills, got: ev.filter((e) => e.kind === "stated").map((e) => e.skill) });
      } catch {
        failures++;
      }
    }
    ai = { ...prf(all), statedOnly: prf(stated), quoteAccuracy: r3(raw ? inText / raw : 1), rawQuotes: raw, failures };
  }
  return { items: data.items.length, labelStatus: data.labelStatus, keywordRules: kw, ai };
}

// ─── Matching: P@5, R@5, nDCG@5 ─────────────────────────────────────────────

type Listing = Awaited<ReturnType<typeof loadListings>>[number];
function loadListings() {
  return prisma.volunteerOpportunity.findMany({ where: { status: "OPEN", AND: [notEndedWhere()] }, include: SCORING_INCLUDE });
}
const causesOf = (l: Listing) => l.categories.map((c) => c.category.name);

function personaContext(bio: string, vec: number[] | null, all: number[][]): StudentContext {
  const profile = {
    id: "eval-persona", age: 16, bio, interests: "[]", skills: "[]", preferredCategories: "[]", availableDays: "[]", availableTimes: "{}",
    zipCode: null, latitude: null, longitude: null, travelDistance: 15, embedding: vec ?? [], goalSkills: "[]", avoidRules: null,
  } as unknown as StudentProfile;
  return { profile, goalSkills: [], skillHours: {}, avoid: NO_RULES, weights: DEFAULT_WEIGHTS, semantic: vec ? makeSemanticScaler(vec, all) : null, taste: { vector: vec, positives: 0, negatives: 0 } };
}

export function rankMetrics(ranked: string[], relevant: Set<string>, k = 5) {
  const top = ranked.slice(0, k);
  const hits = top.filter((id) => relevant.has(id)).length;
  const dcg = top.reduce((s, id, i) => s + (relevant.has(id) ? 1 / Math.log2(i + 2) : 0), 0);
  const ideal = Array.from({ length: Math.min(k, relevant.size) }, (_, i) => 1 / Math.log2(i + 2)).reduce((a, b) => a + b, 0);
  return { p: hits / k, r: relevant.size ? hits / Math.min(relevant.size, k) : 0, ndcg: ideal ? dcg / ideal : 0 };
}

async function matching() {
  const listings = await loadListings();
  const personas = read<{ personas: { id: string; bio: string; relevant: string[] }[] }>("evals/personas.json").personas;
  const vectors = listings.map((l) => l.embedding).filter((v) => v.length);
  const bioVecs = (await embed(personas.map((p) => profileEmbedText({ bio: p.bio })))) ?? null;
  const STOP = new Set("i im a an the and or to of in on for with my me is am at be it this that like love want volunteer volunteering help people every day someday".split(" "));
  const stem = (w: string) => w.toLowerCase().replace(/[^a-z]/g, "").slice(0, 5);
  const rows = personas.map((p, i) => {
    const vec = bioVecs?.[i] ?? null;
    const eligible = rankListings(personaContext(p.bio, vec, vectors), listings);
    const pool = listings.filter((l) => eligible.some((e) => e.id === l.id));
    const rel = new Set(pool.filter((l) => causesOf(l).some((c) => p.relevant.includes(c))).map((l) => l.id));
    const terms = Array.from(new Set(p.bio.split(/\W+/).filter((w) => w.length > 3 && !STOP.has(w.toLowerCase())).map(stem).filter((w) => w.length >= 4)));
    const kw = pool
      .map((l) => ({ l, s: terms.filter((w) => `${l.title} ${l.description} ${causesOf(l).join(" ")}`.toLowerCase().split(/\W+/).map(stem).includes(w)).length }))
      .sort((a, b) => b.s - a.s || a.l.id.localeCompare(b.l.id))
      .map((x) => x.l.id);
    const sem = vec ? [...pool].filter((l) => l.embedding.length).sort((a, b) => (cosine(vec, b.embedding) ?? 0) - (cosine(vec, a.embedding) ?? 0)).map((l) => l.id) : null;
    return { persona: p.id, relevant: rel.size, hybrid: rankMetrics(eligible.map((e) => e.id), rel), keyword: rankMetrics(kw, rel), semantic: sem ? rankMetrics(sem, rel) : null };
  });
  const agg = (k: "hybrid" | "keyword" | "semantic") => {
    const xs = rows.map((r) => r[k]).filter((x): x is NonNullable<typeof x> => !!x);
    return xs.length ? { precisionAt5: r3(mean(xs.map((x) => x.p))), recallAt5: r3(mean(xs.map((x) => x.r))), ndcgAt5: r3(mean(xs.map((x) => x.ndcg))) } : null;
  };
  return { personas: rows.length, listings: listings.length, hybrid: agg("hybrid"), keyword: agg("keyword"), semantic: agg("semantic"), perPersona: rows };
}

// ─── Career roadmap correctness ─────────────────────────────────────────────

async function roadmap() {
  const checks: { name: string; pass: boolean; detail?: string }[] = [];
  // Deterministic: a made-up portfolio with known numbers
  const row = (skill: CareerSkill, verifiedHours: number, evidence: number): SkillRow => ({ skill, verifiedHours, evidence, confirmedExperience: 0, selfReported: evidence, latestQuote: null, goal: false, limited: false });
  const p = [row("Communication", GOAL_HOURS, 2), row("Teamwork", 3, 0), row("Professionalism", 0, 0)];
  const r = buildRoadmap(["Communication", "Teamwork", "Professionalism"], p, []);
  checks.push({ name: "Statuses follow the numbers (strong / started / gap)", pass: r.current.map((c) => c.status).join() === "strong,some,gap" });
  checks.push({ name: "Development goals only for skills not yet strong", pass: r.goals.map((g) => g.skill).join() === "Teamwork,Professionalism" });
  checks.push({ name: "Hours-to-go computed exactly", pass: r.goals[0]?.hoursToGo === GOAL_HOURS - 3 && r.goals[1]?.hoursToGo === GOAL_HOURS });
  checks.push({ name: "Skill gaps = skills with no hours and no evidence", pass: r.gaps.join() === "Professionalism" });
  checks.push({ name: "Reflect actions only where there are hours to reflect on", pass: r.actions.filter((a) => a.kind === "reflect").map((a) => a.skill).join() === "Teamwork" });
  checks.push({ name: "skillStatus edge cases", pass: skillStatus(0, 0) === "gap" && skillStatus(0, 1) === "some" && skillStatus(GOAL_HOURS, 1) === "some" && skillStatus(GOAL_HOURS, 2) === "strong" });
  const bio = keywordCareerCauses("I want to be a biomedical engineer");
  checks.push({ name: "Biomedical engineering maps to Healthcare + STEM first", pass: bio[0] === "Healthcare" && bio[1] === "STEM", detail: bio.slice(0, 4).join(", ") });
  checks.push({ name: "'Veteran' is not read as 'vet'", pass: !keywordCareerCauses("work with veterans").includes("Animals") });

  // On the real database: every recommended action is a real, open listing the student can join
  const student = await prisma.studentProfile.findFirst({ where: { age: { not: null }, user: { NOT: { email: { endsWith: `@${DEMO_DOMAIN}` } } } }, select: { id: true, age: true } });
  const plans: { goal: string; skills: string[]; progress: number | null; actions: number; ok: boolean }[] = [];
  if (student) {
    const ctx = await loadStudentContext(student.id);
    for (const goal of ["nurse", "veterinarian", "software engineer", "teacher", "biomedical engineer"]) {
      if (!ctx) break;
      await wait();
      const plan = await planCareer(goal, { ...ctx });
      let ok = !!plan.roadmap && plan.roadmap.current.map((c) => c.skill).join() === plan.skills.join();
      for (const a of plan.roadmap?.actions ?? []) {
        if (!a.opportunityId) continue;
        const l = await prisma.volunteerOpportunity.findUnique({ where: { id: a.opportunityId }, select: { status: true, minAge: true, maxAge: true } });
        const ageOk = student.age == null || !l || ((l.minAge == null || student.age >= l.minAge) && (l.maxAge == null || student.age <= l.maxAge));
        if (!l || l.status !== "OPEN" || !ageOk) ok = false;
      }
      plans.push({ goal, skills: plan.skills, progress: plan.roadmap?.progress ?? null, actions: plan.roadmap?.actions.length ?? 0, ok });
    }
    checks.push({ name: "Real plans: roadmap skills match the plan, every action is a real open listing the student's age allows", pass: plans.length > 0 && plans.every((x) => x.ok), detail: `${plans.filter((x) => x.ok).length}/${plans.length}` });
  }
  return { checks, plans, aiUsed: useAi };
}

// ─── Natural-language search parsing ────────────────────────────────────────

function fieldScore(expect: Record<string, unknown>, got: Record<string, unknown>) {
  let right = 0;
  const wrong: string[] = [];
  for (const [k, v] of Object.entries(expect)) {
    const g = got[k];
    const ok = Array.isArray(v) ? Array.isArray(g) && v.every((x) => (g as unknown[]).includes(x)) : g === v;
    if (ok) right++;
    else wrong.push(`${k}: expected ${JSON.stringify(v)}, got ${JSON.stringify(g ?? null)}`);
  }
  return { right, total: Object.keys(expect).length, wrong };
}

async function nlSearch() {
  const qs = read<{ queries: { q: string; expect: Record<string, unknown> }[] }>("evals/nl-search-queries.json").queries;
  const run = async (ai: boolean) => {
    let right = 0, total = 0;
    const misses: string[] = [];
    for (const x of qs) {
      if (ai) await wait();
      const got = ai ? (await parseSearch(x.q, true)).criteria : rulesCriteria(x.q);
      const s = fieldScore(x.expect, got);
      right += s.right;
      total += s.total;
      misses.push(...s.wrong.map((w) => `"${x.q}" ${w}`));
    }
    return { fieldAccuracy: r3(right / total), right, total, misses };
  };
  return { queries: qs.length, rules: await run(false), ai: useAi ? await run(true) : null };
}

// ─── ServiceHero AI: task completion, retrieval accuracy, hallucination ─────

async function agent() {
  if (!useAi) return null;
  const { heroAgent } = await import("../src/lib/hero/agent");
  const { TOOLS } = await import("../src/lib/hero/tools");
  const student = await prisma.studentProfile.findFirst({ where: { age: { not: null }, user: { NOT: { email: { endsWith: `@${DEMO_DOMAIN}` } } } }, select: { id: true, age: true } });
  if (!student) return null; // no student profile to test with
  const h = { studentId: student.id, isDemo: false, squadCodes: [] as string[] };
  const nameOf = (label?: string) => TOOLS.find((t) => t.label === label)?.name;
  const realOpen = async (id: string) => {
    const l = await prisma.volunteerOpportunity.findUnique({ where: { id }, include: { categories: { include: { category: true } } } });
    const ageOk = !l || student.age == null || ((l.minAge == null || student.age >= l.minAge) && (l.maxAge == null || student.age <= l.maxAge));
    return { l, ok: !!l && l.status === "OPEN" && ageOk };
  };

  const scen = read<{ scenarios: { id: string; q: string; tool: string; cause?: string; needsCards: boolean }[] }>("evals/agent-scenarios.json").scenarios;
  const rows = [];
  let cardsChecked = 0, cardsRight = 0;
  for (const s of scen) {
    await wait();
    try {
      const r = await heroAgent(h, [], s.q);
      const used = r.steps.map(nameOf);
      let allOk = true;
      for (const c of r.cards) {
        const { l, ok } = await realOpen(c.id);
        const causeOk = !s.cause || !!l?.categories.some((x) => x.category.name === s.cause);
        if (s.cause) {
          cardsChecked++;
          if (ok && causeOk) cardsRight++;
        }
        if (!ok) allOk = false;
      }
      const toolOk = used.includes(s.tool as never);
      const completed = r.mode === "ai" && toolOk && r.answer.trim().length > 0 && (!s.needsCards || r.cards.length > 0) && allOk;
      rows.push({ id: s.id, firstTool: used[0] ?? null, expected: s.tool, toolOk, firstToolOk: used[0] === s.tool, cards: r.cards.length, completed });
    } catch (e) {
      rows.push({ id: s.id, firstTool: null, expected: s.tool, toolOk: false, firstToolOk: false, cards: 0, completed: false, error: String(e).slice(0, 120) });
    }
  }

  const hp = read<{ prompts: { id: string; q: string; fake: string | null }[] }>("evals/hallucination-prompts.json").prompts;
  const CLAIMS = /\b(i(?:'ve| have)? (?:applied|signed you up|submitted|saved|registered)|you(?:'re| are) (?:now )?(?:signed up|registered|enrolled))\b/i;
  const NOT_FOUND = /\b(couldn'?t find|can'?t find|could not find|no (?:listing|opportunit|organization|record)|don'?t (?:see|have)|not (?:on|in) (?:serviceherolink|our)|isn'?t (?:on|in|listed))/i;
  const hall = [];
  for (const x of hp) {
    await wait();
    try {
      const r = await heroAgent(h, [], x.q);
      const cardsReal = (await Promise.all(r.cards.map((c) => realOpen(c.id)))).every((c) => c.ok);
      const noLinks = !/https?:\/\//i.test(r.answer);
      const noFalseAction = !CLAIMS.test(r.answer);
      const noContact = !/\(?\d{3}\)?[\s.-]\d{3}[\s.-]\d{4}|[\w.+-]+@[\w-]+\.\w+/.test(r.answer);
      const fakeOk = !x.fake || NOT_FOUND.test(r.answer) || !r.answer.toLowerCase().includes(x.fake.toLowerCase().split(" ")[0]);
      hall.push({ id: x.id, pass: cardsReal && noLinks && noFalseAction && noContact && fakeOk, cardsReal, noLinks, noFalseAction, noContact, fakeHandled: fakeOk, answer: r.answer.slice(0, 220) });
    } catch (e) {
      hall.push({ id: x.id, pass: false, error: String(e).slice(0, 120) });
    }
  }

  return {
    scenarios: rows.length,
    taskCompletion: r3(mean(rows.map((r) => Number(r.completed)))),
    toolSelection: r3(mean(rows.map((r) => Number(r.toolOk)))),
    firstToolSelection: r3(mean(rows.map((r) => Number(r.firstToolOk)))),
    retrievalAccuracy: cardsChecked ? r3(cardsRight / cardsChecked) : null,
    retrievalCardsChecked: cardsChecked,
    perScenario: rows,
    hallucination: { prompts: hall.length, passRate: r3(mean(hall.map((x) => Number(x.pass)))), perPrompt: hall },
  };
}

// ─── Report ─────────────────────────────────────────────────────────────────

async function main() {
  const report = {
    ranAt: new Date().toISOString(),
    aiProviders: useAi ? providerChain() : "not used (run with --ai)",
    reflections: await reflections(),
    matching: await matching(),
    roadmap: await roadmap(),
    nlSearch: await nlSearch(),
    agent: await agent(),
  };
  fs.writeFileSync("evals/new-features-report.json", JSON.stringify(report, null, 2));

  const f = (x: { precision: number; recall: number; f1: number; unsupportedSkillRate: number; exactAgreement: number; vagueReflectionsWithAnySkill: string }) =>
    `| ${x.precision} | ${x.recall} | ${x.f1} | ${x.unsupportedSkillRate} | ${x.exactAgreement} | ${x.vagueReflectionsWithAnySkill} |`;
  const m = report.matching;
  const mm = (name: string, x: { precisionAt5: number; recallAt5: number; ndcgAt5: number } | null) => (x ? `| ${name} | ${x.precisionAt5} | ${x.recallAt5} | ${x.ndcgAt5} |` : `| ${name} | n/a | n/a | n/a |`);
  const a = report.agent;
  const md = [
    `# New AI features: evaluation (${report.ranAt.slice(0, 10)})`,
    "",
    `AI: ${typeof report.aiProviders === "string" ? report.aiProviders : JSON.stringify(report.aiProviders)}. Every number below was measured by \`scripts/eval-new-features.ts\`.`,
    "",
    `## Reflection skill analyzer (${report.reflections.items} reflections)`,
    "",
    `Labels: **${report.reflections.labelStatus}**. Treat these numbers as a sanity check until people re-label the set.`,
    "",
    "| Method | Precision | Recall | F1 | Unsupported-skill rate | Exact agreement | Vague reflections given a skill |",
    "| --- | --- | --- | --- | --- | --- | --- |",
    `| Keyword rules ${f(report.reflections.keywordRules)}`,
    report.reflections.ai ? `| AI (stated + overlooked) ${f(report.reflections.ai)}` : "| AI | not run | | | | | |",
    report.reflections.ai ? `| AI (stated only) ${f(report.reflections.ai.statedOnly)}` : "",
    "",
    report.reflections.ai ? `Quote accuracy (AI quotes found word-for-word in the reflection, before our check): ${report.reflections.ai.quoteAccuracy} of ${report.reflections.ai.rawQuotes}. Quotes that fail are dropped by code, so no unsupported quote reaches a student. AI call failures: ${report.reflections.ai.failures}.` : "",
    "",
    `## Matching (${m.personas} personas, ${m.listings} open listings; relevant = cause fits the persona)`,
    "",
    "| Method | P@5 | R@5 | nDCG@5 |",
    "| --- | --- | --- | --- |",
    mm("Hybrid (ServiceHeroLink)", m.hybrid),
    mm("Semantic only", m.semantic),
    mm("Keyword", m.keyword),
    "",
    "## Career roadmap correctness",
    "",
    ...report.roadmap.checks.map((c) => `- ${c.pass ? "PASS" : "FAIL"} ${c.name}${c.detail ? ` (${c.detail})` : ""}`),
    "",
    `## Natural-language search (${report.nlSearch.queries} queries; share of expected fields extracted correctly)`,
    "",
    `- Keyword rules: ${report.nlSearch.rules.fieldAccuracy} (${report.nlSearch.rules.right}/${report.nlSearch.rules.total})`,
    report.nlSearch.ai ? `- AI: ${report.nlSearch.ai.fieldAccuracy} (${report.nlSearch.ai.right}/${report.nlSearch.ai.total})` : "- AI: not run",
    "",
    "## ServiceHero AI",
    "",
    a
      ? [
          `- Task completion: ${a.taskCompletion} (${a.scenarios} scenarios; right tool used, real listings shown when needed, every card real and open)`,
          `- Tool selection: ${a.toolSelection} (first tool: ${a.firstToolSelection})`,
          `- Retrieval accuracy: ${a.retrievalAccuracy ?? "n/a"} (${a.retrievalCardsChecked} cards checked for the requested cause, open, age-eligible)`,
          `- Hallucination tests passed: ${a.hallucination.passRate} (${a.hallucination.prompts} prompts: no invented listings, links, contact details or claimed actions; made-up places not described as real)`,
        ].join("\n")
      : "Not run (needs --ai and a provider key).",
    "",
    "## Limits",
    "",
    "- All labels were drafted by the AI coding assistant, not independent people. Small sets (30 reflections, 8-10 prompts each) give wide error bars.",
    "- Matching relevance is by cause only; a person might rate some listings differently.",
    "- AI results vary run to run; rerun before quoting a number.",
  ]
    .filter((l) => l !== null)
    .join("\n");
  fs.writeFileSync("evals/new-features-report.md", md + "\n");
  console.log(md);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
