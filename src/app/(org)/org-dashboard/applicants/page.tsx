"use client";

import { useCallback, useEffect, useState } from "react";
import { Navbar } from "@/components/Navbar";
import { AiBadge } from "@/components/AiBadge";

type A = { id: string; name: string | null; age: number | null; opportunity: string; matchScore: number | null };

export default function Applicants() {
  const [items, setItems] = useState<A[]>([]);
  const [sel, setSel] = useState<string[]>([]);
  const [msg, setMsg] = useState("");
  const load = useCallback(() => { fetch("/api/org/applications").then((r) => r.json()).then((d) => setItems(d.items || [])); }, []);
  useEffect(() => { load(); }, [load]);
  const toggle = (id: string) => setSel((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]));

  async function act(status: "ACCEPTED" | "REJECTED") {
    const r = await fetch("/api/org/applications/bulk", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ids: sel, status }) });
    const d = await r.json();
    setMsg(r.ok ? `${d.updated} application(s) ${status === "ACCEPTED" ? "accepted" : "declined"}.` : d.error);
    setSel([]); load();
  }

  return (
    <div className="min-h-screen">
      <Navbar />
      <main className="mx-auto max-w-4xl px-4 py-8">
        <AiBadge label="AI applicant check" className="mb-2" />
        <h1 className="text-2xl font-bold text-slate-900">New applicants</h1>
        <div className="mt-4 flex flex-wrap gap-2">
          <button className="btn-secondary" onClick={() => setSel(items.map((i) => i.id))}>Select all</button>
          <button className="btn-secondary" onClick={() => setSel(items.filter((i) => (i.matchScore ?? 0) >= 70).map((i) => i.id))}>Select matches 70%+</button>
          <button className="btn-primary" disabled={!sel.length} onClick={() => act("ACCEPTED")}>Accept ({sel.length})</button>
          <button className="btn-secondary" disabled={!sel.length} onClick={() => act("REJECTED")}>Decline ({sel.length})</button>
        </div>
        {msg && <p className="mt-2 text-sm text-slate-700">{msg}</p>}
        <div className="mt-4 overflow-x-auto rounded-xl border border-slate-200 bg-white">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 text-slate-500"><tr><th className="p-3" /><th className="p-3">Volunteer</th><th className="p-3">Age</th><th className="p-3">Opportunity</th><th className="p-3 text-right">Match</th></tr></thead>
            <tbody>
              {items.length === 0 && <tr><td className="p-4 text-slate-500" colSpan={5}>No new applications.</td></tr>}
              {items.map((a) => (
                <tr key={a.id} className="border-b border-slate-100 last:border-0">
                  <td className="p-3"><input type="checkbox" checked={sel.includes(a.id)} onChange={() => toggle(a.id)} aria-label={`Select ${a.name}`} /></td>
                  <td className="p-3">{a.name}</td><td className="p-3">{a.age ?? "—"}</td><td className="p-3">{a.opportunity}</td>
                  <td className="p-3 text-right font-medium">{a.matchScore != null ? `${Math.round(a.matchScore)}%` : "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </main>
    </div>
  );
}
