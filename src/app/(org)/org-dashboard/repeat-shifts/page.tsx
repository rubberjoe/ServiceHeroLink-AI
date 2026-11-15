"use client";

import { useEffect, useState } from "react";
import { Navbar } from "@/components/Navbar";

export default function RepeatShifts() {
  const [opps, setOpps] = useState<{ id: string; title: string }[]>([]);
  const [f, setF] = useState({ opportunityId: "", title: "", startDate: "", startTime: "09:00", endTime: "12:00", weeks: 8, capacity: 5 });
  const [msg, setMsg] = useState("");
  useEffect(() => { fetch("/api/opportunities/mine").then((r) => r.json()).then((d) => setOpps(d.items || [])); }, []);
  const set = (k: string, v: string | number) => setF((p) => ({ ...p, [k]: v }));

  async function go() {
    setMsg("Creating…");
    const r = await fetch("/api/org/shifts/repeat", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(f) });
    const d = await r.json();
    setMsg(r.ok ? `Created ${d.created} weekly shifts. Find them on the Schedule page.` : d.error);
  }

  return (
    <div className="min-h-screen">
      <Navbar />
      <main className="mx-auto max-w-xl px-4 py-8">
        <h1 className="text-2xl font-bold text-slate-900">Repeat shifts</h1>
        <p className="mt-1 text-slate-600">Make the same shift every week in one step.</p>
        <div className="mt-6 grid gap-3 rounded-xl border border-slate-200 bg-white p-5">
          <label className="text-sm">Opportunity
            <select className="input mt-1 w-full" value={f.opportunityId} onChange={(e) => set("opportunityId", e.target.value)}>
              <option value="">Choose…</option>{opps.map((o) => <option key={o.id} value={o.id}>{o.title}</option>)}
            </select></label>
          <label className="text-sm">Shift name<input className="input mt-1 w-full" value={f.title} onChange={(e) => set("title", e.target.value)} placeholder="Saturday sorting shift" /></label>
          <label className="text-sm">First date<input type="date" className="input mt-1 w-full" value={f.startDate} onChange={(e) => set("startDate", e.target.value)} /></label>
          <div className="grid grid-cols-2 gap-3">
            <label className="text-sm">Start<input type="time" className="input mt-1 w-full" value={f.startTime} onChange={(e) => set("startTime", e.target.value)} /></label>
            <label className="text-sm">End<input type="time" className="input mt-1 w-full" value={f.endTime} onChange={(e) => set("endTime", e.target.value)} /></label>
            <label className="text-sm">Weeks (1–26)<input type="number" min={1} max={26} className="input mt-1 w-full" value={f.weeks} onChange={(e) => set("weeks", +e.target.value)} /></label>
            <label className="text-sm">Volunteers needed<input type="number" min={1} className="input mt-1 w-full" value={f.capacity} onChange={(e) => set("capacity", +e.target.value)} /></label>
          </div>
          <button className="btn-primary" onClick={go}>Create shifts</button>
          {msg && <p className="text-sm text-slate-700">{msg}</p>}
        </div>
      </main>
    </div>
  );
}
