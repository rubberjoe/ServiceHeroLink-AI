/**
 * Test for feature 5 (reflections → skill evidence). Collect 20 real reflections from
 * friends, put each in evals/reflections-gold.csv with the skills YOU think they show
 * (separated by ";"), then compare with the keyword rules and the AI.
 *
 *   npx tsx scripts/eval-reflections.ts          keyword rules
 *   npx tsx scripts/eval-reflections.ts --ai     keyword rules and AI (needs ANTHROPIC_API_KEY)
 *
 * Also counts quotes the AI gave that were NOT in the reflection (thrown out by our check).
 */
import { z } from "zod/v4";
import { askClaude, quoteIsInText, redactForAI } from "../src/lib/ai";
import { REFLECTION_SYSTEM, keywordEvidence, validateEvidence } from "../src/lib/reflections";
import { CAREER_SKILLS } from "../src/lib/skills";
import { pct, precisionRecall, readCsv, skillList } from "./lib/csv";

async function main() {
  const useAi = process.argv.includes("--ai");
  if (useAi && !process.env.ANTHROPIC_API_KEY) throw new Error("Set ANTHROPIC_API_KEY to test the AI version.");
  const rows = readCsv("evals/reflections-gold.csv").filter((r) => r.reflection && r.your_skills);
  if (!rows.length) throw new Error("Add reflections and your skill tags to evals/reflections-gold.csv first.");

  const kw = rows.map((r) => ({ gold: skillList(r.your_skills, CAREER_SKILLS), got: keywordEvidence(r.reflection).map((e) => e.skill) }));
  const k = precisionRecall(kw);
  console.log(`\n${rows.length} reflections\n\n| Method        | Precision | Recall |\n| ------------- | --------- | ------ |`);
  console.log(`| Keyword rules | ${pct(k.precision).padEnd(9)} | ${pct(k.recall).padEnd(6)} |`);

  if (useAi) {
    const schema = z.object({ evidence: z.array(z.object({ skill: z.enum(CAREER_SKILLS), quote: z.string() })) });
    let thrownOut = 0;
    const ai: { gold: string[]; got: string[] }[] = [];
    for (const r of rows) {
      const safe = redactForAI(r.reflection);
      // Same prompt as the app (extractEvidence), but we keep the raw answer to count bad quotes
      const raw = await askClaude(schema, REFLECTION_SYSTEM, safe, { maxTokens: 2000 });
      thrownOut += raw.evidence.filter((e) => !quoteIsInText(e.quote, safe)).length;
      ai.push({ gold: skillList(r.your_skills, CAREER_SKILLS), got: validateEvidence(raw.evidence, safe).map((e) => e.skill) });
    }
    const a = precisionRecall(ai);
    console.log(`| AI            | ${pct(a.precision).padEnd(9)} | ${pct(a.recall).padEnd(6)} |`);
    console.log(`\nThe quote check threw out ${thrownOut} AI quote(s) that weren't really in the reflection.`);
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
