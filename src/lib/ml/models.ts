/**
 * Small, dependency-free regression models for tabular data, written for this app so they can
 * train and predict inside the Node server (no separate Python service to deploy).
 *
 *   - MeanBaseline / RatioBaseline: the numbers any model has to beat
 *   - Ridge: linear regression with L2 regularization (standardized features, closed form)
 *   - RegressionTree: CART with histogram binning (features pre-cut into ≤32 bins, like LightGBM),
 *     so finding a split costs O(bins) instead of sorting
 *   - RandomForest: bagged trees with random feature subsets
 *   - GradientBoosting: squared-error boosting of shallow trees with shrinkage and row sampling
 *
 * Every model serializes to plain JSON, so a trained model can be saved in the database and
 * loaded by the web server.
 */

export type Matrix = number[][];

/** Deterministic random numbers (mulberry32), so training is repeatable. */
export function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ─── Binning ────────────────────────────────────────────────────────────────

export type Bins = number[][]; // per feature: ascending cut points

/** Up to `maxBins` quantile cut points per feature. */
export function makeBins(X: Matrix, maxBins = 32): Bins {
  const f = X[0]?.length ?? 0;
  const bins: Bins = [];
  for (let j = 0; j < f; j++) {
    const vals = Array.from(new Set(X.map((r) => r[j]))).sort((a, b) => a - b);
    if (vals.length <= maxBins) {
      bins.push(vals.slice(0, -1).map((v, i) => (v + vals[i + 1]) / 2));
    } else {
      const cuts = new Set<number>();
      for (let k = 1; k < maxBins; k++) cuts.add(vals[Math.floor((k * vals.length) / maxBins)]);
      bins.push(Array.from(cuts).sort((a, b) => a - b));
    }
  }
  return bins;
}

function binIndex(cuts: number[], v: number) {
  let lo = 0;
  let hi = cuts.length;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (v <= cuts[mid]) hi = mid;
    else lo = mid + 1;
  }
  return lo;
}

export function binMatrix(X: Matrix, bins: Bins): Uint8Array[] {
  return X.map((r) => Uint8Array.from(r.map((v, j) => binIndex(bins[j], v))));
}

// ─── Regression tree ────────────────────────────────────────────────────────

/** Leaf: { v }; split: { f, t (threshold on the raw value), l, r, g (gain) }. */
export type TreeNode = { v: number } | { f: number; t: number; l: TreeNode; r: TreeNode; g: number };
export type TreeParams = { maxDepth: number; minLeaf: number; featureFraction?: number; lambda?: number };

export function predictTree(node: TreeNode, x: number[]): number {
  let n = node;
  while (!("v" in n)) n = x[n.f] <= n.t ? n.l : n.r;
  return n.v;
}

/** Grows a tree on binned rows `idx` toward targets y (squared error). */
export function growTree(B: Uint8Array[], bins: Bins, y: number[], idx: number[], p: TreeParams, rand: () => number, depth = 0): TreeNode {
  const lambda = p.lambda ?? 0;
  let sum = 0;
  for (const i of idx) sum += y[i];
  const leaf = { v: sum / (idx.length + lambda) };
  if (depth >= p.maxDepth || idx.length < 2 * p.minLeaf) return leaf;

  const nf = bins.length;
  const feats = Array.from({ length: nf }, (_, j) => j).filter(() => (p.featureFraction ?? 1) >= 1 || rand() < (p.featureFraction ?? 1));
  if (!feats.length) feats.push(Math.floor(rand() * nf));

  const parentScore = (sum * sum) / (idx.length + lambda);
  let best = { gain: 1e-9, f: -1, b: -1 };
  for (const j of feats) {
    const nb = bins[j].length + 1;
    if (nb < 2) continue;
    const hs = new Float64Array(nb);
    const hc = new Uint32Array(nb);
    for (const i of idx) {
      const b = B[i][j];
      hs[b] += y[i];
      hc[b]++;
    }
    let ls = 0;
    let lc = 0;
    for (let b = 0; b < nb - 1; b++) {
      ls += hs[b];
      lc += hc[b];
      const rc = idx.length - lc;
      if (lc < p.minLeaf || rc < p.minLeaf) continue;
      const rs = sum - ls;
      const gain = (ls * ls) / (lc + lambda) + (rs * rs) / (rc + lambda) - parentScore;
      if (gain > best.gain) best = { gain, f: j, b };
    }
  }
  if (best.f < 0) return leaf;
  const left: number[] = [];
  const right: number[] = [];
  for (const i of idx) (B[i][best.f] <= best.b ? left : right).push(i);
  return {
    f: best.f,
    t: bins[best.f][best.b],
    g: best.gain,
    l: growTree(B, bins, y, left, p, rand, depth + 1),
    r: growTree(B, bins, y, right, p, rand, depth + 1),
  };
}

function addGains(node: TreeNode, into: number[]) {
  if ("v" in node) return;
  into[node.f] += node.g;
  addGains(node.l, into);
  addGains(node.r, into);
}

// ─── Models ─────────────────────────────────────────────────────────────────

export type ModelJSON =
  | { kind: "mean"; mean: number }
  | { kind: "ratio"; ratio: number; capIndex: number; capLog: boolean }
  | { kind: "ridge"; mu: number[]; sd: number[]; w: number[]; b: number; alpha: number }
  | { kind: "forest"; trees: TreeNode[]; params: TreeParams & { nTrees: number } }
  | { kind: "gbm"; base: number; lr: number; trees: TreeNode[]; params: TreeParams & { nTrees: number; subsample: number } };

export function predict(m: ModelJSON, x: number[]): number {
  switch (m.kind) {
    case "mean":
      return m.mean;
    case "ratio": {
      const cap = m.capLog ? Math.expm1(x[m.capIndex]) : x[m.capIndex];
      return m.ratio * cap;
    }
    case "ridge":
      return m.b + x.reduce((s, v, j) => s + m.w[j] * ((v - m.mu[j]) / m.sd[j]), 0);
    case "forest":
      return m.trees.reduce((s, t) => s + predictTree(t, x), 0) / m.trees.length;
    case "gbm":
      return m.trees.reduce((s, t) => s + m.lr * predictTree(t, x), m.base);
  }
}

export function fitMean(y: number[]): ModelJSON {
  return { kind: "mean", mean: y.reduce((a, b) => a + b, 0) / y.length };
}

/** "Sign-ups = average fill rate × capacity", the obvious rule of thumb. */
export function fitRatio(X: Matrix, y: number[], capIndex: number, capLog: boolean): ModelJSON {
  const cap = (x: number[]) => (capLog ? Math.expm1(x[capIndex]) : x[capIndex]);
  const totalCap = X.reduce((s, x) => s + cap(x), 0);
  return { kind: "ratio", ratio: totalCap ? y.reduce((a, b) => a + b, 0) / totalCap : 0, capIndex, capLog };
}

/** Ridge regression via the normal equations (Gaussian elimination), features standardized. */
export function fitRidge(X: Matrix, y: number[], alpha = 1): ModelJSON {
  const n = X.length;
  const f = X[0].length;
  const mu = Array.from({ length: f }, (_, j) => X.reduce((s, r) => s + r[j], 0) / n);
  const sd = Array.from({ length: f }, (_, j) => Math.sqrt(X.reduce((s, r) => s + (r[j] - mu[j]) ** 2, 0) / n) || 1);
  const Z = X.map((r) => r.map((v, j) => (v - mu[j]) / sd[j]));
  const ym = y.reduce((a, b) => a + b, 0) / n;
  // (ZᵀZ + αI) w = Zᵀ(y − ȳ)
  const A = Array.from({ length: f }, (_, i) => Array.from({ length: f }, (_, k) => Z.reduce((s, r) => s + r[i] * r[k], 0) + (i === k ? alpha : 0)));
  const rhs = Array.from({ length: f }, (_, i) => Z.reduce((s, r, t) => s + r[i] * (y[t] - ym), 0));
  for (let c = 0; c < f; c++) {
    let piv = c;
    for (let r = c + 1; r < f; r++) if (Math.abs(A[r][c]) > Math.abs(A[piv][c])) piv = r;
    [A[c], A[piv]] = [A[piv], A[c]];
    [rhs[c], rhs[piv]] = [rhs[piv], rhs[c]];
    for (let r = 0; r < f; r++) {
      if (r === c || Math.abs(A[c][c]) < 1e-12) continue;
      const k = A[r][c] / A[c][c];
      for (let q = c; q < f; q++) A[r][q] -= k * A[c][q];
      rhs[r] -= k * rhs[c];
    }
  }
  const w = rhs.map((v, i) => (Math.abs(A[i][i]) < 1e-12 ? 0 : v / A[i][i]));
  return { kind: "ridge", mu, sd, w, b: ym, alpha };
}

export function fitForest(X: Matrix, y: number[], p: TreeParams & { nTrees: number }, seed = 7): ModelJSON {
  const bins = makeBins(X);
  const B = binMatrix(X, bins);
  const rand = rng(seed);
  const trees: TreeNode[] = [];
  for (let t = 0; t < p.nTrees; t++) {
    const idx = Array.from({ length: X.length }, () => Math.floor(rand() * X.length)); // bootstrap
    trees.push(growTree(B, bins, y, idx, { featureFraction: 0.6, ...p }, rand));
  }
  return { kind: "forest", trees, params: p };
}

export function fitGbm(X: Matrix, y: number[], p: TreeParams & { nTrees: number; subsample: number; lr: number }, seed = 11): ModelJSON {
  const bins = makeBins(X);
  const B = binMatrix(X, bins);
  const rand = rng(seed);
  const base = y.reduce((a, b) => a + b, 0) / y.length;
  const pred = new Float64Array(y.length).fill(base);
  const trees: TreeNode[] = [];
  const resid = new Array<number>(y.length);
  for (let t = 0; t < p.nTrees; t++) {
    for (let i = 0; i < y.length; i++) resid[i] = y[i] - pred[i];
    const idx: number[] = [];
    for (let i = 0; i < y.length; i++) if (rand() < p.subsample) idx.push(i);
    const tree = growTree(B, bins, resid, idx.length > 2 * p.minLeaf ? idx : Array.from({ length: y.length }, (_, i) => i), { lambda: 1, ...p }, rand);
    trees.push(tree);
    for (let i = 0; i < y.length; i++) pred[i] += p.lr * predictTree(tree, X[i]);
  }
  const { lr, ...rest } = p;
  return { kind: "gbm", base, lr, trees, params: rest };
}

/** Split-gain importance for tree models (share of total gain per feature). */
export function gainImportance(m: ModelJSON, nFeatures: number): number[] | null {
  if (m.kind !== "forest" && m.kind !== "gbm") return null;
  const g = new Array(nFeatures).fill(0);
  for (const t of m.trees) addGains(t, g);
  const total = g.reduce((a, b) => a + b, 0) || 1;
  return g.map((v) => v / total);
}

// ─── Metrics ────────────────────────────────────────────────────────────────

export function mae(y: number[], p: number[]) {
  return y.reduce((s, v, i) => s + Math.abs(v - p[i]), 0) / y.length;
}
export function rmse(y: number[], p: number[]) {
  return Math.sqrt(y.reduce((s, v, i) => s + (v - p[i]) ** 2, 0) / y.length);
}
export function r2(y: number[], p: number[]) {
  const m = y.reduce((a, b) => a + b, 0) / y.length;
  const ss = y.reduce((s, v) => s + (v - m) ** 2, 0);
  return ss ? 1 - y.reduce((s, v, i) => s + (v - p[i]) ** 2, 0) / ss : 0;
}
export function quantile(sorted: number[], q: number) {
  if (!sorted.length) return 0;
  const pos = (sorted.length - 1) * q;
  const lo = Math.floor(pos);
  const hi = Math.ceil(pos);
  return sorted[lo] + (sorted[hi] - sorted[lo]) * (pos - lo);
}
