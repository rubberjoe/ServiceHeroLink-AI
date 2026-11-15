import { prisma } from "@/lib/prisma";
import { clearWeightCache, DEFAULT_WEIGHTS, type RankWeights } from "@/lib/growth";
import { loadStudentContext, scoreListing, SCORING_INCLUDE } from "@/lib/recommend";

/**
 * Add-on D: learning to rank. Instead of choosing 0.6 fit / 0.4 growth by hand, learn the mix
 * from which listings students actually apply to.
 *
 * For each application we take the applied listing (a positive) and a few open listings the
 * student did not apply to (negatives), compute fit and growth for both, and fit a tiny
 * logistic regression: P(apply) = sigmoid(a·fit + b·growth + c). The growth weight is
 * b / (a + b). New weights are saved only if (1) there are enough applications to trust and
 * (2) they rank a held-out 20% of the data better than the current hand-picked weights.
 *
 * Honest limitation: fit and growth are computed from today's profile, not the profile the
 * student had when they applied. With months of real use this matters less.
 */

export const MIN_APPLICATIONS = 100;

type Row = { fit: number; growth: number; y: 0 | 1; student: string };

/** Area under the ROC curve: the chance a random applied listing outranks a random skipped one. */
export function auc(scores: number[], labels: (0 | 1)[]): number {
  const pos = scores.filter((_, i) => labels[i] === 1);
  const neg = scores.filter((_, i) => labels[i] === 0);
  if (!pos.length || !neg.length) return 0.5;
  let wins = 0;
  for (const p of pos) for (const n of neg) wins += p > n ? 1 : p === n ? 0.5 : 0;
  return wins / (pos.length * neg.length);
}

/** Plain gradient descent with a little L2, on features scaled to 0-1. */
export function fitLogistic(rows: Row[], iters = 3000, lr = 0.5, l2 = 0.001) {
  let a = 0, b = 0, c = 0;
  const n = rows.length;
  for (let k = 0; k < iters; k++) {
    let ga = 0, gb = 0, gc = 0;
    for (const r of rows) {
      const x1 = r.fit / 100, x2 = r.growth / 100;
      const p = 1 / (1 + Math.exp(-(a * x1 + b * x2 + c)));
      const e = p - r.y;
      ga += e * x1;
      gb += e * x2;
      gc += e;
    }
    a -= lr * (ga / n + l2 * a);
    b -= lr * (gb / n + l2 * b);
    c -= lr * (gc / n);
  }
  return { a, b, c };
}

/** Same seed, same split: makes results repeatable. */
function seeded(seed: number) {
  return () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };
}

export async function buildTrainingRows(negativesPerPositive = 4): Promise<{ rows: Row[]; applications: number; students: number }> {
  const [apps, listings] = await Promise.all([
    prisma.application.findMany({ select: { studentId: true, opportunityId: true } }),
    prisma.volunteerOpportunity.findMany({ include: SCORING_INCLUDE }),
  ]);
  const byStudent = new Map<string, Set<string>>();
  for (const a of apps) (byStudent.get(a.studentId) ?? byStudent.set(a.studentId, new Set()).get(a.studentId)!).add(a.opportunityId);
  const rand = seeded(42);
  const open = listings.filter((l) => l.status === "OPEN");
  const rows: Row[] = [];
  for (const [studentId, applied] of Array.from(byStudent)) {
    const ctx = await loadStudentContext(studentId);
    if (!ctx) continue;
    for (const id of Array.from(applied)) {
      const l = listings.find((x) => x.id === id);
      if (!l) continue;
      const s = scoreListing(ctx, l);
      rows.push({ fit: s.fit, growth: s.growth, y: 1, student: studentId });
      const pool = open.filter((o) => !applied.has(o.id));
      for (let k = 0; k < negativesPerPositive && pool.length; k++) {
        const o = pool.splice(Math.floor(rand() * pool.length), 1)[0];
        const so = scoreListing(ctx, o);
        rows.push({ fit: so.fit, growth: so.growth, y: 0, student: studentId });
      }
    }
  }
  return { rows, applications: apps.length, students: byStudent.size };
}

export type LearnResult = {
  saved: boolean;
  reason: string;
  applications: number;
  students: number;
  learned?: RankWeights;
  aucCurrent?: number;
  aucLearned?: number;
};

export async function learnWeights(opts: { minApplications?: number; save?: boolean } = {}): Promise<LearnResult> {
  const min = opts.minApplications ?? MIN_APPLICATIONS;
  const { rows, applications, students } = await buildTrainingRows();
  if (applications < min) {
    return { saved: false, reason: `Only ${applications} applications so far; need at least ${min} before learning weights. Keeping ${DEFAULT_WEIGHTS.fit}/${DEFAULT_WEIGHTS.growth}.`, applications, students };
  }

  // Split by student so the test set has students the model never saw
  const ids = Array.from(new Set(rows.map((r) => r.student)));
  const rand = seeded(7);
  const testIds = new Set(ids.filter(() => rand() < 0.2));
  const train = rows.filter((r) => !testIds.has(r.student));
  const test = rows.filter((r) => testIds.has(r.student));
  if (!test.length || !train.length) return { saved: false, reason: "Not enough different students to test fairly.", applications, students };

  const { a, b } = fitLogistic(train);
  const pa = Math.max(0, a), pb = Math.max(0, b);
  if (pa + pb === 0) return { saved: false, reason: "Neither fit nor growth predicted applications; keeping current weights.", applications, students };
  const growth = Math.min(0.7, Math.max(0.1, pb / (pa + pb)));
  const learned: RankWeights = { fit: Math.round((1 - growth) * 100) / 100, growth: Math.round(growth * 100) / 100 };

  const score = (w: RankWeights) => test.map((r) => w.fit * r.fit + w.growth * r.growth);
  const labels = test.map((r) => r.y);
  const aucCurrent = auc(score(DEFAULT_WEIGHTS), labels);
  const aucLearned = auc(score(learned), labels);

  if (aucLearned < aucCurrent) {
    return { saved: false, reason: "Learned weights ranked the test students worse than the current ones; not saved.", applications, students, learned, aucCurrent, aucLearned };
  }
  if (opts.save !== false) {
    const value: RankWeights = { ...learned, learned: true, trainedOn: applications, at: new Date().toISOString() };
    await prisma.appSetting.upsert({ where: { key: "rankWeights" }, update: { value: JSON.stringify(value) }, create: { key: "rankWeights", value: JSON.stringify(value) } });
    clearWeightCache();
  }
  return { saved: opts.save !== false, reason: "Saved learned weights.", applications, students, learned, aucCurrent, aucLearned };
}
