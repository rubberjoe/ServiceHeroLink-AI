import { NextResponse } from "next/server";
import { requireAdmin, writeAuditLog } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";
import { aiEnabled } from "@/lib/ai";
import { runFeatureEval } from "@/lib/eval-features";

export const dynamic = "force-dynamic";

/**
 * Runs the new-features evaluation on the server, with the server's AI provider keys, so the
 * keys never leave it. It takes several minutes (AI calls are paced for free-tier limits), so
 * POST starts it in the background and GET reports progress. The eval only reads the database;
 * the result is saved in AppSetting "featureEvalReport".
 */
const KEY = "featureEvalReport";
const STALE_MS = 45 * 60 * 1000;

type State = { status: "running" | "done" | "error"; startedAt: string; finishedAt?: string; ai: boolean; md?: string; report?: unknown; error?: string };

async function getState(): Promise<State | null> {
  const row = await prisma.appSetting.findUnique({ where: { key: KEY } });
  try {
    return row ? (JSON.parse(row.value) as State) : null;
  } catch {
    return null;
  }
}
const save = (s: State) => prisma.appSetting.upsert({ where: { key: KEY }, update: { value: JSON.stringify(s) }, create: { key: KEY, value: JSON.stringify(s) } });

export async function GET() {
  const auth = await requireAdmin();
  if (auth.error) return NextResponse.json({ error: auth.error }, { status: auth.status });
  return NextResponse.json({ state: await getState(), aiAvailable: aiEnabled() });
}

export async function POST() {
  const auth = await requireAdmin();
  if (auth.error || !auth.user) return NextResponse.json({ error: auth.error }, { status: auth.status || 403 });
  const cur = await getState();
  if (cur?.status === "running" && Date.now() - new Date(cur.startedAt).getTime() < STALE_MS) {
    return NextResponse.json({ error: "An evaluation is already running.", state: cur }, { status: 409 });
  }
  const ai = aiEnabled();
  const started: State = { status: "running", startedAt: new Date().toISOString(), ai };
  await save(started);
  await writeAuditLog({ actorId: auth.user.id, action: "AI_FEATURE_EVAL", targetType: "OPPORTUNITY", metadata: { ai } }).catch(() => {});

  // Not awaited: the request returns now and the eval keeps running on the server
  void runFeatureEval({ ai, paceMs: 8000 })
    .then(({ report, md }) => save({ ...started, status: "done", finishedAt: new Date().toISOString(), md, report }))
    .catch((err) => save({ ...started, status: "error", finishedAt: new Date().toISOString(), error: String(err instanceof Error ? err.message : err).slice(0, 500) }))
    .catch((err) => console.error("Saving feature eval result failed:", err));

  return NextResponse.json({ state: started }, { status: 202 });
}
