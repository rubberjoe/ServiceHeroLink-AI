import { prisma } from "@/lib/prisma";
import { loadStudentContext, rankListings, scoreListing, SCORING_INCLUDE, type StudentContext } from "@/lib/recommend";
import { notEndedWhere } from "@/lib/listing-dates";
import { explainMatch, keywordTerms, missedByKeywords, type Explanation } from "@/lib/match-explain";
import { nearestListings } from "@/lib/vector-search";
import { stripDemoMarker } from "@/lib/utils";
import { DEMO_STATUS } from "@/lib/demo-shared";

/**
 * The hybrid recommendation engine, end to end:
 *   1. Filter (database): open, not ended; demo students see demo listings
 *   2. Score (our formula): six-part fit with meaning similarity from the student's learned
 *      taste vector, plus growth toward their goal skills
 *   3. Hard rules: avoid list and age limits remove a listing; a full listing is never shown
 *      as a match
 *   4. Retrieve by meaning (pgvector): the nearest listings to their taste that a keyword
 *      search would have missed become "hidden gems"
 *   5. Explain: every match carries its score parts, eligibility checks and skills
 */

export type MatchCard = {
  id: string;
  title: string;
  organization: string;
  city: string | null;
  isRemote: boolean;
  categories: string[];
  startDate: string | null;
  daysOfWeek: string[];
  explanation: Explanation;
  similarity?: number;
};

export type MatchResults = {
  matches: MatchCard[];
  hiddenGems: MatchCard[];
  learnedFrom: { positives: number; negatives: number; hasProfileVector: boolean };
  vectorEngine: "pgvector" | "in-app" | "none";
  total: number;
};

type Row = Awaited<ReturnType<typeof loadRows>>[number];
function loadRows(statuses: string[]) {
  return prisma.volunteerOpportunity.findMany({
    where: { status: { in: statuses }, AND: [notEndedWhere()] },
    include: SCORING_INCLUDE,
  });
}

function card(ctx: StudentContext, l: Row, scored = scoreListing(ctx, l), similarity?: number): MatchCard {
  const days = (() => {
    try {
      return JSON.parse(l.daysOfWeek || "[]") as string[];
    } catch {
      return [];
    }
  })();
  return {
    id: l.id,
    title: stripDemoMarker(l.title) ?? l.title,
    organization: l.organization.name,
    city: l.city,
    isRemote: l.isRemote,
    categories: l.categories.map((c) => c.category.name),
    startDate: l.startDate ? l.startDate.toISOString().slice(0, 10) : null,
    daysOfWeek: days,
    explanation: explainMatch(ctx, l, scored),
    ...(similarity != null ? { similarity: Math.round(similarity * 1000) / 1000 } : {}),
  };
}

export async function studentMatches(profileId: string, opts: { limit?: number; demo?: boolean } = {}): Promise<MatchResults | null> {
  const ctx = await loadStudentContext(profileId);
  if (!ctx) return null;
  const statuses = opts.demo ? ["OPEN", DEMO_STATUS] : ["OPEN"];
  const rows = await loadRows(statuses);
  const ranked = rankListings(ctx, rows).filter((l) => l.spotsAvailable - l.spotsFilled > 0);
  const matches = ranked.slice(0, opts.limit ?? 8).map((l) => card(ctx, l, l.scored));
  const shown = new Set(matches.map((m) => m.id));

  // Hidden gems: closest in meaning to their taste, eligible, but missed by a keyword search
  let engine: MatchResults["vectorEngine"] = "none";
  const gems: MatchCard[] = [];
  if (ctx.taste.vector) {
    const { results, engine: e } = await nearestListings(ctx.taste.vector, 25, { statuses, excludeIds: Array.from(shown) });
    engine = e;
    const terms = keywordTerms(ctx.profile);
    const eligible = new Map(ranked.map((l) => [l.id, l]));
    for (const n of results) {
      const l = eligible.get(n.id);
      if (!l || !missedByKeywords(terms, l)) continue;
      gems.push(card(ctx, l, l.scored, n.similarity));
      if (gems.length === 3) break;
    }
  }

  return {
    matches,
    hiddenGems: gems,
    learnedFrom: { positives: ctx.taste.positives, negatives: ctx.taste.negatives, hasProfileVector: !!ctx.profile.embedding?.length },
    vectorEngine: engine,
    total: ranked.length,
  };
}
