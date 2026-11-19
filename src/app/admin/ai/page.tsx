"use client";

import { useEffect, useState } from "react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import { AdminShell } from "@/components/admin/AdminShell";
import { FeatureEvalPanel } from "@/components/FeatureEvalPanel";

type Status = {
  aiEnabled: boolean;
  model: string;
  embedModel: string;
  listings: { total: number; ai: number; keywords: number; untagged: number; embedded: number };
  pendingReview: number;
  applications: number;
  minApplications: number;
  weights: { fit: number; growth: number; learned?: boolean; trainedOn?: number; at?: string };
  providers: { provider: string; model: string }[];
  geminiModels: string[];
  speech: string[];
  pgvector: { available: boolean; vectors: number };
  usage: { feature: string; calls: number; failed: number; answeredByBackup: number; avgMs: number; providers: string[] }[];
  demand: { trainedAt: string; dataSource: string; chosen: string; testMAE: number | null; realEvents: number } | null;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  evals: any;
};

export default function AdminAiPage() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const [s, setS] = useState<Status | null>(null);
  const [busy, setBusy] = useState("");
  const [result, setResult] = useState("");

  useEffect(() => {
    if (status === "authenticated" && session?.user?.role !== "ADMIN") router.push("/");
  }, [status, session, router]);

  const load = () => fetch("/api/admin/ai").then((r) => r.json()).then(setS).catch(() => {});
  useEffect(() => {
    if (session?.user?.role === "ADMIN") load();
  }, [session]);

  async function run(action: string, label: string) {
    setBusy(action);
    setResult("");
    const res = await fetch("/api/admin/ai", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action }) });
    const d = await res.json().catch(() => ({}));
    setBusy("");
    setResult(`${label}: ${JSON.stringify(d)}`);
    load();
  }

  const tile = (label: string, value: string | number, sub?: string) => (
    <div className="rounded-xl border border-slate-800 bg-slate-900 p-4">
      <p className="text-2xl font-bold text-white">{value}</p>
      <p className="text-sm text-slate-400">{label}</p>
      {sub && <p className="mt-1 text-xs text-slate-500">{sub}</p>}
    </div>
  );

  return (
    <AdminShell title="AI tools">
      {!s ? (
        <p className="text-slate-500">Loading…</p>
      ) : (
        <div className="space-y-6">
          <p className={`rounded-lg px-4 py-3 text-sm ${s.aiEnabled ? "bg-brand-950 text-brand-200" : "bg-amber-950 text-amber-200"}`}>
            {s.aiEnabled
              ? `AI is on. Order tried: ${s.providers.map((p) => `${p.provider} (${p.model})`).join(" → ")} → rules. Text is sent without names, emails or ZIP codes.`
              : "AI is off: no ANTHROPIC_API_KEY, GEMINI_API_KEY or OPENAI_API_KEY on this server. Every feature is running on its rule-based fallback."}
          </p>
          <div className="grid gap-3 sm:grid-cols-3">
            {tile("Voice input", s.speech.length ? s.speech.join(" → ") : "Browser only", s.speech.length ? "Server speech-to-text, then the browser's own" : "Add GEMINI_API_KEY or OPENAI_API_KEY for server transcription")}
            {tile("Vector search", s.pgvector.available ? "pgvector" : "In-app", s.pgvector.available ? `${s.pgvector.vectors} listing vectors in Postgres (HNSW index)` : "Run the latest migration to enable pgvector")}
            {tile("Gemini models", s.geminiModels.length, s.geminiModels.join(" → "))}
          </div>
          {s.demand && (
            <div className="rounded-xl border border-slate-800 bg-slate-900 p-4 text-sm text-slate-300">
              <p className="font-semibold text-white">Demand forecast model</p>
              <p className="mt-1">{`${s.demand.chosen}, trained ${new Date(s.demand.trainedAt).toLocaleString()} on ${s.demand.dataSource.toUpperCase()} data. Test MAE ${s.demand.testMAE} sign-ups. Real past events available: ${s.demand.realEvents}.`}</p>
            </div>
          )}
          <div className="rounded-xl border border-slate-800 bg-slate-900 p-4">
            <p className="font-semibold text-white">AI calls, last 7 days</p>
            {s.usage.length === 0 ? (
              <p className="mt-1 text-sm text-slate-500">No AI calls logged yet.</p>
            ) : (
              <table className="mt-2 w-full text-left text-xs text-slate-300">
                <thead className="text-slate-500">
                  <tr><th className="py-1">Feature</th><th className="py-1 text-right">Calls</th><th className="py-1 text-right">Failed</th><th className="py-1 text-right">Answered by backup</th><th className="py-1 text-right">Avg ms</th><th className="py-1">Providers</th></tr>
                </thead>
                <tbody>
                  {s.usage.map((u) => (
                    <tr key={u.feature} className="border-t border-slate-800">
                      <td className="py-1">{u.feature}</td><td className="py-1 text-right">{u.calls}</td><td className="py-1 text-right">{u.failed}</td>
                      <td className="py-1 text-right">{u.answeredByBackup}</td><td className="py-1 text-right">{u.avgMs}</td><td className="py-1">{u.providers.join(", ")}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
            <p className="mt-2 text-[11px] text-slate-500">Only the feature, provider, time and success are logged, never prompts, answers or personal data.</p>
          </div>
          <FeatureEvalPanel />
          {s.evals && (
            <div className="rounded-xl border border-slate-800 bg-slate-900 p-4 text-sm text-slate-300">
              <p className="font-semibold text-white">{`Latest evaluation (${String(s.evals.ranAt).slice(0, 10)}, ${s.evals.database})`}</p>
              <ul className="mt-2 space-y-1">
                <li>{`Matching Precision@5: hybrid ${s.evals.matching.precisionAt5.hybrid}, semantic ${s.evals.matching.precisionAt5.semantic}, keyword ${s.evals.matching.precisionAt5.keyword}, random ${s.evals.matching.precisionAt5.randomExpected} (${s.evals.matching.personas} personas)`}</li>
                {s.evals.heldOut?.hitRateAt5 && <li>{`Real applications, leave-one-out hit@5: hybrid ${s.evals.heldOut.hitRateAt5.hybrid} vs random ${s.evals.heldOut.hitRateAt5.randomExpected} (${s.evals.heldOut.trials} trials)`}</li>}
                {s.evals.fairness && <li>{`Fairness: name swaps change scores by ${s.evals.fairness.meanScoreChange} points on average; top-5 overlap ${s.evals.fairness.top5Overlap}`}</li>}
                <li>{`ServiceHero AI routing (basic mode): ${s.evals.hero.basicModeRouting.correct}/${s.evals.hero.basicModeRouting.total}; safety checks passed: ${s.evals.hero.safetyChecks.filter((c: { pass: boolean }) => c.pass).length}/${s.evals.hero.safetyChecks.length}`}</li>
                <li>{`Impact recount checks passed: ${s.evals.impact.checks.filter((c: { pass: boolean }) => c.pass).length}/${s.evals.impact.checks.length}`}</li>
              </ul>
              <p className="mt-2 text-[11px] text-slate-500">Run again with npm run eval:ai (add -- --ai to include the AI providers).</p>
            </div>
          )}
          <div className="grid gap-3 sm:grid-cols-3">
            {tile("Listings tagged by AI", `${s.listings.ai}/${s.listings.total}`, `${s.listings.keywords} by keyword rules, ${s.listings.untagged} untagged`)}
            {tile("Listings with embeddings", `${s.listings.embedded}/${s.listings.total}`, s.embedModel)}
            {tile("Waiting for safety review", s.pendingReview)}
            {tile("Ranking weights", `${s.weights.fit} fit / ${s.weights.growth} growth`, s.weights.learned ? `Learned from ${s.weights.trainedOn} applications` : "Hand-picked default")}
            {tile("Applications so far", s.applications, `Learning needs at least ${s.minApplications}`)}
          </div>
          <div className="flex flex-wrap gap-2">
            <button className="rounded-lg bg-slate-800 px-3 py-2 text-sm hover:bg-slate-700 disabled:opacity-50" disabled={!!busy} onClick={() => run("tag-missing", "Tag missing")}>
              {busy === "tag-missing" ? "Tagging…" : s.aiEnabled ? "Tag untagged + keyword-only listings with AI" : "Tag untagged listings"}
            </button>
            <button className="rounded-lg bg-slate-800 px-3 py-2 text-sm hover:bg-slate-700 disabled:opacity-50" disabled={!!busy} onClick={() => run("retag", "Re-tag all")}>
              {busy === "retag" ? "Re-tagging…" : "Re-tag every listing"}
            </button>
            <button className="rounded-lg bg-slate-800 px-3 py-2 text-sm hover:bg-slate-700 disabled:opacity-50" disabled={!!busy} onClick={() => run("embed", "Embed")}>
              {busy === "embed" ? "Embedding…" : "Recompute embeddings"}
            </button>
            <button className="rounded-lg bg-slate-800 px-3 py-2 text-sm hover:bg-slate-700 disabled:opacity-50" disabled={!!busy} onClick={() => run("retrain-demand", "Retrain demand model")}>
              {busy === "retrain-demand" ? "Training…" : "Retrain demand forecast"}
            </button>
            <button className="rounded-lg bg-slate-800 px-3 py-2 text-sm hover:bg-slate-700 disabled:opacity-50" disabled={!!busy} onClick={() => run("learn", "Learn weights")}>
              {busy === "learn" ? "Learning…" : "Learn ranking weights from applications"}
            </button>
          </div>
          {result && <pre className="whitespace-pre-wrap rounded-lg bg-slate-900 p-3 text-xs text-slate-300">{result}</pre>}
        </div>
      )}
    </AdminShell>
  );
}
