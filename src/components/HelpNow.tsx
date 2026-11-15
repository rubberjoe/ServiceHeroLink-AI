"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Siren } from "lucide-react";
import { formatTimeRange } from "@/lib/shifts";

type Item = {
  shiftId: string; title: string; date: string; startTime: string; endTime: string; startsAt: string; spotsLeft: number;
  openRoles: { id: string; name: string }[];
  opportunity: { id: string; title: string; organization: string; city: string | null };
  matchScore: number | null; canTake: boolean; applied: boolean;
};

function when(iso: string) {
  const h = Math.round((new Date(iso).getTime() - Date.now()) / 3600000);
  if (h < 1) return "within the hour";
  if (h < 24) return `in ${h} hour${h === 1 ? "" : "s"}`;
  return new Date(iso).toLocaleDateString("en-US", { weekday: "long", timeZone: "UTC" });
}

/** "Help needed now": short-staffed shifts in the next 48 hours. */
export function HelpNow() {
  const [items, setItems] = useState<Item[]>([]);
  const [done, setDone] = useState<Record<string, string>>({});

  useEffect(() => {
    fetch("/api/shifts/urgent").then((r) => r.json()).then((d) => setItems(d.items || [])).catch(() => {});
  }, []);

  async function help(s: Item) {
    // Already accepted there: take the spot. Otherwise apply, mentioning the shift.
    const res = s.canTake
      ? await fetch("/api/shifts/open", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ shiftId: s.shiftId, roleId: s.openRoles[0]?.id, action: "take" }) })
      : await fetch("/api/applications", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ opportunityId: s.opportunity.id, message: `I saw you need help with "${s.title}" (${new Date(s.date).toLocaleDateString(undefined, { timeZone: "UTC" })}, ${formatTimeRange(s.startTime, s.endTime)}). I can come!` }),
        });
    const d = await res.json().catch(() => ({}));
    setDone((x) => ({
      ...x,
      [s.shiftId]: res.ok ? (s.canTake ? "You're on the shift! 🎉" : "Sent! The organization will accept you and add you to the shift.") : d.error || "Something went wrong.",
    }));
  }

  if (!items.length) return null;
  return (
    <section id="help-now" className="fade-up mt-6 rounded-2xl border border-red-200 bg-red-50/60 p-4">
      <h2 className="flex items-center gap-2 font-semibold text-red-800"><Siren className="h-5 w-5" aria-hidden="true" /> Help needed now</h2>
      <p className="text-sm text-red-900/70">These shifts start soon and still need people.</p>
      <ul className="mt-3 space-y-2">
        {items.map((s) => (
          <li key={s.shiftId} className="rounded-xl bg-white p-3 shadow-sm">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <Link href={`/opportunities/${s.opportunity.id}`} className="font-medium text-slate-900 hover:underline">{s.opportunity.title}</Link>
                <p className="text-xs text-slate-500">{s.opportunity.organization}{s.opportunity.city ? ` · ${s.opportunity.city}` : ""}</p>
                <p className="mt-1 text-sm text-slate-700">{s.title} · <strong>{when(s.startsAt)}</strong>, {formatTimeRange(s.startTime, s.endTime)}</p>
                <p className="text-xs font-medium text-red-700">{s.spotsLeft} spot{s.spotsLeft === 1 ? "" : "s"} left</p>
              </div>
              {s.matchScore != null && <span className="shrink-0 rounded-full bg-brand-100 px-2 py-0.5 text-xs font-bold text-brand-800">{Math.round(s.matchScore)}%</span>}
            </div>
            {done[s.shiftId] ? (
              <p role="status" className="mt-2 text-sm text-brand-700">{done[s.shiftId]}</p>
            ) : s.applied && !s.canTake ? (
              <p className="mt-2 text-xs text-slate-500">You&apos;ve applied here. Once accepted, you can grab this shift on My Shifts.</p>
            ) : (
              <button type="button" onClick={() => help(s)} className="btn-primary mt-2 w-full text-sm">{s.canTake ? "Take this spot" : "I can help"}</button>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}
