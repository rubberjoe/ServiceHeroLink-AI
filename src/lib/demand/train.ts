import { featurize, FEATURE_NAMES, CAPACITY_FEATURE, type DemandEvent } from "@/lib/demand/features";
import { fitForest, fitGbm, fitMean, fitRatio, fitRidge, gainImportance, mae, predict, quantile, r2, rmse, type ModelJSON } from "@/lib/ml/models";

/**
 * Trains the volunteer-demand model and reports how well each candidate did.
 *
 * Method:
 *   - Time-based split: oldest 70% of events train, next 15% validate (pick the model and its
 *     settings), newest 15% test (reported once, never used to choose). Splitting by time,
 *     not at random, is how a forecast is really used: learn from the past, predict the future.
 *   - Candidates: two simple baselines, ridge regression, a random forest and gradient-boosted
 *     trees (small settings grid each).
 *   - The winner is refit on train + validation and scored on test.
 *   - Prediction ranges: the 10th-90th percentile of the winner's validation errors, checked
 *     on test (we report how often the real number fell inside the range).
 *   - Feature importance: permutation importance on test (how much worse the model gets when
 *     one feature is shuffled).
 */

export type Candidate = { name: string; params: string; valMAE: number; testMAE: number; testRMSE: number; testR2: number };
export type DemandReport = {
  version: 1;
  trainedAt: string;
  dataSource: "synthetic" | "real";
  rows: { train: number; validation: number; test: number };
  realEventsAvailable: number;
  chosen: string;
  chosenParams: string;
  candidates: Candidate[];
  interval: { low: number; high: number; testCoverage: number };
  importance: { feature: string; value: number }[];
  realCheck: { n: number; mae: number; rmse: number } | null;
  limitations: string[];
};
export type DemandModel = { report: DemandReport; model: ModelJSON };

/** Below this many real past events, the model trains on synthetic data instead. */
export const MIN_REAL_EVENTS = 150;

type Spec = { name: string; params: string; fit: (X: number[][], y: number[]) => ModelJSON };
const SPECS: Spec[] = [
  { name: "Average (baseline)", params: "-", fit: (_X, y) => fitMean(y) },
  { name: "Fill rate × spots (baseline)", params: "-", fit: (X, y) => fitRatio(X, y, CAPACITY_FEATURE, true) },
  ...[1, 10].map((alpha) => ({ name: "Ridge regression", params: `alpha=${alpha}`, fit: (X: number[][], y: number[]) => fitRidge(X, y, alpha) })),
  ...[6, 10].map((depth) => ({
    name: "Random forest",
    params: `trees=60, depth=${depth}, minLeaf=5`,
    fit: (X: number[][], y: number[]) => fitForest(X, y, { nTrees: 60, maxDepth: depth, minLeaf: 5 }),
  })),
  ...[
    { lr: 0.05, depth: 3, n: 300 },
    { lr: 0.1, depth: 3, n: 200 },
    { lr: 0.05, depth: 4, n: 250 },
  ].map((g) => ({
    name: "Gradient boosting",
    params: `trees=${g.n}, depth=${g.depth}, lr=${g.lr}, subsample=0.8`,
    fit: (X: number[][], y: number[]) => fitGbm(X, y, { nTrees: g.n, maxDepth: g.depth, minLeaf: 10, subsample: 0.8, lr: g.lr }),
  })),
];

/** Model output → a sign-up count (never below 0 or above the spots available). */
export function clampSignups(pred: number, capacity: number) {
  return Math.max(0, Math.min(capacity, pred));
}

export function trainDemand(events: DemandEvent[], dataSource: "synthetic" | "real", realCheck: DemandEvent[] = []): DemandModel {
  const sorted = [...events].sort((a, b) => a.date.getTime() - b.date.getTime());
  const n = sorted.length;
  const a = Math.floor(n * 0.7);
  const b = Math.floor(n * 0.85);
  const split = (rows: DemandEvent[]) => ({ X: rows.map(featurize), y: rows.map((e) => e.signups ?? 0), cap: rows.map((e) => e.capacity) });
  const tr = split(sorted.slice(0, a));
  const va = split(sorted.slice(a, b));
  const te = split(sorted.slice(b));
  const trva = split(sorted.slice(0, b));
  const score = (m: ModelJSON, d: ReturnType<typeof split>) => d.X.map((x, i) => clampSignups(predict(m, x), d.cap[i]));

  // Pick on validation
  const results = SPECS.map((s) => {
    const m = s.fit(tr.X, tr.y);
    return { s, valMAE: mae(va.y, score(m, va)), valModel: m };
  });
  const best = results.reduce((x, y) => (y.valMAE < x.valMAE ? y : x));

  // Report every candidate on test (refit on train + validation, like the winner)
  const model = best.s.fit(trva.X, trva.y);
  const candidates: Candidate[] = results.map((r) => {
    const p = score(r.s === best.s ? model : r.s.fit(trva.X, trva.y), te);
    return { name: r.s.name, params: r.s.params, valMAE: round(r.valMAE), testMAE: round(mae(te.y, p)), testRMSE: round(rmse(te.y, p)), testR2: round(r2(te.y, p)) };
  });

  // Prediction range from validation errors of the train-only model
  const valPred = score(best.valModel, va);
  const res = va.y.map((y, i) => y - valPred[i]).sort((x, y) => x - y);
  const low = quantile(res, 0.1);
  const high = quantile(res, 0.9);
  const testPred = score(model, te);
  const coverage = te.y.filter((y, i) => y >= testPred[i] + low && y <= testPred[i] + high).length / Math.max(1, te.y.length);

  // Permutation importance on test
  const baseMAE = mae(te.y, testPred);
  const shuffle = (col: number) => {
    const vals = te.X.map((x) => x[col]);
    for (let i = vals.length - 1; i > 0; i--) {
      const j = (i * 7919 + 13) % (i + 1); // fixed shuffle so the report is repeatable
      [vals[i], vals[j]] = [vals[j], vals[i]];
    }
    return te.X.map((x, i) => x.map((v, k) => (k === col ? vals[i] : v)));
  };
  const importance = FEATURE_NAMES.map((feature, col) => {
    const X2 = shuffle(col);
    const p2 = X2.map((x, i) => clampSignups(predict(model, x), te.cap[i]));
    return { feature, value: round(Math.max(0, mae(te.y, p2) - baseMAE)) };
  })
    .filter((f) => f.value > 0)
    .sort((x, y) => y.value - x.value)
    .slice(0, 8);
  void gainImportance;

  const real = realCheck.filter((e) => e.signups != null);
  const realPred = real.map((e) => clampSignups(predict(model, featurize(e)), e.capacity));

  return {
    model,
    report: {
      version: 1,
      trainedAt: new Date().toISOString(),
      dataSource,
      rows: { train: tr.y.length, validation: va.y.length, test: te.y.length },
      realEventsAvailable: realCheck.length,
      chosen: best.s.name,
      chosenParams: best.s.params,
      candidates,
      interval: { low: round(low), high: round(high), testCoverage: round(coverage) },
      importance,
      realCheck: real.length ? { n: real.length, mae: round(mae(real.map((e) => e.signups!), realPred)), rmse: round(rmse(real.map((e) => e.signups!), realPred)) } : null,
      limitations: [
        dataSource === "synthetic"
          ? `Trained on SYNTHETIC events: ServiceHeroLink has ${realCheck.length} real past events, and it needs ${MIN_REAL_EVENTS} to train on real data. The test scores show the method works on data with known patterns, not how accurate it is for real organizations yet.`
          : "Trained on real ServiceHeroLink events. Accuracy can change as the site grows and seasons change.",
        "Predicts sign-ups, not attendance. No-shows aren't modeled yet.",
        "Uses only facts about the event and the organization's past events, never anything about individual volunteers.",
      ],
    },
  };
}

const round = (x: number) => Math.round(x * 100) / 100;
