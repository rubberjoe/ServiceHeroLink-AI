"use client";

import { useEffect, useRef, useState } from "react";
import { Navbar } from "@/components/Navbar";

type S = { id: string; title: string; opportunity: string; date: string; startTime: string; endTime: string };
/* eslint-disable @typescript-eslint/no-explicit-any */

function QR({ text }: { text: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const draw = () => { if (ref.current && !ref.current.firstChild) new (window as any).QRCode(ref.current, { text, width: 160, height: 160 }); };
    if ((window as any).QRCode) return draw();
    const s = document.createElement("script");
    s.src = "https://cdnjs.cloudflare.com/ajax/libs/qrcodejs/1.0.0/qrcode.min.js";
    s.onload = draw;
    document.body.appendChild(s);
  }, [text]);
  return <div ref={ref} className="inline-block rounded bg-white p-2" />;
}

export default function OrgCheckin() {
  const [shifts, setShifts] = useState<S[]>([]);
  useEffect(() => { fetch("/api/org/checkin-shifts").then((r) => r.json()).then((d) => setShifts(d.shifts || [])); }, []);
  return (
    <div className="min-h-screen">
      <div className="print:hidden"><Navbar /></div>
      <main className="mx-auto max-w-5xl px-4 py-8">
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-bold text-slate-900">Shift check-in codes</h1>
          <button className="btn-secondary print:hidden" onClick={() => window.print()}>Print</button>
        </div>
        <p className="mt-1 text-slate-600">Volunteers scan a code to check in, then scan again to check out. Check-out records their hours.</p>
        <div className="mt-6 grid gap-4 sm:grid-cols-2">
          {shifts.length === 0 && <p className="text-slate-500">No upcoming open shifts. Create a shift on the Schedule page first.</p>}
          {shifts.map((s) => (
            <div key={s.id} className="rounded-xl border border-slate-200 bg-white p-4 text-center">
              <p className="font-semibold">{s.opportunity} — {s.title}</p>
              <p className="mb-3 text-sm text-slate-500">{new Date(s.date).toLocaleDateString("en-US", { timeZone: "UTC" })} · {s.startTime}–{s.endTime}</p>
              <QR text={`${typeof window !== "undefined" ? window.location.origin : ""}/checkin/${s.id}`} />
            </div>
          ))}
        </div>
      </main>
    </div>
  );
}
