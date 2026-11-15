"use client";

import { useEffect, useState } from "react";
import { Navbar } from "@/components/Navbar";
import { ImpactIntelView } from "@/components/ImpactIntelView";
import type { ImpactFacts, ImpactNarrative } from "@/lib/impact-intel";

type Impact = {
  organization: string; totalHours: number; volunteers: number; shiftsCompleted: number; applications: number; accepted: number;
  opportunities: { title: string; hours: number; shifts: number; volunteers: number }[];
};

export default function ImpactReport() {
  const [d, setD] = useState<Impact | null>(null);
  const [intel, setIntel] = useState<{ facts: ImpactFacts; narrative: ImpactNarrative } | null>(null);
  useEffect(() => { fetch("/api/org/impact").then((r) => r.json()).then(setD); }, []);
  useEffect(() => { fetch("/api/org/ai/impact").then((r) => (r.ok ? r.json() : null)).then(setIntel).catch(() => {}); }, []);
  const stats = d ? [
    ["Volunteer hours", d.totalHours], ["Volunteers", d.volunteers], ["Shifts completed", d.shiftsCompleted], ["Applications", d.applications],
  ] : [];
  return (
    <div className="min-h-screen">
      <div className="print:hidden"><Navbar /></div>
      <main className="mx-auto max-w-4xl px-4 py-8">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-sm font-medium uppercase tracking-wide text-brand-700">Impact report</p>
            <h1 className="text-3xl font-bold text-slate-900">{d?.organization ?? "Loading…"}</h1>
            <p className="text-slate-600">Generated {new Date().toLocaleDateString()} · based on shifts marked completed</p>
          </div>
          <button className="btn-secondary print:hidden" onClick={() => window.print()}>Print / Save as PDF</button>
        </div>

        <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {stats.map(([label, value]) => (
            <div key={label} className="rounded-xl border border-slate-200 bg-white p-4">
              <p className="text-3xl font-bold text-brand-700">{value}</p>
              <p className="text-sm text-slate-500">{label}</p>
            </div>
          ))}
        </div>
        {d && d.applications > 0 && (
          <p className="mt-3 text-sm text-slate-600">{d.accepted} of {d.applications} applications accepted.</p>
        )}

        <h2 className="mt-8 text-lg font-semibold text-slate-900">By opportunity</h2>
        <div className="mt-2 overflow-x-auto rounded-xl border border-slate-200 bg-white">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 text-slate-500">
              <tr><th className="p-3">Opportunity</th><th className="p-3 text-right">Hours</th><th className="p-3 text-right">Volunteers</th><th className="p-3 text-right">Shifts</th></tr>
            </thead>
            <tbody>
              {d && d.opportunities.length === 0 && <tr><td className="p-4 text-slate-500" colSpan={4}>No completed shifts yet. Hours appear here after volunteers check out of a shift.</td></tr>}
              {d?.opportunities.map((o) => (
                <tr key={o.title} className="border-b border-slate-100 last:border-0">
                  <td className="p-3">{o.title}</td><td className="p-3 text-right font-medium">{o.hours}</td>
                  <td className="p-3 text-right">{o.volunteers}</td><td className="p-3 text-right">{o.shifts}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {intel && (
          <section className="mt-10 break-before-page">
            <h2 className="mb-3 text-lg font-semibold text-slate-900">Impact intelligence</h2>
            <ImpactIntelView facts={intel.facts} narrative={intel.narrative} />
          </section>
        )}
      </main>
    </div>
  );
}
