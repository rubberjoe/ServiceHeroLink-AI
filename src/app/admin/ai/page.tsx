"use client";

import { useEffect, useState } from "react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import { AdminShell } from "@/components/admin/AdminShell";

type Status = {
  aiEnabled: boolean;
  model: string;
  embedModel: string;
  listings: { total: number; ai: number; keywords: number; untagged: number; embedded: number };
  pendingReview: number;
  applications: number;
  minApplications: number;
  weights: { fit: number; growth: number; learned?: boolean; trainedOn?: number; at?: string };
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
              ? `AI is on (${s.model}). Listing text, reflections and avoid phrases are sent without names, emails or ZIP codes.`
              : "AI is off: neither ANTHROPIC_API_KEY nor GEMINI_API_KEY is set on this server. Every feature is running on its keyword-rule fallback."}
          </p>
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
