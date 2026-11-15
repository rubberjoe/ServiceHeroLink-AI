"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Trophy } from "lucide-react";
import { Navbar } from "@/components/Navbar";

type School = { key: string; name: string; hours: number; volunteers: number; isMine: boolean; top: { name: string; hours: number }[] };
type Data = { label: string; schools: School[]; mine: { school: string | null; optedIn: boolean } | null };

const PERIODS = [
  { key: "month", label: "This month" },
  { key: "year", label: "School year" },
  { key: "all", label: "All time" },
];
const MEDALS = ["🥇", "🥈", "🥉"];

/** Schools compete on verified hours. Only students who opt in are counted or shown. */
export default function LeaderboardPage() {
  const [period, setPeriod] = useState("month");
  const [d, setD] = useState<Data | null>(null);
  const [open, setOpen] = useState<string | null>(null);

  useEffect(() => {
    setD(null);
    fetch(`/api/leaderboard?period=${period}`).then((r) => r.json()).then(setD).catch(() => {});
  }, [period]);

  const max = Math.max(1, ...(d?.schools.map((s) => s.hours) ?? [1]));
  return (
    <div className="min-h-screen">
      <Navbar />
      <main className="mx-auto max-w-3xl px-4 py-8 sm:px-6">
        <h1 className="flex items-center gap-2 text-2xl font-bold text-slate-900 sm:text-3xl"><Trophy className="h-7 w-7 text-amber-500" aria-hidden="true" /> School leaderboard</h1>
        <p className="mt-1 text-slate-600">Which school gives the most verified volunteer hours? Every completed shift counts for your school.</p>

        <div className="mt-4 flex flex-wrap gap-2" role="tablist">
          {PERIODS.map((p) => (
            <button key={p.key} role="tab" aria-selected={period === p.key} onClick={() => setPeriod(p.key)}
              className={`rounded-full px-4 py-1.5 text-sm font-medium transition ${period === p.key ? "bg-brand-600 text-white" : "bg-slate-100 text-slate-700 hover:bg-slate-200"}`}>
              {p.label}
            </button>
          ))}
        </div>

        {d?.mine && (!d.mine.optedIn || !d.mine.school) && (
          <p className="mt-4 rounded-lg bg-amber-50 px-4 py-3 text-sm text-amber-900">
            Your hours aren&apos;t counted yet. <Link href="/profile" className="font-medium underline">Add your school and opt in</Link> on your profile to put your school on the board.
          </p>
        )}

        {!d ? (
          <div className="skeleton mt-6 h-64 w-full" />
        ) : d.schools.length === 0 ? (
          <div className="mt-6 rounded-2xl border border-slate-200 bg-white p-8 text-center text-slate-600">
            No school hours for {d.label} yet. Be the first to put your school on the board!
          </div>
        ) : (
          <ol className="stagger mt-6 space-y-2">
            {d.schools.map((s, i) => (
              <li key={s.key} className={`rounded-xl border bg-white ${s.isMine ? "border-brand-400 ring-2 ring-brand-100" : "border-slate-200"}`}>
                <button type="button" onClick={() => setOpen(open === s.key ? null : s.key)} aria-expanded={open === s.key} className="w-full p-4 text-left">
                  <div className="flex items-center gap-3">
                    <span className="w-8 text-center text-xl font-bold text-slate-400">{MEDALS[i] ?? i + 1}</span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-semibold text-slate-900">{s.name}{s.isMine && <span className="ml-2 rounded-full bg-brand-100 px-2 py-0.5 text-xs text-brand-800">Your school</span>}</p>
                      <div className="mt-1.5 h-2 rounded-full bg-slate-100">
                        <div className="h-2 rounded-full bg-brand-500 transition-all duration-700" style={{ width: `${(s.hours / max) * 100}%` }} />
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="font-bold text-brand-700">{s.hours} hrs</p>
                      <p className="text-xs text-slate-500">{s.volunteers} volunteer{s.volunteers === 1 ? "" : "s"}</p>
                    </div>
                  </div>
                </button>
                {open === s.key && (
                  <ul className="border-t border-slate-100 px-4 py-3 text-sm">
                    {s.top.map((t, j) => (
                      <li key={j} className="flex justify-between py-1"><span>{j + 1}. {t.name}</span><span className="text-slate-600">{t.hours} hrs</span></li>
                    ))}
                  </ul>
                )}
              </li>
            ))}
          </ol>
        )}
        <p className="mt-6 text-xs text-slate-500">Only verified hours from students who opted in. Names show as first name and last initial.</p>
      </main>
    </div>
  );
}
