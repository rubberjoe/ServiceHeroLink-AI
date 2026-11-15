import { NextRequest, NextResponse } from "next/server";
import { requireAdmin, writeAuditLog } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";
import { AI_MODEL, aiEnabled } from "@/lib/ai";
import { getRankWeights } from "@/lib/growth";
import { tagAllListings } from "@/lib/skill-tagger";
import { embedAllListings, EMBED_MODEL } from "@/lib/embeddings";
import { learnWeights, MIN_APPLICATIONS } from "@/lib/learn-weights";

// Status of the AI pipeline, for the admin "AI tools" page.
export async function GET() {
  const auth = await requireAdmin();
  if (auth.error) return NextResponse.json({ error: auth.error }, { status: auth.status });

  const [total, ai, keywords, untagged, embedded, pendingReview, applications, weights] = await Promise.all([
    prisma.volunteerOpportunity.count(),
    prisma.volunteerOpportunity.count({ where: { skillTagSource: "ai" } }),
    prisma.volunteerOpportunity.count({ where: { skillTagSource: "keywords" } }),
    prisma.volunteerOpportunity.count({ where: { skillTags: null } }),
    prisma.volunteerOpportunity.count({ where: { NOT: { embedding: { isEmpty: true } } } }),
    prisma.volunteerOpportunity.count({ where: { status: "PENDING_REVIEW" } }),
    prisma.application.count(),
    getRankWeights(),
  ]);
  return NextResponse.json({
    aiEnabled: aiEnabled(),
    model: AI_MODEL,
    embedModel: EMBED_MODEL,
    listings: { total, ai, keywords, untagged, embedded },
    pendingReview,
    applications,
    minApplications: MIN_APPLICATIONS,
    weights,
  });
}

// Re-run a pipeline step: retag listings, embed listings, or learn ranking weights.
export async function POST(req: NextRequest) {
  const auth = await requireAdmin();
  if (auth.error || !auth.user) return NextResponse.json({ error: auth.error }, { status: auth.status || 403 });
  const { action } = await req.json().catch(() => ({}));

  let result: unknown;
  if (action === "retag") result = await tagAllListings({ force: true });
  else if (action === "tag-missing") result = await tagAllListings();
  else if (action === "embed") result = await embedAllListings({ force: true });
  else if (action === "learn") result = await learnWeights();
  else return NextResponse.json({ error: "Unknown action" }, { status: 400 });

  await writeAuditLog({ actorId: auth.user.id, action: `AI_${String(action).toUpperCase()}`, targetType: "OPPORTUNITY", metadata: { result } }).catch(() => {});
  return NextResponse.json(result);
}
