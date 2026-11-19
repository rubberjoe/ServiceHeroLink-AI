"use client";

import { useCallback, useEffect, useState } from "react";

type State = { status: "running" | "done" | "error"; startedAt: string; finishedAt?: string; ai: boolean; md?: string; error?: string };

/** Admin: run the new-features evaluation on the server (with its AI keys) and read the report. */
export function FeatureEvalPanel() {
  const [state, setState] = useState<State | null>(null);
  const [aiAvailable, setAiAvailable] = useState(false);
  const [msg, setMsg] = useState("");

  const load = useCallback(() => {
    fetch("/api/admin/ai/feature-eval")
      .then((r) => r.json())
      .then((d) => {
        setState(d.state ?? null);
        setAiAvailable(!!d.aiAvailable);
      })
      .catch(() => {});
  }, []);

  useEffect(load, [load]);
  // While it runs, check every 20 s (this also keeps the server awake)
  useEffect(() => {
    if (state?.status !== "running") return;
    const t = setInterval(load, 20000);
    return () => clearInterval(t);
  }, [state?.status, load]);

  async function start() {
    setMsg("");
    const r = await fetch("/api/admin/ai/feature-eval", { method: "POST" });
    const d = await r.json().catch(() => ({}));
    if (!r.ok) setMsg(d.error || "Couldn't start it.");
    setState(d.state ?? null);
  }

  return (
    <section className="rounded-xl border border-slate-700 bg-slate-800/60 p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="font-semibold text-white">New-features evaluation</p>
          <p className="text-sm text-slate-400">
            Reflection skills (precision/recall/F1, quote accuracy), matching (P@5, R@5, nDCG@5), roadmap checks, natural-language search, ServiceHero AI task completion and hallucination tests.
            {aiAvailable ? " Uses this server's AI keys; AI calls are paced, so it takes about 15 minutes." : " No AI key on this server: only the non-AI parts will run."} Read-only.
          </p>
        </div>
        <button type="button" onClick={start} disabled={state?.status === "running"} className="rounded-lg bg-violet-600 px-4 py-2 text-sm font-medium text-white hover:bg-violet-500 disabled:opacity-50">
          {state?.status === "running" ? "Running…" : "Run evaluation"}
        </button>
      </div>
      {msg && <p className="mt-2 text-sm text-rose-300">{msg}</p>}
      {state && (
        <p className="mt-3 text-xs text-slate-400">
          {state.status === "running"
            ? `Started ${new Date(state.startedAt).toLocaleTimeString()}. Keep this page open; it refreshes itself.`
            : `${state.status === "done" ? "Finished" : "Failed"} ${state.finishedAt ? new Date(state.finishedAt).toLocaleString() : ""}${state.ai ? " (with AI)" : " (no AI)"}`}
        </p>
      )}
      {state?.status === "error" && <p className="mt-2 text-sm text-rose-300">{state.error}</p>}
      {state?.md && <pre className="mt-3 max-h-[32rem] overflow-auto whitespace-pre-wrap rounded-lg bg-slate-900 p-4 text-xs text-slate-200">{state.md}</pre>}
    </section>
  );
}
