/**
 * npm run eval:features              rules, retrieval and roadmap checks (database, no AI)
 * npm run eval:features -- --ai      also the AI parts (needs a provider key)
 * add --pace=8000                    wait 8 s between AI items (Gemini free tier is ~8-10 requests/min)
 * Writes evals/new-features-report.json and .md.
 */
import fs from "fs";
import { prisma } from "../src/lib/prisma";
import { runFeatureEval } from "../src/lib/eval-features";

const pace = Number(process.argv.find((a) => a.startsWith("--pace="))?.split("=")[1] ?? 0);
runFeatureEval({ ai: process.argv.includes("--ai"), paceMs: pace })
  .then(({ report, md }) => {
    fs.writeFileSync("evals/new-features-report.json", JSON.stringify(report, null, 2));
    fs.writeFileSync("evals/new-features-report.md", md + "\n");
    console.log(md);
  })
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
