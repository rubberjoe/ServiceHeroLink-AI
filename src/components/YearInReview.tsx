"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Download, Loader2, Share2, Sparkles, CalendarHeart } from "lucide-react";
import { AiBadge } from "@/components/AiBadge";

type Top = { name: string; hours: number } | null;
type Recap = {
  year: number; hours: number; shifts: number; organizations: number;
  topCause: Top; topOrg: Top; topSkill: Top; longestStreak: number; busiestMonth: string | null; byMonth: number[];
};
type Summary = { summary: string; nextStep: string; source: "ai" | "template" };

const M = ["J", "F", "M", "A", "M", "J", "J", "A", "S", "O", "N", "D"];
const thisYear = new Date().getFullYear();

/**
 * Year in review on Skill Growth (this was the separate "My Year" page). Our code computes the
 * numbers; the AI writes the summary from them, and can't add a number of its own.
 */
export function YearInReview() {
  const [year, setYear] = useState(thisYear);
  const [r, setR] = useState<Recap | null>(null);
  const [s, setS] = useState<Summary | null>(null);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState("");

  useEffect(() => {
    setR(null);
    setS(null);
    fetch(`/api/student/recap?year=${year}`).then((x) => x.json()).then(setR).catch(() => {});
  }, [year]);

  // Links to /growth#year (and the old /recap page) land here once the section has loaded
  useEffect(() => {
    if (r && window.location.hash === "#year") document.getElementById("year")?.scrollIntoView({ behavior: "smooth" });
  }, [r]);

  async function write() {
    setBusy(true);
    const d = await fetch(`/api/student/recap/summary?year=${year}`, { method: "POST" }).then((x) => x.json()).catch(() => null);
    setBusy(false);
    if (d?.summary) setS(d);
  }

  const img = `/api/student/recap/image?year=${year}`;
  async function share() {
    setNote("");
    try {
      const blob = await fetch(img).then((x) => x.blob());
      const file = new File([blob], `my-${year}-in-service.png`, { type: "image/png" });
      if (navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file], text: `I volunteered ${r?.hours} hours in ${year} with ServiceHeroLink!` });
        return;
      }
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = file.name;
      a.click();
      setNote("Image downloaded.");
    } catch {}
  }

  const max = Math.max(1, ...(r?.byMonth ?? [0]));
  return (
    <section id="year" className="ai-surface mt-8 scroll-mt-20 p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="flex flex-wrap items-center gap-2 text-lg font-semibold text-slate-900">
          <CalendarHeart className="h-5 w-5 text-violet-600" aria-hidden="true" /> Your year in service <AiBadge />
        </h2>
        <label className="text-sm text-slate-600">
          Year{" "}
          <select className="input ml-1 inline-block w-auto" value={year} onChange={(e) => setYear(Number(e.target.value))}>
            {Array.from({ length: Math.max(1, thisYear - 2023) }, (_, i) => thisYear - i).map((y) => <option key={y}>{y}</option>)}
          </select>
        </label>
      </div>

      {!r ? (
        <div className="skeleton mt-4 h-32 w-full" />
      ) : r.hours === 0 ? (
        <p className="mt-3 text-sm text-slate-600">
          {`No verified hours in ${r.year} yet. Your year in review fills in as organizations mark your shifts completed. `}
          <Link href="/matches" className="font-medium text-violet-700 underline">See your AI matches</Link>
        </p>
      ) : (
        <>
          <div className="mt-4 grid gap-4 sm:grid-cols-[1fr_220px]">
            <div>
              <div className="grid grid-cols-3 gap-2 text-center">
                {[[r.hours, "verified hours"], [r.shifts, "shifts"], [r.organizations, "organizations"]].map(([v, l]) => (
                  <div key={String(l)} className="rounded-xl bg-white/70 p-3 ring-1 ring-slate-100">
                    <p className="text-2xl font-bold text-slate-900">{v}</p>
                    <p className="text-xs text-slate-500">{l}</p>
                  </div>
                ))}
              </div>
              {s ? (
                <div className="mt-4 rounded-xl bg-violet-50/70 p-4 text-sm" role="status">
                  <p className="text-slate-800">{s.summary}</p>
                  <p className="mt-2 font-medium text-violet-800">{s.nextStep}</p>
                  <p className="mt-2 text-xs text-slate-500">{s.source === "ai" ? "Written by AI from the numbers above. It can't add numbers of its own." : "Written from your numbers (the AI wasn't available)."}</p>
                </div>
              ) : (
                <button type="button" onClick={write} disabled={busy} className="ai-btn mt-4">
                  {busy ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : <Sparkles className="h-4 w-4" aria-hidden="true" />} Write my year summary
                </button>
              )}
            </div>
            <div>
              <div className="flex h-24 items-end gap-1" aria-label="Hours by month">
                {r.byMonth.map((h, i) => (
                  <div key={i} className="flex flex-1 flex-col items-center gap-1">
                    <div className="w-full rounded-t bg-violet-400/80" style={{ height: `${(h / max) * 72}px` }} title={`${h} hrs`} />
                    <span className="text-[10px] text-slate-500">{M[i]}</span>
                  </div>
                ))}
              </div>
              <ul className="mt-3 space-y-0.5 text-xs text-slate-600">
                {r.topCause && <li>{`Top cause: ${r.topCause.name}`}</li>}
                {r.topSkill && <li>{`Top skill: ${r.topSkill.name}`}</li>}
                {r.busiestMonth && <li>{`Busiest month: ${r.busiestMonth}`}</li>}
              </ul>
            </div>
          </div>
          <div className="mt-4 flex flex-wrap items-center gap-2">
            <button type="button" onClick={share} className="btn-secondary inline-flex items-center gap-2 text-sm"><Share2 className="h-4 w-4" aria-hidden="true" /> Share image</button>
            <a href={img} download={`my-${year}-in-service.png`} className="btn-secondary inline-flex items-center gap-2 text-sm"><Download className="h-4 w-4" aria-hidden="true" /> Download</a>
            {note && <span role="status" className="text-sm text-slate-600">{note}</span>}
          </div>
        </>
      )}
    </section>
  );
}
