import { prisma } from "@/lib/prisma";
import { cosine } from "@/lib/embeddings";
import { todayUtc } from "@/lib/listing-dates";

/**
 * Nearest-neighbour search over listing meaning vectors.
 *
 * Postgres does the search with pgvector (cosine distance, HNSW index on "embeddingVec"),
 * so it stays fast as the number of listings grows. If pgvector isn't available (an older
 * database, or a local copy without the extension), the same cosine search runs in our code
 * over the Float[] column. Both return identical rankings.
 */

export type Neighbour = { id: string; similarity: number };
export type SearchFilters = { statuses?: string[]; excludeIds?: string[]; includeEnded?: boolean };

let pgvectorWorks: boolean | null = null;

const toVectorLiteral = (v: number[]) => `[${v.map((x) => (Number.isFinite(x) ? x : 0)).join(",")}]`;

export async function nearestListings(vector: number[], k = 20, f: SearchFilters = {}): Promise<{ results: Neighbour[]; engine: "pgvector" | "in-app" }> {
  const statuses = f.statuses ?? ["OPEN"];
  const exclude = f.excludeIds ?? [];
  if (vector.length !== 384) return { results: [], engine: "in-app" };
  if (pgvectorWorks !== false) {
    try {
      const rows = await prisma.$queryRawUnsafe<{ id: string; similarity: number }[]>(
        `SELECT id, 1 - ("embeddingVec" OPERATOR(public.<=>) $1::public.vector) AS similarity
           FROM "VolunteerOpportunity"
          WHERE status = ANY($2::text[])
            AND "embeddingVec" IS NOT NULL
            AND NOT (id = ANY($3::text[]))
            AND ($4::boolean OR ("startDate" IS NULL AND "endDate" IS NULL) OR COALESCE("endDate", "startDate") >= $5)
          ORDER BY "embeddingVec" OPERATOR(public.<=>) $1::public.vector
          LIMIT $6`,
        toVectorLiteral(vector),
        statuses,
        exclude,
        !!f.includeEnded,
        todayUtc(),
        k
      );
      pgvectorWorks = true;
      return { results: rows.map((r) => ({ id: r.id, similarity: Number(r.similarity) })), engine: "pgvector" };
    } catch (err) {
      if (pgvectorWorks === null) console.error("pgvector search unavailable, searching in the app instead:", err instanceof Error ? err.message.slice(0, 160) : err);
      pgvectorWorks = false;
    }
  }
  const today = todayUtc();
  const rows = await prisma.volunteerOpportunity.findMany({
    where: { status: { in: statuses }, id: { notIn: exclude } },
    select: { id: true, embedding: true, startDate: true, endDate: true },
  });
  const results = rows
    .filter((r) => f.includeEnded || !(r.endDate ?? r.startDate) || (r.endDate ?? r.startDate)! >= today)
    .map((r) => ({ id: r.id, similarity: cosine(vector, r.embedding) }))
    .filter((r): r is Neighbour => r.similarity != null)
    .sort((a, b) => b.similarity - a.similarity)
    .slice(0, k);
  return { results, engine: "in-app" };
}

/** Which engine served the last search (for the AI status page). */
export function vectorEngine(): "pgvector" | "in-app" | "unknown" {
  return pgvectorWorks === null ? "unknown" : pgvectorWorks ? "pgvector" : "in-app";
}
