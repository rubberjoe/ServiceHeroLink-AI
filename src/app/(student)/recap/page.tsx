"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Download, Share2 } from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { Confetti } from "@/components/Confetti";

type Top = { name: string; hours: number } | null;
type Recap = {
  year: number; firstName: string; hours: number; shifts: number; organizations: number;
  topCause: Top; topOrg: Top; topSkill: Top; longestStreak: number; busiestMonth: string | null;
  byMonth: number[]; badges: { name: string; kind: string; hours: number; tier: { name: string; emoji: string } | null }[];
};

const M = ["J", "F", "M", "A", "M", "J", "J", "A", "S", "O", "N", "D"];
const thisYear = new Date().getFullYear();

/** Spotify-Wrapped-style "Year in Service", with a story-sized image to share. */
export default function RecapPage() {
  const [year, setYear] = useState(thisYear);
  const [r, setR] = useState<Recap | null>(null);
  const [party, setParty] = useState(false);
  const [note, setNote] = useState("");

  useEffect(() => {
    setR(null);
    fetch(`/api/student/recap?year=${year}`).then((x) => x.json()).then((d) => { setR(d); if (d.hours > 0) setParty(true); }).catch(() => {});
  }, [year]);

  const img = `/api/student/recap/image?year=${year}`;
  async function share() {
    setNote("");
    try {
      const blob = await fetch(img).then((x) => x.blob());
      const file = new File([blob], `my-${year}-in-service.png`, { type: "image/png" });
      const text = `I volunteered ${r?.hours} hours in ${year} with ServiceHeroLink!`;
      if (navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file], text });
        return;
      }
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = file.name;
      a.click();
      setNote("Image downloaded. Post it to your story!");
    } catch {}
  }

  const max = Math.max(1, ...(r?.byMonth ?? [0]));
  return (
    <div className="min-h-screen">
      {party && <Confetti onDone={() => setParty(false)} />}
      <Navbar />
      <main className="mx-auto max-w-3xl px-4 py-8 sm:px-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-2xl font-bold text-slate-900 sm:text-3xl">My Year in Service</h1>
          <label className="text-sm text-slate-600">Year{" "}
            <select className="input ml-1 inline-block w-auto" value={year} onChange={(e) => setYear(Number(e.target.value))}>
              {Array.from({ length: Math.max(1, thisYear - 2023) }, (_, i) => thisYear - i).map((y) => <option key={y}>{y}</option>)}
            </select>
          </label>
        </div>

        {!r ? (
          <div className="skeleton mt-6 h-96 w-full" />
        ) : r.hours === 0 ? (
          <div className="mt-6 rounded-2xl border border-slate-200 bg-white p-8 text-center">
            <p className="text-4xl">🌱</p>
            <h2 className="mt-2 text-lg font-semibold">No verified hours in {r.year} yet</h2>
            <p className="mt-1 text-slate-600">Your recap fills in as organizations mark your shifts completed.</p>
            <Link href="/discover" className="btn-primary mt-4 inline-block">Find your first shift</Link>
          </div>
        ) : (
          <>
            <section className="fade-up mt-6 overflow-hidden rounded-3xl bg-gradient-to-br from-brand-500 via-brand-700 to-emerald-950 p-8 text-center text-white shadow-xl">
              <p className="text-lg text-brand-100">{r.firstName ? `${r.firstName}, in ${r.year} you gave` : `In ${r.year} you gave`}</p>
              <p className="mt-2 text-7xl font-black text-amber-200 sm:text-8xl">{r.hours}</p>
              <p className="text-xl">verified volunteer hours</p>
              <div className="mx-auto mt-8 grid max-w-md grid-cols-2 gap-3">
                <div className="rounded-2xl bg-white/10 p-4"><p className="text-4xl font-bold">{r.shifts}</p><p className="text-sm text-brand-100">shifts</p></div>
                <div className="rounded-2xl bg-white/10 p-4"><p className="text-4xl font-bold">{r.organizations}</p><p className="text-sm text-brand-100">organizations</p></div>
              </div>
              <ul className="mt-8 space-y-2 text-lg">
                {r.topCause && <li>❤️ Top cause: <strong>{r.topCause.name}</strong> ({r.topCause.hours} hrs)</li>}
                {r.topOrg && <li>🏠 Most hours with: <strong>{r.topOrg.name}</strong></li>}
                {r.topSkill && <li>🛠️ Top skill: <strong>{r.topSkill.name}</strong></li>}
                {r.longestStreak > 1 && <li>🔥 Longest streak: <strong>{r.longestStreak} weeks</strong> in a row</li>}
                {r.busiestMonth && <li>📅 Busiest month: <strong>{r.busiestMonth}</strong></li>}
              </ul>
              <div className="mx-auto mt-8 flex h-24 max-w-md items-end gap-1" aria-label="Hours by month">
                {r.byMonth.map((h, i) => (
                  <div key={i} className="flex flex-1 flex-col items-center gap-1">
                    <div className="w-full rounded-t bg-amber-200/90" style={{ height: `${(h / max) * 72}px` }} title={`${h} hrs`} />
                    <span className="text-[10px] text-brand-100">{M[i]}</span>
                  </div>
                ))}
              </div>
              {r.badges.length > 0 && (
                <div className="mt-6 flex flex-wrap justify-center gap-2">
                  {r.badges.map((b) => <span key={b.kind + b.name} className="rounded-full bg-white/15 px-3 py-1 text-sm">{b.tier?.emoji} {b.name}</span>)}
                </div>
              )}
            </section>

            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
              <button type="button" onClick={share} className="btn-primary inline-flex items-center gap-2"><Share2 className="h-4 w-4" aria-hidden="true" /> Share to your story</button>
              <a href={img} download={`my-${year}-in-service.png`} className="btn-secondary inline-flex items-center gap-2"><Download className="h-4 w-4" aria-hidden="true" /> Download image</a>
            </div>
            {note && <p role="status" className="mt-2 text-center text-sm text-brand-700">{note}</p>}
            <details className="mt-6 text-center text-sm text-slate-500">
              <summary className="cursor-pointer">Preview the story image</summary>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={img} alt={`My ${year} in Service story image`} className="mx-auto mt-3 w-64 rounded-2xl shadow-lg" loading="lazy" />
            </details>
          </>
        )}
      </main>
    </div>
  );
}
