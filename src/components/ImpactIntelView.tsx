"use client";

import { useState } from "react";
import { Sparkles, ShieldCheck, Table2, BarChart3 } from "lucide-react";
import { MiniBars } from "@/components/MiniBars";
import type { ImpactFacts, ImpactNarrative } from "@/lib/impact-intel";

const GAP_LABEL: Record<string, string> = {
  "more interest than listings": "More interest than listings",
  "more listings than interest": "More listings than interest",
  balanced: "Balanced",
  "no data": "–",
};

/** Impact report: verified headline numbers, a checked written summary, trends, causes and places. */
export function ImpactIntelView({ facts: f, narrative: n }: { facts: ImpactFacts; narrative: ImpactNarrative }) {
  const [asTable, setAsTable] = useState(false);
  const tiles: [string, string | number, string][] = [
    ["Verified hours", f.verifiedHours, "Verified"],
    ["Volunteers with verified hours", f.verifiedVolunteers, "Verified"],
    ["Shifts completed", f.completedShifts, "Verified"],
    ["Applications", f.applications, "Counted"],
    ...(f.scope === "platform" ? ([["Open opportunities", f.openOpportunities, "Counted"]] as [string, number, string][]) : []),
    ...(f.completionRatePct != null ? ([["Accepted volunteers who completed", `${f.completionRatePct}%`, "Counted"]] as [string, string, string][]) : []),
  ];
  return (
    <div className="space-y-8">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {tiles.map(([label, value, kind]) => (
          <div key={label} className="rounded-xl border border-slate-200 bg-white p-4">
            <p className="text-3xl font-bold text-brand-700">{value}</p>
            <p className="text-sm text-slate-600">{label}</p>
            <p className="mt-1 inline-flex items-center gap-1 text-[11px] font-medium text-emerald-700">
              <ShieldCheck className="h-3 w-3" aria-hidden="true" /> {kind}
            </p>
          </div>
        ))}
      </div>
      {f.selfReportedHours > 0 && (
        <p className="-mt-5 text-xs text-slate-500">{`Plus ${f.selfReportedHours} self-reported hours from students' own plans (not verified, not included above).`}</p>
      )}

      <section className="rounded-xl border border-violet-200 bg-gradient-to-br from-violet-50 to-white p-5" aria-labelledby="summary">
        <h2 id="summary" className="flex items-center gap-2 font-semibold text-slate-900">
          <Sparkles className="h-5 w-5 text-violet-600" aria-hidden="true" /> {n.source === "ai" ? "AI summary" : "Summary"}
        </h2>
        <p className="mt-2 text-lg text-slate-900">{n.headline}</p>
        {n.findings.length > 0 && (
          <ul className="mt-2 list-disc space-y-1 pl-5 text-slate-700">
            {n.findings.map((x) => (
              <li key={x}>{x}</li>
            ))}
          </ul>
        )}
        {n.suggestions.length > 0 && (
          <>
            <h3 className="mt-3 text-sm font-semibold text-slate-900">Ideas</h3>
            <ul className="mt-1 list-disc space-y-1 pl-5 text-slate-700">
              {n.suggestions.map((x) => (
                <li key={x}>{x}</li>
              ))}
            </ul>
          </>
        )}
        <p className="mt-3 text-xs text-slate-500">
          {n.source === "ai"
            ? `Written by AI from the counts on this page. Every number in it is checked against those counts${n.rejected?.length ? `; ${n.rejected.length} sentence${n.rejected.length === 1 ? " was" : "s were"} removed because a number didn't match` : ""}. It describes patterns, not causes.`
            : "Written by rules from the counts on this page."}
        </p>
      </section>

      <section aria-labelledby="trend">
        <div className="flex items-center justify-between">
          <h2 id="trend" className="text-lg font-semibold text-slate-900">Last 12 months</h2>
          <button type="button" className="inline-flex items-center gap-1 text-sm font-medium text-brand-700 hover:underline" onClick={() => setAsTable(!asTable)}>
            {asTable ? <BarChart3 className="h-4 w-4" aria-hidden="true" /> : <Table2 className="h-4 w-4" aria-hidden="true" />} {asTable ? "Show charts" : "Show as table"}
          </button>
        </div>
        {asTable ? (
          <div className="mt-3 overflow-x-auto rounded-xl border border-slate-200 bg-white">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 text-slate-500">
                <tr>
                  <th className="p-2">Month</th>
                  <th className="p-2 text-right">Verified hours</th>
                  <th className="p-2 text-right">Volunteers</th>
                  <th className="p-2 text-right">Applications</th>
                </tr>
              </thead>
              <tbody>
                {f.monthly.map((m) => (
                  <tr key={m.month} className="border-b border-slate-100 last:border-0">
                    <td className="p-2">{m.month}</td>
                    <td className="p-2 text-right">{m.hours}</td>
                    <td className="p-2 text-right">{m.volunteers}</td>
                    <td className="p-2 text-right">{m.applications}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="mt-3 grid gap-3 md:grid-cols-3">
            <MiniBars title="Verified hours" unit="hours" data={f.monthly.map((m) => ({ label: m.month.split(" ")[0], value: m.hours }))} />
            <MiniBars title="Volunteers" unit="volunteers" data={f.monthly.map((m) => ({ label: m.month.split(" ")[0], value: m.volunteers }))} />
            <MiniBars title="Applications" unit="applications" data={f.monthly.map((m) => ({ label: m.month.split(" ")[0], value: m.applications }))} />
          </div>
        )}
      </section>

      {f.causes.length > 0 && (
        <section aria-labelledby="causes">
          <h2 id="causes" className="text-lg font-semibold text-slate-900">By cause</h2>
          <div className="mt-3 overflow-x-auto rounded-xl border border-slate-200 bg-white">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 text-slate-500">
                <tr>
                  <th className="p-2">Cause</th>
                  <th className="p-2 text-right">Verified hours</th>
                  <th className="p-2 text-right">Applications</th>
                  <th className="p-2 text-right">Open listings</th>
                  {f.scope === "platform" && <th className="p-2 text-right">Interested students</th>}
                  {f.scope === "platform" && <th className="p-2">Interest vs. listings</th>}
                </tr>
              </thead>
              <tbody>
                {f.causes.map((c) => (
                  <tr key={c.cause} className="border-b border-slate-100 last:border-0">
                    <td className="p-2">{c.cause}</td>
                    <td className="p-2 text-right">{c.verifiedHours}</td>
                    <td className="p-2 text-right">{c.applications}</td>
                    <td className="p-2 text-right">{c.openListings}</td>
                    {f.scope === "platform" && <td className="p-2 text-right">{c.interestedStudents}</td>}
                    {f.scope === "platform" && <td className={`p-2 ${c.gap === "more interest than listings" ? "font-medium text-amber-800" : "text-slate-600"}`}>{GAP_LABEL[c.gap]}</td>}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {f.scope === "platform" && <p className="mt-1 text-xs text-slate-500">&ldquo;More interest than listings&rdquo; means at least twice as many students chose that cause as there are open listings for it: a place more organizations could help.</p>}
        </section>
      )}

      {f.places.length > 0 && (
        <section aria-labelledby="places">
          <h2 id="places" className="text-lg font-semibold text-slate-900">Where opportunities are</h2>
          <div className="mt-3 overflow-x-auto rounded-xl border border-slate-200 bg-white">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 text-slate-500">
                <tr>
                  <th className="p-2">Town</th>
                  <th className="p-2 text-right">Open listings</th>
                  {f.scope === "platform" && <th className="p-2 text-right">Students</th>}
                </tr>
              </thead>
              <tbody>
                {f.places.map((p) => (
                  <tr key={p.city} className="border-b border-slate-100 last:border-0">
                    <td className="p-2">{p.city}</td>
                    <td className="p-2 text-right">{p.openListings}</td>
                    {f.scope === "platform" && <td className="p-2 text-right">{p.students}</td>}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {f.scope === "platform" && <p className="mt-1 text-xs text-slate-500">Student counts are by town only, and shown only when there are at least 5, so no one can be picked out.</p>}
        </section>
      )}
    </div>
  );
}
