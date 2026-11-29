/**
 * Reruns the parts of the evaluation that use only our own code: no database, no paid AI API.
 *
 *   npx tsx scripts/evidence/rerun-offline.ts
 *
 * 1. Demand forecast: trains every candidate model on the SYNTHETIC events
 *    (src/lib/demand/synthetic.ts) exactly as scripts/eval-ai-platform.ts does, and reports
 *    test MAE, the model chosen on validation, and the 80% range coverage on test.
 *    (eval-ai-platform passes the real past events only for a message; it doesn't change training.)
 * 2. ServiceHero AI basic-mode routing on evals/hero-queries.json.
 *
 * Prints JSON and writes it to evals/results/offline-rerun_<date>.json. It does not change
 * the saved reports in evals/.
 */
import fs from "fs";
import { execSync } from "child_process";
import { syntheticEvents } from "../../src/lib/demand/synthetic";
import { trainDemand } from "../../src/lib/demand/train";
import { routeIntent } from "../../src/lib/hero/basic";

const commit = execSync("git rev-parse HEAD").toString().trim();
const dirty = execSync("git status --porcelain -- src evals").toString().trim();

const m = trainDemand(syntheticEvents(), "synthetic", []);
const { candidates, chosen, chosenParams, interval, rows } = m.report;

const qs: { q: string; tool: string }[] = JSON.parse(fs.readFileSync("evals/hero-queries.json", "utf8")).queries;
const routed = qs.map((x) => ({ ...x, got: routeIntent(x.q).tool }));

const out = {
  ranAt: new Date().toISOString(),
  gitCommit: commit,
  uncommittedChangesInSrcOrEvals: dirty || "none",
  command: "npx tsx scripts/evidence/rerun-offline.ts",
  paidApiCalls: 0,
  database: "not used",
  demand: { dataSource: "synthetic", rows, chosen, chosenParams, interval, candidates },
  heroBasicRouting: {
    correct: routed.filter((r) => r.got === r.tool).length,
    total: qs.length,
    misses: routed.filter((r) => r.got !== r.tool).map((r) => ({ q: r.q, got: r.got, expected: r.tool })),
  },
};

fs.mkdirSync("evals/results", { recursive: true });
const file = `evals/results/offline-rerun_${out.ranAt.slice(0, 10)}.json`;
fs.writeFileSync(file, JSON.stringify(out, null, 2) + "\n");
console.log(JSON.stringify(out, null, 2));
console.log(`\nSaved ${file}`);
