"use client";

import { useCallback, useEffect, useState } from "react";
import { AiBadge } from "@/components/AiBadge";

type A = { id: string; name: string | null; age: number | null; opportunity: string; matchScore: number | null };

/**
 * New applicants with their AI match score, for accepting or declining several at once.
 * (This was its own "Applicants" page; it now sits at the top of Applications.)
 * The score is the matching engine's fit between the listing and the student's profile;
 * it's a sorting aid, and a person still makes every decision.
 */
export function ApplicantBulkReview({ onChange }: { onChange?: () => void }) {
  const [items, setItems] = useState<A[] | null>(null);
  const [sel, setSel] = useState<string[]>([]);
  const [msg, setMsg] = useState("");
  const load = useCallback(() => {
    fetch("/api/org/applications").then((r) => r.json()).then((d) => setItems(d.items || [])).catch(() => setItems([]));
  }, []);
  useEffect(() => { load(); }, [load]);
  const toggle = (id: string) => setSel((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]));

  async function act(status: "ACCEPTED" | "REJECTED") {
    const r = await fetch("/api/org/applications/bulk", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ids: sel, status }) });
    const d = await r.json().catch(() => ({}));
    setMsg(r.ok ? `${d.updated} application(s) ${status === "ACCEPTED" ? "accepted" : "declined"}.` : d.error || "Something went wrong.");
    setSel([]);
    load();
    onChange?.();
  }

  if (items && items.length === 0 && !msg) return null;
  const sorted = [...(items ?? [])].sort((a, b) => (b.matchScore ?? -1) - (a.matchScore ?? -1));

  return (
    <section className="ai-surface mt-6 p-5" aria-labelledby="new-applicants">
      <div className="flex flex-wrap items-center gap-2">
        <h2 id="new-applicants" className="text-lg font-semibold text-slate-900">New applicants, sorted by AI match</h2>
        <AiBadge label="AI match" />
      </div>
      <p className="mt-1 text-sm text-slate-600">
        The match score compares each listing with the student&apos;s profile (interests, skills, schedule, distance). It&apos;s name-blind and only helps you sort; you decide. Open an application below for the AI requirement check.
      </p>
      <div className="mt-3 flex flex-wrap gap-2">
        <button className="btn-secondary text-sm" onClick={() => setSel(sorted.map((i) => i.id))}>Select all</button>
        <button className="btn-secondary text-sm" onClick={() => setSel(sorted.filter((i) => (i.matchScore ?? 0) >= 70).map((i) => i.id))}>Select matches 70%+</button>
        <button className="btn-primary text-sm" disabled={!sel.length} onClick={() => act("ACCEPTED")}>Accept ({sel.length})</button>
        <button className="btn-secondary text-sm" disabled={!sel.length} onClick={() => act("REJECTED")}>Decline ({sel.length})</button>
      </div>
      {msg && <p role="status" className="mt-2 text-sm text-slate-700">{msg}</p>}
      <div className="mt-3 overflow-x-auto rounded-xl border border-slate-200 bg-white">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-slate-200 text-slate-500">
            <tr><th className="p-3" /><th className="p-3">Volunteer</th><th className="p-3">Age</th><th className="p-3">Opportunity</th><th className="p-3 text-right">AI match</th></tr>
          </thead>
          <tbody>
            {!items && <tr><td className="p-4" colSpan={5}><div className="skeleton h-5 w-full" /></td></tr>}
            {items?.length === 0 && <tr><td className="p-4 text-slate-500" colSpan={5}>No new applications.</td></tr>}
            {sorted.map((a) => (
              <tr key={a.id} className="border-b border-slate-100 last:border-0">
                <td className="p-3"><input type="checkbox" checked={sel.includes(a.id)} onChange={() => toggle(a.id)} aria-label={`Select ${a.name}`} /></td>
                <td className="p-3">{a.name}</td>
                <td className="p-3">{a.age ?? "—"}</td>
                <td className="p-3">{a.opportunity}</td>
                <td className="p-3 text-right font-semibold text-violet-700">{a.matchScore != null ? `${Math.round(a.matchScore)}%` : "—"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
