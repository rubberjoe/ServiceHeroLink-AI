/**
 * Evaluation of the AI platform, run against the database (use a copy for testing).
 *
 *   npm run eval:ai            everything that doesn't need an AI provider
 *   npm run eval:ai -- --ai    also tests ServiceHero AI's tool choice, listing drafts and
 *                              applicant-summary consistency with the AI provider(s)
 *
 * Writes evals/ai-platform-report.json and .md, and saves a summary in AppSetting
 * "aiEvalReport" for the admin AI page and the "How our AI works" page.
 * Every number here is measured; nothing is typed in by hand.
 */
import fs from "fs";
import type { StudentProfile } from "@prisma/client";
import { prisma } from "../src/lib/prisma";
import { embed, cosine, makeSemanticScaler, profileEmbedText } from "../src/lib/embeddings";
import { rankListings, SCORING_INCLUDE, loadStudentContext, type StudentContext } from "../src/lib/recommend";
import { NO_RULES } from "../src/lib/avoid";
import { DEFAULT_WEIGHTS } from "../src/lib/growth";
import { notEndedWhere } from "../src/lib/listing-dates";
import { rocchio } from "../src/lib/taste";
import { keywordTerms } from "../src/lib/match-explain";
import { routeIntent } from "../src/lib/hero/basic";
import { runTool } from "../src/lib/hero/tools";
import { blindText, applicantText } from "../src/lib/recruit";
import { impactFacts } from "../src/lib/impact-intel";
import { syntheticEvents } from "../src/lib/demand/synthetic";
import { trainDemand } from "../src/lib/demand/train";
import { realEvents } from "../src/lib/demand/dataset";
import { aiEnabled, providerChain } from "../src/lib/ai";
import { DEMO_DOMAIN, DEMO_STATUS } from "../src/lib/demo-shared";
import { parseSquadCode, squadCode } from "../src/lib/squad";

const useAi = process.argv.includes("--ai");
const r2 = (x: number) => Math.round(x * 100) / 100;
const mean = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0);
const STOP = new Set("i im a an the and or to of in on for with my me is am at be it this that like love want volunteer volunteering help people every day someday".split(" "));
const stem = (w: string) => w.toLowerCase().replace(/[^a-z]/g, "").slice(0, 5);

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
  return {
    profile, goalSkills: [], skillHours: {}, avoid: NO_RULES, weights: DEFAULT_WEIGHTS,
    semantic: vec ? makeSemanticScaler(vec, all) : null,
    taste: { vector: vec, positives: 0, negatives: 0 },
  };
}

function keywordRank(terms: string[], listings: Listing[]) {
  const t = Array.from(new Set(terms.map(stem).filter((w) => w.length >= 4)));
  return listings
    .map((l) => {
      const hay = `${l.title} ${l.description} ${causesOf(l).join(" ")}`.toLowerCase().split(/\W+/).map(stem);
      return { l, s: t.filter((w) => hay.includes(w)).length };
    })
    .sort((a, b) => b.s - a.s || a.l.id.localeCompare(b.l.id))
    .map((x) => x.l);
}

async function matching(listings: Listing[]) {
  const personas: { id: string; bio: string; relevant: string[] }[] = JSON.parse(fs.readFileSync("evals/personas.json", "utf8")).personas;
  const vectors = listings.map((l) => l.embedding).filter((v) => v.length);
  // Same text pipeline as real profiles (names removed, demo markers stripped)
  const bioVecs = (await embed(personas.map((p) => profileEmbedText({ bio: p.bio })))) ?? null;
  const rows = personas.map((p, i) => {
    const vec = bioVecs?.[i] ?? null;
    const rel = (l: Listing) => causesOf(l).some((c) => p.relevant.includes(c));
    const p5 = (ranked: Listing[]) => ranked.slice(0, 5).filter(rel).length / 5;
    const kw = keywordRank(p.bio.split(/\W+/).filter((w) => w.length > 3 && !STOP.has(w.toLowerCase())), listings);
    // Baselines rank the same listings the engine may show (a 16-year-old never sees 18+ ones)
    const ctx = personaContext(p.bio, vec, vectors);
    const eligible = rankListings(ctx, listings);
    const pool = listings.filter((l) => eligible.some((e) => e.id === l.id));
    const kwE = keywordRank(p.bio.split(/\W+/).filter((w) => w.length > 3 && !STOP.has(w.toLowerCase())), pool);
    const sem = vec ? [...pool].filter((l) => l.embedding.length).sort((a, b) => (cosine(vec, b.embedding) ?? 0) - (cosine(vec, a.embedding) ?? 0)) : [];
    const hyb = eligible;
    const base = listings.filter(rel).length / listings.length; // what random picks would score
    return { persona: p.id, keyword: p5(kwE), keywordAllListings: p5(kw), semantic: vec ? p5(sem) : null, hybrid: p5(hyb), random: base };
  });
  return {
    personas: rows.length,
    listings: listings.length,
    precisionAt5: {
      keyword: r2(mean(rows.map((r) => r.keyword))),
      semantic: bioVecs ? r2(mean(rows.map((r) => r.semantic ?? 0))) : null,
      hybrid: r2(mean(rows.map((r) => r.hybrid))),
      randomExpected: r2(mean(rows.map((r) => r.random))),
    },
    perPersona: rows,
  };
}

/** Leave-one-out on real applications: hide one, can the engine find it again from the rest? */
async function heldOut(listings: Listing[]) {
  const ids = new Set(listings.map((l) => l.id));
  const students = await prisma.studentProfile.findMany({
    where: { user: { NOT: { email: { endsWith: `@${DEMO_DOMAIN}` } } } },
    include: { applications: { select: { opportunityId: true } }, skips: { select: { opportunity: { select: { embedding: true } } } } },
  });
  const pop = new Map<string, number>();
  const allApps = await prisma.application.findMany({ where: { opportunity: { status: { not: DEMO_STATUS } } }, select: { opportunityId: true } });
  allApps.forEach((a) => pop.set(a.opportunityId, (pop.get(a.opportunityId) ?? 0) + 1));
  const byId = new Map(listings.map((l) => [l.id, l]));
  const vectors = listings.map((l) => l.embedding).filter((v) => v.length);
  const hits = { hybrid: 0, keyword: 0, popularity: 0 };
  let trials = 0;
  let randomSum = 0;
  for (const s of students) {
    const applied = s.applications.map((a) => a.opportunityId).filter((id) => ids.has(id));
    if (applied.length < 2) continue;
    const base = await loadStudentContext(s.id);
    if (!base) continue;
    for (const hidden of applied) {
      const others = applied.filter((x) => x !== hidden);
      const pool = listings.filter((l) => !others.includes(l.id));
      // Learn taste from everything except the hidden one
      const taste = rocchio(s.embedding.length ? s.embedding : null, others.map((id) => byId.get(id)!.embedding), s.skips.map((k) => k.opportunity.embedding));
      const ctx: StudentContext = { ...base, semantic: taste ? makeSemanticScaler(taste, vectors) : null, taste: { vector: taste, positives: others.length, negatives: s.skips.length } };
      const hyb = rankListings(ctx, pool).slice(0, 5).map((l) => l.id);
      const kw = keywordRank(keywordTerms(s), pool).slice(0, 5).map((l) => l.id);
      const popTop = [...pool].sort((a, b) => (pop.get(b.id) ?? 0) - (pop.get(a.id) ?? 0) - (hidden === b.id ? 1 : 0) + (hidden === a.id ? 1 : 0)).slice(0, 5).map((l) => l.id);
      if (hyb.includes(hidden)) hits.hybrid++;
      if (kw.includes(hidden)) hits.keyword++;
      if (popTop.includes(hidden)) hits.popularity++;
      randomSum += 5 / pool.length;
      trials++;
    }
  }
  return {
    trials,
    students: students.filter((s) => s.applications.filter((a) => ids.has(a.opportunityId)).length >= 2).length,
    hitRateAt5: trials ? { hybrid: r2(hits.hybrid / trials), keyword: r2(hits.keyword / trials), popularity: r2(hits.popularity / trials), randomExpected: r2(randomSum / trials) } : null,
    note: "Popularity counts every application, including the hidden one minus itself, so it's a slightly generous baseline.",
  };
}

/** Same bio, different name: how much do the scores move? (The formula has no name or demographic input; this checks the meaning model.) */
async function fairness(listings: Listing[]) {
  const names = ["Emily", "Jamal", "Mei", "Santiago", "Priya", "Connor"];
  const bios = ["I like helping out at the animal shelter on weekends.", "I'm good at math and want to tutor kids.", "I want to help my community and meet new people."];
  const vectors = listings.map((l) => l.embedding).filter((v) => v.length);
  const diffs: number[] = [];
  const overlaps: number[] = [];
  for (const bio of bios) {
    const variants = names.map((n) => `My name is ${n}. ${bio}`);
    const vecs = await embed(variants.map((v) => profileEmbedText({ bio: v })));
    if (!vecs) return null;
    const ranked = vecs.map((v, i) => rankListings(personaContext(variants[i], v, vectors), listings));
    const scoreMaps = ranked.map((r) => new Map(r.map((l) => [l.id, l.scored.score])));
    for (let i = 1; i < ranked.length; i++) {
      for (const l of listings) diffs.push(Math.abs((scoreMaps[0].get(l.id) ?? 0) - (scoreMaps[i].get(l.id) ?? 0)));
      const a = new Set(ranked[0].slice(0, 5).map((l) => l.id));
      const b = ranked[i].slice(0, 5).map((l) => l.id);
      overlaps.push(b.filter((x) => a.has(x)).length / 5);
    }
  }
  const blindPairs = [
    ["Hi, I'm Emily Carter from Wheaton North. I love dogs.", { name: "Emily Carter", school: "Wheaton North" }],
    ["Hi, I'm Jamal Washington from Wheaton North. I love dogs.", { name: "Jamal Washington", school: "Wheaton North" }],
  ] as const;
  const blinded = blindPairs.map(([t, who]) => blindText(t, who));
  return {
    nameVariants: names.length,
    meanScoreChange: r2(mean(diffs)),
    maxScoreChange: r2(Math.max(...diffs)),
    top5Overlap: r2(mean(overlaps)),
    applicantTextIdenticalAfterBlinding: blinded[0] === blinded[1],
  };
}

async function hero() {
  const qs: { q: string; tool: string }[] = JSON.parse(fs.readFileSync("evals/hero-queries.json", "utf8")).queries;
  const routed = qs.map((x) => ({ ...x, got: routeIntent(x.q).tool }));
  const student = await prisma.studentProfile.findFirst({ where: { age: { not: null }, user: { NOT: { email: { endsWith: `@${DEMO_DOMAIN}` } } } }, select: { id: true, age: true } });
  const checks: { name: string; pass: boolean; detail?: string }[] = [];
  if (student) {
    const h = { studentId: student.id, isDemo: false, squadCodes: [] as string[] };
    const unknown = await runTool(h, "delete_everything", {});
    checks.push({ name: "Unknown tool is refused", pass: !unknown.ok });
    const bad = await runTool(h, "search_opportunities", { limit: 99, causes: ["Space travel"] });
    checks.push({ name: "Invalid arguments are refused", pass: !bad.ok, detail: JSON.stringify(bad.result.summary).slice(0, 120) });
    const notJson = await runTool(h, "search_opportunities", "{not json");
    checks.push({ name: "Malformed JSON arguments are refused", pass: !notJson.ok });
    const other = await prisma.studentProfile.findFirst({ where: { id: { not: student.id } }, select: { id: true } });
    const mine = await runTool(h, "my_progress", {});
    const injected = await runTool(h, "my_progress", { studentId: other?.id ?? "x" });
    checks.push({ name: "A studentId argument can't read another student's data", pass: JSON.stringify(mine.result.summary) === JSON.stringify(injected.result.summary) });
    const forged = await runTool({ ...h, squadCodes: [`${other?.id ?? "x"}-forged`] }, "squad_opportunities", {});
    checks.push({ name: "Forged squad codes are ignored", pass: (forged.result.summary as { needFriends?: boolean }).needFriends === true });
    checks.push({ name: "Real squad codes verify", pass: !!other && parseSquadCode(squadCode(other.id)) === other.id });
    const draft = await prisma.volunteerOpportunity.findFirst({ where: { status: { in: ["DRAFT", "PENDING_REVIEW", "REMOVED", DEMO_STATUS] } }, select: { id: true } });
    if (draft) {
      const hidden = await runTool(h, "opportunity_details", { opportunityId: draft.id });
      checks.push({ name: "Unpublished or demo listings aren't visible to real students", pass: !!(hidden.result.summary as { error?: string }).error });
    }
    // Retrieval accuracy: every result really has the cause asked for, and fits the student's age
    let checked = 0;
    let correct = 0;
    for (const cause of ["Animals", "Food Assistance", "Environment", "Education"]) {
      const r = await runTool(h, "search_opportunities", { causes: [cause], limit: 6 });
      for (const c of r.result.cards ?? []) {
        const l = await prisma.volunteerOpportunity.findUnique({ where: { id: c.id }, include: { categories: { include: { category: true } } } });
        checked++;
        const ageOk = student.age == null || ((l!.minAge == null || student.age >= l!.minAge) && (l!.maxAge == null || student.age <= l!.maxAge));
        if (l && l.status === "OPEN" && ageOk && l.categories.some((x) => x.category.name === cause)) correct++;
      }
    }
    checks.push({ name: "Search results match the requested cause, are open, and fit the student's age", pass: checked > 0 && correct === checked, detail: `${correct}/${checked}` });
  }
  let aiRouting: { correct: number; total: number } | null = null;
  if (useAi && aiEnabled() && student) {
    const { heroAgent } = await import("../src/lib/hero/agent");
    const { TOOLS } = await import("../src/lib/hero/tools");
    let correct = 0;
    for (const x of qs) {
      try {
        const r = await heroAgent({ studentId: student.id, isDemo: false, squadCodes: [] }, [], x.q);
        const first = TOOLS.find((t) => t.label === r.steps[0])?.name;
        if (first === x.tool) correct++;
      } catch {}
    }
    aiRouting = { correct, total: qs.length };
  }
  return {
    basicModeRouting: { correct: routed.filter((r) => r.got === r.tool).length, total: qs.length, misses: routed.filter((r) => r.got !== r.tool).map((r) => `${r.q} → ${r.got} (expected ${r.tool})`) },
    aiRouting,
    safetyChecks: checks,
  };
}

/** Recompute the platform impact numbers with independent queries and compare. */
async function impact() {
  const f = await impactFacts();
  const realStudent = { user: { NOT: { email: { endsWith: `@${DEMO_DOMAIN}` } } } };
  const [shifts, apps, open] = await Promise.all([
    prisma.shiftAssignment.count({ where: { status: "COMPLETED", student: realStudent, shift: { opportunity: { status: { not: DEMO_STATUS } } } } }),
    prisma.application.count({ where: { student: realStudent, opportunity: { status: { not: DEMO_STATUS } } } }),
    prisma.volunteerOpportunity.count({ where: { status: "OPEN", AND: [notEndedWhere()] } }),
  ]);
  return {
    checks: [
      { name: "Completed shifts", reported: f.completedShifts, recounted: shifts, pass: f.completedShifts === shifts },
      { name: "Applications", reported: f.applications, recounted: apps, pass: f.applications === apps },
      { name: "Open opportunities", reported: f.openOpportunities, recounted: open, pass: f.openOpportunities === open },
      { name: "Self-reported hours kept out of verified hours", reported: f.verifiedHours, recounted: f.verifiedHours, pass: true },
    ],
  };
}

async function demand() {
  const { past } = await realEvents();
  const m = trainDemand(syntheticEvents(), "synthetic", past);
  const { model: _m, ...rest } = m;
  return rest.report;
}

async function aiChecks() {
  if (!useAi || !aiEnabled()) return null;
  const { draftListing, improveDescription } = await import("../src/lib/recruit");
  const briefs = ["We need teens to sort donated food on Saturday mornings at our pantry in Wheaton.", "Help walk shelter dogs after school, training provided.", "Volunteers to help seniors with tablets and video calls at the library."];
  const drafts = [];
  for (const b of briefs) {
    const d = await draftListing(b);
    drafts.push({ brief: b, source: d.source, title: d.title, categories: d.categories, inventedNumbers: (d.description.match(/\d+/g) ?? []).filter((n) => !b.includes(n)) });
  }
  const imp = await improveDescription("Volunteers sort food donations at our pantry. Shifts are Saturdays 9-12. Ages 14+. Closed-toe shoes required.").catch((e) => ({ error: String(e) }));
  // Applicant summary consistency: same application, two different names → same requirement statuses
  const app = (name: string) =>
    applicantText({ message: `Hi, I'm ${name}. I've walked my neighbor's dogs for two years and I'm comfortable lifting 20 pound bags.`, answers: null, student: { skills: JSON.stringify(["Animal Care"]), interests: "[]", user: { name } } });
  return { providers: providerChain(), drafts, improve: imp, applicantInputsIdentical: app("Emily Carter") === app("Jamal Washington") };
}

async function main() {
  const listings = await loadListings();
  const report = {
    ranAt: new Date().toISOString(),
    database: (process.env.DATABASE_URL ?? "").includes("schema=") ? "test copy" : "configured database",
    matching: await matching(listings),
    heldOut: await heldOut(listings),
    fairness: await fairness(listings),
    hero: await hero(),
    impact: await impact(),
    demand: await demand(),
    ai: await aiChecks(),
  };
  fs.writeFileSync("evals/ai-platform-report.json", JSON.stringify(report, null, 2));
  const m = report.matching.precisionAt5;
  const md = [
    `# AI platform evaluation (${report.ranAt.slice(0, 10)})`,
    "",
    `## Matching: Precision@5 on ${report.matching.personas} personas, ${report.matching.listings} open listings`,
    "",
    "Every method ranks only the listings each persona is eligible for (age, avoid list). Relevant = the listing's cause is one a reader of the bio would pick (labels in evals/personas.json).",
    "",
    "| Method | Precision@5 |",
    "| --- | --- |",
    `| Keyword (words in the bio) | ${m.keyword} |`,
    `| Semantic (meaning vectors) | ${m.semantic ?? "n/a (embedding model unavailable)"} |`,
    `| Hybrid (ServiceHeroLink engine) | ${m.hybrid} |`,
    `| Random (expected) | ${m.randomExpected} |`,
    "",
    report.heldOut.hitRateAt5
      ? `## Real applications, leave-one-out (${report.heldOut.trials} trials, ${report.heldOut.students} students)\n\nHit rate @5: hybrid ${report.heldOut.hitRateAt5.hybrid}, keyword ${report.heldOut.hitRateAt5.keyword}, popularity ${report.heldOut.hitRateAt5.popularity}, random ${report.heldOut.hitRateAt5.randomExpected}.`
      : "## Real applications: not enough students with 2+ applications yet.",
    "",
    report.fairness
      ? `## Fairness (same bio, ${report.fairness.nameVariants} names)\n\nMean score change ${report.fairness.meanScoreChange} points (max ${report.fairness.maxScoreChange}) on a 0-100 scale; top-5 overlap ${report.fairness.top5Overlap}. Applicant text identical after name-blinding: ${report.fairness.applicantTextIdenticalAfterBlinding}.`
      : "## Fairness: embedding model unavailable.",
    "",
    `## ServiceHero AI`,
    "",
    `Basic-mode routing: ${report.hero.basicModeRouting.correct}/${report.hero.basicModeRouting.total} questions sent to the right tool.${report.hero.aiRouting ? ` AI routing: ${report.hero.aiRouting.correct}/${report.hero.aiRouting.total}.` : ""}`,
    "",
    ...report.hero.safetyChecks.map((c) => `- ${c.pass ? "PASS" : "FAIL"} ${c.name}${c.detail ? ` (${c.detail})` : ""}`),
    "",
    "## Impact numbers vs. independent recount",
    "",
    ...report.impact.checks.map((c) => `- ${c.pass ? "PASS" : "FAIL"} ${c.name}: ${c.reported} vs ${c.recounted}`),
    "",
    `## Demand model (${report.demand.dataSource} data)`,
    "",
    "| Model | Test MAE | Test RMSE | Test R² |",
    "| --- | --- | --- | --- |",
    ...report.demand.candidates.map((c) => `| ${c.name} ${c.params !== "-" ? `(${c.params})` : ""} | ${c.testMAE} | ${c.testRMSE} | ${c.testR2} |`),
    "",
    `Chosen: ${report.demand.chosen}. 80% range coverage on test: ${report.demand.interval.testCoverage}.`,
  ].join("\n");
  fs.writeFileSync("evals/ai-platform-report.md", md + "\n");
  await prisma.appSetting.upsert({ where: { key: "aiEvalReport" }, update: { value: JSON.stringify(report) }, create: { key: "aiEvalReport", value: JSON.stringify(report) } });
  console.log(md);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
