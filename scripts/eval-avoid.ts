/**
 * Test for feature 3 (avoid → rules). 20 ways people say what they want to avoid, each with
 * the exact rules it should become (evals/avoid-phrases.json). A phrase counts as correct
 * only if every rule matches.
 *
 *   npx tsx scripts/eval-avoid.ts            keyword reader (no API key needed)
 *   npx tsx scripts/eval-avoid.ts --ai       Claude (needs ANTHROPIC_API_KEY)
 *   npx tsx scripts/eval-avoid.ts evals/avoid-phrases-negation.json   15 harder "not / but / only" phrases
 */
import fs from "fs";
import { cleanRules, keywordRules, rulesFromText, type AvoidRules } from "../src/lib/avoid";

type Case = { text: string; expect: Partial<AvoidRules> };
const file = process.argv.slice(2).find((a) => a.endsWith(".json")) ?? "evals/avoid-phrases.json";
const cases: Case[] = JSON.parse(fs.readFileSync(file, "utf8"));

const norm = (r: AvoidRules) => JSON.stringify({ ...r, avoidCategories: [...r.avoidCategories].sort(), avoidDays: [...r.avoidDays].sort() });

async function main() {
  const useAi = process.argv.includes("--ai");
  if (useAi && !process.env.ANTHROPIC_API_KEY) throw new Error("Set ANTHROPIC_API_KEY to test the AI version.");
  let right = 0;
  for (const c of cases) {
    const want = cleanRules(c.expect);
    const got = useAi ? (await rulesFromText(c.text)).rules : keywordRules(c.text);
    const ok = norm(got) === norm(want);
    if (ok) right++;
    console.log(`${ok ? "PASS" : "FAIL"}  "${c.text}"`);
    if (!ok) {
      for (const k of Object.keys(want) as (keyof AvoidRules)[]) {
        if (JSON.stringify(want[k]) !== JSON.stringify(got[k])) console.log(`        ${k}: wanted ${JSON.stringify(want[k])}, got ${JSON.stringify(got[k])}`);
      }
    }
  }
  console.log(`\n${useAi ? "AI" : "Keyword rules"}: ${right} of ${cases.length} phrases became the correct filter.`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
