// Unit tests for the from-scratch ML models and the demand pipeline.
import { test } from "node:test";
import assert from "node:assert/strict";
import { fitGbm, fitForest, fitMean, fitRidge, mae, predict, rng } from "../src/lib/ml/models";
import { syntheticEvents } from "../src/lib/demand/synthetic";
import { featurize, FEATURE_NAMES } from "../src/lib/demand/features";

function data(n: number, f: (x: number[]) => number, seed = 1) {
  const r = rng(seed);
  const X = Array.from({ length: n }, () => [r() * 10, r() * 10, r() * 10]);
  return { X, y: X.map(f) };
}

test("ridge recovers a linear function", () => {
  const { X, y } = data(400, (x) => 3 * x[0] - 2 * x[1] + 5);
  const m = fitRidge(X, y, 1e-6);
  assert.ok(Math.abs(predict(m, [1, 1, 1]) - 6) < 0.05);
});

test("gradient boosting and random forest learn a non-linear rule the mean can't", () => {
  const f = (x: number[]) => (x[0] > 5 ? 10 : 0) + (x[1] > 7 ? 5 : 0);
  const tr = data(800, f, 2);
  const te = data(300, f, 3);
  const base = mae(te.y, te.X.map((x) => predict(fitMean(tr.y), x)));
  const gbm = fitGbm(tr.X, tr.y, { nTrees: 80, maxDepth: 3, minLeaf: 5, subsample: 0.8, lr: 0.1 });
  const rf = fitForest(tr.X, tr.y, { nTrees: 30, maxDepth: 6, minLeaf: 3 });
  assert.ok(mae(te.y, te.X.map((x) => predict(gbm, x))) < base * 0.25);
  assert.ok(mae(te.y, te.X.map((x) => predict(rf, x))) < base * 0.25);
});

test("models round-trip through JSON (so they can be saved in the database)", () => {
  const { X, y } = data(200, (x) => x[0] * x[1]);
  const m = fitGbm(X, y, { nTrees: 20, maxDepth: 3, minLeaf: 5, subsample: 1, lr: 0.2 });
  const back = JSON.parse(JSON.stringify(m));
  assert.equal(predict(back, [2, 3, 4]), predict(m, [2, 3, 4]));
});

test("synthetic demand data is repeatable, labeled, and never exceeds capacity", () => {
  const a = syntheticEvents(300, 9);
  const b = syntheticEvents(300, 9);
  assert.deepEqual(a.map((e) => e.signups), b.map((e) => e.signups));
  assert.ok(a.every((e) => e.source === "synthetic" && e.signups! <= e.capacity && e.signups! >= 0));
});

test("demand features use no personal characteristics", () => {
  // Personal characteristics of volunteers. ("School break" is the calendar, not a person's school.)
  const banned = /gender|race|ethnic|religion|income|name|which school|student'?s school|disab|volunteer age/i;
  assert.ok(!FEATURE_NAMES.some((f) => banned.test(f)), FEATURE_NAMES.join(", "));
  assert.equal(featurize(syntheticEvents(1, 1)[0]).length, FEATURE_NAMES.length);
});

test("org history uses only earlier events (no peeking at the future)", () => {
  const ev = syntheticEvents(500, 4);
  const firstByOrg = new Map<string, number>();
  ev.forEach((e, i) => !firstByOrg.has(e.orgId) && firstByOrg.set(e.orgId, i));
  for (const i of Array.from(firstByOrg.values())) assert.equal(ev[i].orgPriorFill, null);
});
