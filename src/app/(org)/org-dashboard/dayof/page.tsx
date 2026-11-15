"use client";

import { useEffect, useState } from "react";
import { Navbar } from "@/components/Navbar";

type S = { id: string; title: string; opportunity: string; date: string; startTime: string };
type R = { name: string; email: string; role: string; status: string };

export default function DayOf() {
  const [shifts, setShifts] = useState<S[]>([]);
  const [shiftId, setShiftId] = useState("");
  const [rows, setRows] = useState<R[]>([]);

  useEffect(() => { fetch("/api/org/checkin-shifts").then((r) => r.json()).then((d) => { setShifts(d.shifts || []); if (d.shifts?.[0]) setShiftId(d.shifts[0].id); }); }, []);
  useEffect(() => {
    if (!shiftId) return;
    const load = () => fetch(`/api/org/roster?shiftId=${shiftId}`).then((r) => r.json()).then((d) => setRows(d.items || []));
    load();
    const t = setInterval(load, 15000);
    return () => clearInterval(t);
  }, [shiftId]);

  const here = rows.filter((r) => r.status !== "Not arrived").length;
  return (
    <div className="min-h-screen">
      <div className="print:hidden"><Navbar /></div>
      <main className="mx-auto max-w-4xl px-4 py-8">
        <h1 className="text-2xl font-bold text-slate-900">Day-of roster</h1>
        <div className="mt-4 flex flex-wrap items-center gap-3 print:hidden">
          <select className="input" value={shiftId} onChange={(e) => setShiftId(e.target.value)}>
            {shifts.map((s) => <option key={s.id} value={s.id}>{s.opportunity} — {s.title} · {new Date(s.date).toLocaleDateString("en-US", { timeZone: "UTC" })} {s.startTime}</option>)}
          </select>
          {shiftId && <a className="btn-secondary" href={`/api/org/roster?shiftId=${shiftId}&format=csv`}>Download CSV</a>}
          <button className="btn-secondary" onClick={() => window.print()}>Print sign-in sheet</button>
        </div>
        <p className="mt-4 text-lg font-semibold text-brand-700">{here} of {rows.length} here <span className="text-sm font-normal text-slate-500">(updates every 15 seconds)</span></p>
        <div className="mt-2 overflow-x-auto rounded-xl border border-slate-200 bg-white">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 text-slate-500"><tr><th className="p-3">Volunteer</th><th className="p-3">Role</th><th className="p-3">Status</th><th className="p-3">Signature</th></tr></thead>
            <tbody>
              {rows.length === 0 && <tr><td className="p-4 text-slate-500" colSpan={4}>{shifts.length ? "No volunteers assigned to this shift yet." : "No upcoming open shifts."}</td></tr>}
              {rows.map((r) => (
                <tr key={r.email} className="border-b border-slate-100 last:border-0">
                  <td className="p-3">{r.name}</td><td className="p-3">{r.role}</td>
                  <td className="p-3"><span className={`rounded-full px-2 py-0.5 text-xs font-medium ${r.status === "Not arrived" ? "bg-slate-100 text-slate-600" : "bg-brand-100 text-brand-800"}`}>{r.status}</span></td>
                  <td className="p-3"><span className="inline-block w-40 border-b border-slate-300" /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </main>
    </div>
  );
}
