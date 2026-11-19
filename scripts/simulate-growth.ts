/**
 * Test for feature 2 (the growth formula). Read-only: never writes to the database.
 *
 * 20 made-up students, each with different interests and 2-3 goal skills, "pick" the top
 * recommendation 10 times in a row (3 hours each, split across the listing's skills).
 * We run that with today's scoring (fit only) and with the growth formula at a few
 * weights, then compare: balance score, goal skills reached, and average fit of the picks.
 *
 *   npx tsx scripts/simulate-growth.ts            (uses the skill tags saved on listings)
 *   npx tsx scripts/simulate-growth.ts --keywords (tags every listing with keyword rules instead)
 */
import { PrismaClient, type StudentProfile } from "@prisma/client";
import { calculateMatch } from "../src/lib/matching";
import { balance, growthScore, splitHours, type SkillHours } from "../src/lib/growth";
import { CAREER_SKILLS, GOAL_HOURS, parseSkillTags, type CareerSkill, type SkillTag } from "../src/lib/skills";
import { keywordTags } from "../src/lib/skill-tagger";
import { CAUSES, DAYS } from "../src/lib/causes";
import { SKILLS } from "../src/lib/utils";

const prisma = new PrismaClient();
const PICKS = 10;
const HOURS_PER_PICK = 3;
const STUDENTS = 20;

function rng(seed: number) {
  return () => ((seed = (seed * 1664525 + 1013904223) % 4294967296) / 4294967296);
}
function pick<T>(arr: readonly T[], n: number, r: () => number): T[] {
  const a = [...arr];
  const out: T[] = [];
  while (out.length < n && a.length) out.push(a.splice(Math.floor(r() * a.length), 1)[0]);
  return out;
}

function makeStudents(): { profile: StudentProfile; goals: CareerSkill[] }[] {
  const r = rng(2026);
  return Array.from({ length: STUDENTS }, (_, i) => {
    const profile = {
      id: `sim-${i}`,
      userId: `sim-user-${i}`,
      age: 14 + Math.floor(r() * 4),
      parentConsentAt: null,
      zipCode: "60187",
      city: "Wheaton",
      state: "IL",
      latitude: 41.8661, // Wheaton, in the middle of DuPage County
      longitude: -88.107,
      travelDistance: 10 + Math.floor(r() * 15),
      bio: null,
      availableDays: JSON.stringify(pick(DAYS, 2 + Math.floor(r() * 3), r)),
      availableTimes: null,
      interests: JSON.stringify(pick(CAUSES, 2, r)),
      skills: JSON.stringify(pick(SKILLS, 2, r)),
      preferredCategories: null,
      totalHours: 0,
      createdAt: new Date(),
      updatedAt: new Date(),
      goalSkills: null,
      avoidText: null,
      avoidRules: null,
      careerGoal: null,
      embedding: [],
      school: null,
      leaderboardOptIn: false,
      hourGoal: null,
      hourGoalLabel: null,
      hourGoalDue: null,
      recordToken: null,
      urgentAlerts: true,
      aiMemoryOn: false,
    } as StudentProfile;
    return { profile, goals: pick(CAREER_SKILLS, 2 + Math.floor(r() * 2), r) };
  });
}

type Method = { name: string; fit: number; growth: number };
const METHODS: Method[] = [
  { name: "Today's scoring (fit only)", fit: 1, growth: 0 },
  { name: "Growth formula 0.7 / 0.3", fit: 0.7, growth: 0.3 },
  { name: "Growth formula 0.6 / 0.4", fit: 0.6, growth: 0.4 },
  { name: "Growth formula 0.5 / 0.5", fit: 0.5, growth: 0.5 },
];

async function main() {
  const useKeywords = process.argv.includes("--keywords");
  const raw = await prisma.volunteerOpportunity.findMany({
    where: { status: "OPEN" },
    include: { categories: { include: { category: true } }, requiredSkills: { include: { skill: true } } },
  });
  const listings = raw.map((l) => ({ l, tags: (useKeywords || !l.skillTags ? keywordTags(l).tags : parseSkillTags(l.skillTags)) as SkillTag[] }));
  const tagSource = useKeywords ? "keyword rules (--keywords)" : `saved tags (${raw.filter((l) => l.skillTagSource === "ai").length} AI, others keyword rules)`;
  const students = makeStudents();

  console.log(`\n${listings.length} open listings, tags from ${tagSource}`);
  console.log(`${STUDENTS} made-up students x ${PICKS} picks x ${HOURS_PER_PICK} h. Goal "reached" = ${GOAL_HOURS}+ hours in that skill.\n`);

  const rows: string[][] = [];
  for (const m of METHODS) {
    let bal = 0, reached = 0, goalsTotal = 0, fitSum = 0, fitN = 0;
    for (const s of students) {
      const hours: SkillHours = {};
      const taken = new Set<string>();
      for (let k = 0; k < PICKS; k++) {
        const ranked = listings
          .filter(({ l }) => !taken.has(l.id))
          .filter(({ l }) => (l.minAge == null || s.profile.age! >= l.minAge) && (l.maxAge == null || s.profile.age! <= l.maxAge))
          .map((x) => {
            const fit = calculateMatch(s.profile, x.l, { listingCareerSkills: x.tags }).score;
            const growth = growthScore(x.tags, s.goals, hours);
            return { ...x, fit, score: m.fit * fit + m.growth * growth };
          })
          .sort((a, b) => b.score - a.score);
        const top = ranked[0];
        if (!top) break;
        taken.add(top.l.id);
        splitHours(HOURS_PER_PICK, top.tags, hours);
        fitSum += top.fit;
        fitN++;
      }
      bal += balance(hours);
      reached += s.goals.filter((g) => (hours[g] ?? 0) >= GOAL_HOURS).length;
      goalsTotal += s.goals.length;
    }
    rows.push([m.name, (bal / STUDENTS).toFixed(1), `${(reached / STUDENTS).toFixed(2)} of ${(goalsTotal / STUDENTS).toFixed(1)}`, (fitSum / fitN).toFixed(1)]);
  }

  const head = ["Average after 10 picks", "Balance score", "Goal skills reached", "Average fit of picks"];
  const w = head.map((h, i) => Math.max(h.length, ...rows.map((r) => r[i].length)));
  const line = (r: string[]) => "| " + r.map((c, i) => c.padEnd(w[i])).join(" | ") + " |";
  console.log(line(head));
  console.log("| " + w.map((n) => "-".repeat(n)).join(" | ") + " |");
  rows.forEach((r) => console.log(line(r)));
  console.log("");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
