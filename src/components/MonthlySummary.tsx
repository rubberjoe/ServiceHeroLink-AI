"use client";

import { CalendarCheck, X } from "lucide-react";
import { useState } from "react";
import { useSession } from "next-auth/react";

type Item = { id: string; date: string; organization: string; opportunity: string; hours: number };

const sameMonth = (d: Date, ref: Date) => d.getFullYear() === ref.getFullYear() && d.getMonth() === ref.getMonth();

/** Small bottom-right button for students: a quick summary of what they did this month. */
export function MonthlySummary() {
  const { data } = useSession();
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<Item[] | null>(null);

  if (!data?.user?.studentProfileId) return null;

  const now = new Date();
  const prev = new Date(now.getFullYear(), now.getMonth() - 1, 1);
  const mine = (items || []).filter((i) => sameMonth(new Date(i.date), now));
  const last = (items || []).filter((i) => sameMonth(new Date(i.date), prev));
  const sum = (xs: Item[]) => Math.round(xs.reduce((n, i) => n + i.hours, 0) * 100) / 100;
  const hours = sum(mine);
  const orgs = Array.from(new Set(mine.map((i) => i.organization)));

  function toggle() {
    setOpen((o) => !o);
    if (!items) {
      fetch("/api/student/hours")
        .then((r) => r.json())
        .then((d) => setItems(d.items || []))
        .catch(() => setItems([]));
    }
  }

  return (
    <div className="fixed bottom-20 right-4 z-50 md:bottom-4 print:hidden">
      {open && (
        <div role="dialog" aria-label="This month" className="pop-in mb-2 w-72 max-w-[calc(100vw-2rem)] rounded-xl border border-slate-200 bg-white p-4 text-sm shadow-lg">
          <p className="font-semibold text-slate-900">
            {now.toLocaleString(undefined, { month: "long", year: "numeric" })}
          </p>
          {items === null ? (
            <p className="mt-2 text-slate-500">Loading…</p>
          ) : mine.length === 0 ? (
            <p className="mt-2 text-slate-600">No completed shifts yet this month. Find one on the Map or Find Opportunities.</p>
          ) : (
            <>
              <p className="mt-2 text-3xl font-bold text-brand-700">{hours} <span className="text-base font-medium text-slate-500">hours</span></p>
              <p className="text-slate-600">
                {mine.length} shift{mine.length === 1 ? "" : "s"} with {orgs.length} organization{orgs.length === 1 ? "" : "s"}
              </p>
              <ul className="mt-2 list-disc pl-5 text-slate-600">
                {orgs.slice(0, 4).map((o) => <li key={o}>{o}</li>)}
              </ul>
              {last.length > 0 && (
                <p className="mt-2 text-xs text-slate-500">Last month: {sum(last)} hours</p>
              )}
            </>
          )}
          <a href="/service" className="mt-3 inline-block font-medium text-brand-700 underline">See all my hours</a>
        </div>
      )}
      <button
        onClick={toggle}
        aria-expanded={open}
        aria-label={open ? "Close this month's summary" : "My month"}
        className="ml-auto flex h-11 w-11 items-center justify-center gap-1.5 rounded-full bg-brand-600 text-sm font-semibold text-white shadow-lg transition hover:scale-105 hover:bg-brand-500 active:scale-95 md:h-auto md:w-auto md:px-4 md:py-2"
      >
        {open ? <X className="h-5 w-5 md:hidden" aria-hidden="true" /> : <CalendarCheck className="h-5 w-5 md:hidden" aria-hidden="true" />}
        <span className="hidden md:inline">{open ? "Close" : "My month"}</span>
      </button>
    </div>
  );
}
