/**
 * Test for feature 6 (career path planner). Builds a plan for 10 different careers for a
 * made-up 16-year-old with no hours yet, and checks every suggestion: each listing in a plan
 * must exist in the database and be open. Also counts plans the app had to throw away
 * because the AI named a listing it wasn't given. Read-only on the database.
 *
 *   npx tsx scripts/eval-career.ts          (AI if ANTHROPIC_API_KEY is set, keyword map otherwise)
 */
import { PrismaClient, type StudentProfile } from "@prisma/client";
import { planCareer } from "../src/lib/career";
import { DEFAULT_WEIGHTS } from "../src/lib/growth";
import { NO_RULES } from "../src/lib/avoid";
import type { StudentContext } from "../src/lib/recommend";

const prisma = new PrismaClient();
const CAREERS = [
  "I want to be a nurse",
  "software engineer",
  "elementary school teacher",
  "veterinarian",
  "lawyer",
  "start my own business",
  "social worker",
  "graphic designer",
  "firefighter",
  "biology researcher",
];

async function main() {
  const ctx: StudentContext = {
    profile: { id: "eval", age: 16, embedding: [] } as unknown as StudentProfile,
    goalSkills: [],
    skillHours: {},
    avoid: NO_RULES,
    weights: DEFAULT_WEIGHTS,
    semantic: null,
    taste: { vector: null, positives: 0, negatives: 0 },
  };
  let checked = 0, real = 0, discarded = 0, aiPlans = 0;
  for (const goal of CAREERS) {
    const plan = await planCareer(goal, ctx);
    if (plan.discardedAiPlan) discarded++;
    if (plan.source === "ai") aiPlans++;
    console.log(`\n${goal} → ${plan.skills.join(", ")} (${plan.source}${plan.discardedAiPlan ? ", AI plan thrown out" : ""})`);
    for (const s of plan.steps) {
      const l = await prisma.volunteerOpportunity.findUnique({ where: { id: s.opportunity.id }, select: { status: true, title: true } });
      const ok = !!l && l.status === "OPEN" && l.title === s.opportunity.title;
      checked++;
      if (ok) real++;
      console.log(`  ${ok ? "OK " : "BAD"} ${s.title} — ${s.opportunity.title} (${s.opportunity.organization})`);
    }
  }
  console.log(`\n${real} of ${checked} suggested listings are real, open listings. ${aiPlans} of ${CAREERS.length} plans written by AI; ${discarded} AI plan(s) thrown out by the check.`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
