import { NextRequest, NextResponse } from "next/server";
import { requireAdmin, writeAuditLog } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";
import { AI_MODEL, aiEnabled, GEMINI_MODELS, modelFor, providerChain, speechChain } from "@/lib/ai";
import { getDemandModel, retrainDemandModel } from "@/lib/demand";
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
  const since = new Date(Date.now() - 7 * 86400000);
  const [events, vectorRows, demand, evalRow] = await Promise.all([
    prisma.aiEvent.groupBy({ by: ["feature", "provider", "ok", "fallback"], where: { createdAt: { gte: since } }, _count: true, _avg: { ms: true } }),
    prisma.$queryRawUnsafe<{ n: bigint }[]>(`SELECT count(*) AS n FROM "VolunteerOpportunity" WHERE "embeddingVec" IS NOT NULL`).catch(() => null),
    getDemandModel(),
    prisma.appSetting.findUnique({ where: { key: "aiEvalReport" } }),
  ]);
  // Last 7 days of AI calls by feature: how many, how many failed, how often a backup answered
  const usage = new Map<string, { feature: string; calls: number; failed: number; backup: number; msTotal: number; providers: Set<string> }>();
  for (const e of events) {
    const u = usage.get(e.feature) ?? { feature: e.feature, calls: 0, failed: 0, backup: 0, msTotal: 0, providers: new Set<string>() };
    u.calls += e._count;
    if (!e.ok) u.failed += e._count;
    if (e.ok && e.fallback) u.backup += e._count;
    u.msTotal += (e._avg.ms ?? 0) * e._count;
    if (e.ok) u.providers.add(e.provider);
    usage.set(e.feature, u);
  }
  let evals: unknown = null;
  try {
    evals = evalRow ? JSON.parse(evalRow.value) : null;
  } catch {}
  return NextResponse.json({
    aiEnabled: aiEnabled(),
    model: AI_MODEL,
    embedModel: EMBED_MODEL,
    listings: { total, ai, keywords, untagged, embedded },
    pendingReview,
    applications,
    minApplications: MIN_APPLICATIONS,
    weights,
    providers: providerChain().map((p) => ({ provider: p, model: modelFor(p) })),
    geminiModels: GEMINI_MODELS,
    speech: speechChain(),
    pgvector: vectorRows ? { available: true, vectors: Number(vectorRows[0]?.n ?? 0) } : { available: false, vectors: 0 },
    usage: Array.from(usage.values())
      .map((u) => ({ feature: u.feature, calls: u.calls, failed: u.failed, answeredByBackup: u.backup, avgMs: Math.round(u.msTotal / Math.max(1, u.calls)), providers: Array.from(u.providers) }))
      .sort((a, b) => b.calls - a.calls),
    demand: demand ? { trainedAt: demand.report.trainedAt, dataSource: demand.report.dataSource, chosen: demand.report.chosen, testMAE: demand.report.candidates.find((c) => c.name === demand.report.chosen && c.params === demand.report.chosenParams)?.testMAE ?? null, realEvents: demand.report.realEventsAvailable } : null,
    evals,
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
  else if (action === "retrain-demand") result = await retrainDemandModel().then((r) => ({ dataSource: r.dataSource, chosen: r.chosen }));
  else return NextResponse.json({ error: "Unknown action" }, { status: 400 });

  await writeAuditLog({ actorId: auth.user.id, action: `AI_${String(action).toUpperCase()}`, targetType: "OPPORTUNITY", metadata: { result } }).catch(() => {});
  return NextResponse.json(result);
}
