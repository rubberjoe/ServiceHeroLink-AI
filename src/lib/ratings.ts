import { prisma } from "@/lib/prisma";
import { RATING_TAGS } from "@/lib/rating-tags";

export { RATING_TAGS };

/** What students say about an organization, from post-shift ratings. */
export async function ratingSummary(organizationId: string) {
  const rows = await prisma.shiftRating.findMany({ where: { organizationId }, select: { positive: true, tags: true } });
  const counts = new Map<string, number>();
  for (const r of rows) {
    try {
      for (const t of JSON.parse(r.tags || "[]") as string[]) if (RATING_TAGS[t]) counts.set(t, (counts.get(t) ?? 0) + 1);
    } catch {}
  }
  return {
    count: rows.length,
    positivePct: rows.length ? Math.round((rows.filter((r) => r.positive).length / rows.length) * 100) : null,
    tags: Array.from(counts.entries()).sort((a, b) => b[1] - a[1]).slice(0, 4).map(([k, n]) => ({ key: k, label: RATING_TAGS[k], count: n })),
  };
}
