/**
 * Writes the synthetic demand dataset (features + target + split) to evals/demand-synthetic.csv
 * so scripts/ml/crosscheck_sklearn.py can train scikit-learn models on exactly the same data.
 */
import fs from "fs";
import { syntheticEvents } from "../../src/lib/demand/synthetic";
import { featurize, FEATURE_NAMES } from "../../src/lib/demand/features";

const ev = syntheticEvents().sort((a, b) => a.date.getTime() - b.date.getTime());
const a = Math.floor(ev.length * 0.7);
const b = Math.floor(ev.length * 0.85);
const esc = (s: string) => `"${s.replace(/"/g, '""')}"`;
const lines = [[...FEATURE_NAMES.map(esc), "capacity", "signups", "split"].join(",")];
ev.forEach((e, i) => lines.push([...featurize(e), e.capacity, e.signups, i < a ? "train" : i < b ? "validation" : "test"].join(",")));
fs.writeFileSync("evals/demand-synthetic.csv", lines.join("\n") + "\n");
console.log(`Wrote ${ev.length} SYNTHETIC events to evals/demand-synthetic.csv`);
