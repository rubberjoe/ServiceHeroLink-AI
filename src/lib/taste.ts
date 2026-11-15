import { prisma } from "@/lib/prisma";

/**
 * A student's "taste": their profile's meaning vector, moved toward listings they acted on
 * and away from listings they skipped. This is Rocchio relevance feedback, a classic
 * information-retrieval method:
 *
 *   taste = α·profile + β·mean(positives) − γ·mean(negatives), then scaled to unit length
 *
 * Positives: listings they applied to, saved, or completed a shift for. Negatives: listings
 * they skipped on Discover. So recommendations change as the student uses the site, without
 * storing anything new about them.
 */

export const ROCCHIO = { alpha: 1, beta: 0.6, gamma: 0.3 };

export type Taste = { vector: number[] | null; positives: number; negatives: number };

export function rocchio(profile: number[] | null, positives: number[][], negatives: number[][], w = ROCCHIO): number[] | null {
  const dim = profile?.length || positives[0]?.length || 0;
  if (!dim) return null;
  const mean = (vs: number[][]) => {
    const m = new Array(dim).fill(0);
    const ok = vs.filter((v) => v.length === dim);
    for (const v of ok) for (let i = 0; i < dim; i++) m[i] += v[i] / ok.length;
    return ok.length ? m : null;
  };
  const pos = mean(positives);
  const neg = mean(negatives);
  if (!profile?.length && !pos) return null;
  const out = new Array(dim).fill(0);
  for (let i = 0; i < dim; i++) {
    out[i] = (profile?.length ? w.alpha * profile[i] : 0) + (pos ? w.beta * pos[i] : 0) - (neg ? w.gamma * neg[i] : 0);
  }
  const len = Math.sqrt(out.reduce((s, x) => s + x * x, 0));
  return len > 1e-9 ? out.map((x) => x / len) : null;
}

export async function tasteFor(profile: { id: string; embedding: number[] }): Promise<Taste> {
  const [apps, saved, shifts, skips] = await Promise.all([
    prisma.application.findMany({ where: { studentId: profile.id, status: { not: "WITHDRAWN" } }, select: { opportunity: { select: { id: true, embedding: true } } }, take: 50 }),
    prisma.savedOpportunity.findMany({ where: { studentId: profile.id }, select: { opportunity: { select: { id: true, embedding: true } } }, take: 50 }),
    prisma.shiftAssignment.findMany({ where: { studentId: profile.id, status: "COMPLETED" }, select: { shift: { select: { opportunity: { select: { id: true, embedding: true } } } } }, take: 50 }),
    prisma.opportunitySkip.findMany({ where: { studentId: profile.id }, select: { opportunity: { select: { id: true, embedding: true } } }, take: 50 }),
  ]);
  // Count each listing once, even if they saved and applied to it
  const uniq = (items: { id: string; embedding: number[] }[]) => Array.from(new Map(items.map((o) => [o.id, o])).values());
  const pos = uniq([...apps.map((a) => a.opportunity), ...saved.map((s) => s.opportunity), ...shifts.map((s) => s.shift.opportunity)]);
  const posIds = new Set(pos.map((o) => o.id));
  const neg = uniq(skips.map((s) => s.opportunity)).filter((o) => !posIds.has(o.id));
  return {
    vector: rocchio(profile.embedding?.length ? profile.embedding : null, pos.map((o) => o.embedding), neg.map((o) => o.embedding)),
    positives: pos.filter((o) => o.embedding.length).length,
    negatives: neg.filter((o) => o.embedding.length).length,
  };
}
