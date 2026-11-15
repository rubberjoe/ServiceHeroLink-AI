/**
 * Step 2 of testing feature 1: compare your hand tags (evals/tagger-gold.csv) with the
 * keyword rules and with the AI tagger. Read-only on the database.
 *
 *   npx tsx scripts/eval-tagger.ts          AI tags as saved on the listings
 *   npx tsx scripts/eval-tagger.ts --live   ask the AI again now (needs ANTHROPIC_API_KEY)
 *
 * Precision: of the skills a method picked, how many you agreed with.
 * Recall: of the skills you picked, how many the method found.
 */
import { PrismaClient } from "@prisma/client";
import { aiTags, keywordTags } from "../src/lib/skill-tagger";
import { CAREER_SKILLS, parseSkillTags } from "../src/lib/skills";
import { pct, precisionRecall, readCsv, skillList } from "./lib/csv";

const prisma = new PrismaClient();

async function main() {
  const live = process.argv.includes("--live");
  const gold = readCsv("evals/tagger-gold.csv").filter((r) => r.your_skills);
  if (!gold.length) throw new Error('No hand tags yet. Run scripts/make-tagger-sheet.ts and fill in "your_skills" first.');

  const kw: { gold: string[]; got: string[] }[] = [];
  const ai: { gold: string[]; got: string[] }[] = [];
  let aiMissing = 0;
  for (const row of gold) {
    const l = await prisma.volunteerOpportunity.findUnique({ where: { id: row.id }, select: { title: true, description: true, requirements: true, skillTags: true, skillTagSource: true } });
    if (!l) continue;
    const g = skillList(row.your_skills, CAREER_SKILLS);
    kw.push({ gold: g, got: keywordTags(l).tags.map((t) => t.skill) });
    if (live) ai.push({ gold: g, got: (await aiTags(l)).tags.map((t) => t.skill) });
    else if (l.skillTagSource === "ai") ai.push({ gold: g, got: parseSkillTags(l.skillTags).map((t) => t.skill) });
    else aiMissing++;
  }

  const k = precisionRecall(kw);
  console.log(`\nCompared with your tags on ${kw.length} listings:\n`);
  console.log("| Method        | Precision | Recall |");
  console.log("| ------------- | --------- | ------ |");
  console.log(`| Keyword rules | ${pct(k.precision).padEnd(9)} | ${pct(k.recall).padEnd(6)} |`);
  if (ai.length) {
    const a = precisionRecall(ai);
    console.log(`| AI tagger     | ${pct(a.precision).padEnd(9)} | ${pct(a.recall).padEnd(6)} |`);
  }
  if (aiMissing) console.log(`\n${aiMissing} listings have no AI tags yet (add the API key and redeploy, or use --live).`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
