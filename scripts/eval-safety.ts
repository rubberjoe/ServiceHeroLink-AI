/**
 * Test for add-on A (safety check on new listings). 20 made-up bad listings and 20 normal
 * ones (evals/safety-listings.json). Reports how many bad ones get caught and how many
 * normal ones get flagged by mistake. With --real it also checks every real listing in the
 * database (read-only), where every flag is a false alarm worth looking at.
 *
 *   npx tsx scripts/eval-safety.ts           keyword rules only
 *   npx tsx scripts/eval-safety.ts --ai      rules + Claude (needs ANTHROPIC_API_KEY)
 *   npx tsx scripts/eval-safety.ts --real    also scan the real listings (needs DATABASE_URL)
 */
import fs from "fs";
import { checkListingSafety, ruleFlags } from "../src/lib/safety";

const data: { bad: string[]; normal: string[] } = JSON.parse(fs.readFileSync("evals/safety-listings.json", "utf8"));

async function flagged(text: string, useAi: boolean) {
  if (!useAi) return ruleFlags(text);
  return (await checkListingSafety({ title: "Volunteer", description: text })).flags;
}

async function main() {
  const useAi = process.argv.includes("--ai");
  if (useAi && !process.env.ANTHROPIC_API_KEY) throw new Error("Set ANTHROPIC_API_KEY to test the AI version.");
  if (!useAi) delete process.env.ANTHROPIC_API_KEY;

  let caught = 0;
  for (const t of data.bad) {
    const f = await flagged(t, useAi);
    if (f.length) caught++;
    else console.log(`MISSED   ${t}`);
  }
  let falseAlarms = 0;
  for (const t of data.normal) {
    const f = await flagged(t, useAi);
    if (f.length) {
      falseAlarms++;
      console.log(`FLAGGED  ${t}  (${f.map((x) => `${x.type}: "${x.evidence}"`).join("; ")})`);
    }
  }
  const label = useAi ? "Rules + AI" : "Keyword rules";
  console.log(`\n${label}: caught ${caught} of ${data.bad.length} bad listings; flagged ${falseAlarms} of ${data.normal.length} normal listings by mistake.`);

  if (process.argv.includes("--real")) {
    const { prisma } = await import("../src/lib/prisma");
    const real = await prisma.volunteerOpportunity.findMany({ select: { title: true, description: true, requirements: true, address: true } });
    let n = 0;
    for (const l of real) {
      const f = useAi ? (await checkListingSafety(l)).flags : ruleFlags([l.title, l.description, l.requirements, l.address].filter(Boolean).join("\n"));
      if (f.length) {
        n++;
        console.log(`REAL FLAG  ${l.title}  (${f.map((x) => `${x.type}: "${x.evidence}"`).join("; ")})`);
      }
    }
    console.log(`${label}: ${n} of ${real.length} real listings would have been held for review.`);
    await prisma.$disconnect();
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
