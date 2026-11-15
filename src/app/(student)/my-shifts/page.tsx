"use client";

import { useEffect, useState } from "react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Navbar } from "@/components/Navbar";
import { formatShiftDate, formatTimeRange } from "@/lib/shifts";
import { PersonalPlans } from "@/components/PersonalPlans";
import { RATING_TAGS } from "@/lib/rating-tags";

type OpenShift = {
  id: string; title: string; date: string; startTime: string; endTime: string;
  opportunity: { id: string; title: string; organization: { name: string } };
  roles: { id: string; name: string; spotsLeft: number; waitlistPosition: number | null; waitlistLength: number }[];
};

/** Thumbs up/down + quick tags after a completed shift. */
function RateShift({ a, onDone }: { a: any; onDone: () => void }) {
  const [positive, setPositive] = useState<boolean | null>(a.rating ? a.rating.positive : null);
  const [tags, setTags] = useState<string[]>(() => { try { return JSON.parse(a.rating?.tags || "[]"); } catch { return []; } });
  const [saved, setSaved] = useState(!!a.rating);

  async function save(p: boolean, t: string[]) {
    setPositive(p);
    setTags(t);
    const r = await fetch("/api/shifts/rating", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ assignmentId: a.id, positive: p, tags: t }) });
    if (r.ok) { setSaved(true); onDone(); }
  }

  return (
    <div className="mt-2">
      <div className="flex items-center gap-2 text-sm">
        <span className="text-slate-500">{saved ? "Your rating:" : "How was it?"}</span>
        <button type="button" aria-pressed={positive === true} aria-label="Thumbs up" onClick={() => save(true, tags)}
          className={`rounded-full px-2.5 py-1 transition ${positive === true ? "bg-brand-100 ring-1 ring-brand-400" : "bg-slate-100 hover:bg-slate-200"}`}>👍</button>
        <button type="button" aria-pressed={positive === false} aria-label="Thumbs down" onClick={() => save(false, tags)}
          className={`rounded-full px-2.5 py-1 transition ${positive === false ? "bg-red-100 ring-1 ring-red-300" : "bg-slate-100 hover:bg-slate-200"}`}>👎</button>
      </div>
      {positive !== null && (
        <div className="mt-2 flex flex-wrap gap-1.5">
          {Object.entries(RATING_TAGS).map(([k, label]) => (
            <button key={k} type="button" aria-pressed={tags.includes(k)} onClick={() => save(positive, tags.includes(k) ? tags.filter((x) => x !== k) : [...tags, k])}
              className={`rounded-full border px-2.5 py-0.5 text-xs transition ${tags.includes(k) ? "border-brand-500 bg-brand-50 text-brand-800" : "border-slate-200 text-slate-600 hover:bg-slate-50"}`}>
              {label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

export default function MyShiftsPage() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const [items, setItems] = useState<any[]>([]);
  const [open, setOpen] = useState<OpenShift[]>([]);
  const [msg, setMsg] = useState("");

  useEffect(() => {
    if (status === "unauthenticated") router.push("/login");
    if (status === "authenticated" && session?.user?.role !== "STUDENT") {
      router.push("/org-dashboard");
    }
  }, [status, session, router]);

  function load() {
    fetch("/api/shifts/my")
      .then((r) => r.json())
      .then((d) => setItems(d.items || []));
    fetch("/api/shifts/open")
      .then((r) => r.json())
      .then((d) => setOpen(d.items || []))
      .catch(() => {});
  }

  useEffect(() => {
    if (session?.user?.role === "STUDENT") load();
  }, [session]);

  async function setStatus(assignmentId: string, next: string) {
    setMsg("");
    const res = await fetch("/api/shifts/assignments", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ assignmentId, status: next }),
    });
    const data = await res.json();
    if (!res.ok) {
      setMsg(data.error || "Failed");
      return;
    }
    setMsg(next === "CANCELLED" ? "Shift cancelled. If someone is on the waitlist, they'll get your spot." : "Status updated");
    load();
  }

  async function act(shiftId: string, roleId: string, action: "take" | "waitlist" | "leave") {
    setMsg("");
    const res = await fetch("/api/shifts/open", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ shiftId, roleId, action }) });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) setMsg(data.error || "Failed");
    else setMsg(data.state === "ASSIGNED" ? "You're signed up! 🎉" : action === "waitlist" ? "You're on the waitlist. We'll notify you if a spot opens." : "Left the waitlist.");
    load();
  }

  const upcoming = items.filter((a) => a.status !== "COMPLETED");
  const past = items.filter((a) => a.status === "COMPLETED");

  return (
    <div className="min-h-screen">
      <Navbar />
      <main className="mx-auto max-w-3xl px-4 py-8 sm:px-6">
        <h1 className="text-2xl font-bold text-slate-900">My Shifts</h1>
        <p className="mt-1 text-slate-600">
          Your volunteer schedule. You&apos;ll get a reminder the day before and 2 hours before each shift.
        </p>
        {msg && (
          <p role="status" className="mt-3 rounded-lg bg-brand-50 px-3 py-2 text-sm text-brand-800">
            {msg}
          </p>
        )}

        <h2 className="mt-8 mb-3 text-lg font-semibold text-slate-900">
          Upcoming
        </h2>
        {upcoming.length === 0 ? (
          <p className="text-slate-500">No upcoming shifts assigned yet.</p>
        ) : (
          <div className="space-y-3">
            {upcoming.map((a) => (
              <div key={a.id} className="card p-5">
                <p className="text-sm text-brand-700">
                  {a.shift?.opportunity?.organization?.name}
                </p>
                <h3 className="font-semibold text-slate-900">
                  {a.shift?.title}
                </h3>
                <p className="text-sm text-slate-600">
                  {formatShiftDate(a.shift?.date)} ·{" "}
                  {formatTimeRange(a.shift?.startTime, a.shift?.endTime)}
                </p>
                <p className="mt-2 text-sm text-slate-700">
                  Opportunity:{" "}
                  <Link
                    href={`/opportunities/${a.shift?.opportunity?.id}`}
                    className="text-brand-700 hover:underline"
                  >
                    {a.shift?.opportunity?.title}
                  </Link>
                </p>
                <p className="text-sm text-slate-700">
                  Role: <strong>{a.role?.name}</strong>
                </p>
                <p className="text-sm text-slate-500">Status: {a.status}</p>
                <div className="mt-3 flex flex-wrap gap-2">
                  {a.status === "ASSIGNED" && (
                    <button
                      type="button"
                      className="btn-primary text-sm"
                      onClick={() => setStatus(a.id, "CONFIRMED")}
                    >
                      Confirm
                    </button>
                  )}
                  {a.status !== "CANCELLED" && (
                    <button
                      type="button"
                      className="rounded-lg border border-slate-200 px-3 py-1.5 text-sm text-red-600"
                      onClick={() => setStatus(a.id, "CANCELLED")}
                    >
                      Withdraw
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}

        {open.length > 0 && (
          <>
            <h2 className="mt-10 mb-1 text-lg font-semibold text-slate-900">More shifts you can pick</h2>
            <p className="mb-3 text-sm text-slate-500">You&apos;re accepted at these organizations, so you can grab a spot yourself. Full? Join the waitlist and you&apos;ll get the next open spot automatically.</p>
            <div className="space-y-3">
              {open.map((s) => (
                <div key={s.id} className="rounded-xl border border-slate-200 bg-white p-4">
                  <p className="text-sm text-brand-700">{s.opportunity.organization.name} · {s.opportunity.title}</p>
                  <p className="font-medium text-slate-900">{s.title}</p>
                  <p className="text-sm text-slate-600">{formatShiftDate(s.date)} · {formatTimeRange(s.startTime, s.endTime)}</p>
                  <ul className="mt-2 space-y-1.5">
                    {s.roles.map((r) => (
                      <li key={r.id} className="flex flex-wrap items-center justify-between gap-2 text-sm">
                        <span>{r.name} <span className="text-slate-400">· {r.spotsLeft > 0 ? `${r.spotsLeft} open` : `full${r.waitlistLength ? `, ${r.waitlistLength} waiting` : ""}`}</span></span>
                        {r.waitlistPosition ? (
                          <span className="flex items-center gap-2">
                            <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs text-amber-800">#{r.waitlistPosition} on waitlist</span>
                            <button type="button" className="text-xs text-slate-500 underline" onClick={() => act(s.id, r.id, "leave")}>Leave</button>
                          </span>
                        ) : r.spotsLeft > 0 ? (
                          <button type="button" className="btn-primary text-xs" onClick={() => act(s.id, r.id, "take")}>Take this spot</button>
                        ) : (
                          <button type="button" className="btn-secondary text-xs" onClick={() => act(s.id, r.id, "waitlist")}>Join waitlist</button>
                        )}
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </>
        )}

        {past.length > 0 && (
          <>
            <h2 className="mt-10 mb-3 text-lg font-semibold text-slate-900">
              Completed
            </h2>
            <div className="space-y-2">
              {past.map((a) => (
                <div key={a.id} className="rounded-lg border border-slate-100 bg-white p-4 text-sm">
                  <p>
                    {a.shift?.title} · {a.role?.name} ·{" "}
                    {formatShiftDate(a.shift?.date)}
                  </p>
                  {a.thankYou && (
                    <p className="mt-2 rounded-lg bg-amber-50 px-3 py-2 text-amber-900">💌 &ldquo;{a.thankYou.message}&rdquo;</p>
                  )}
                  <RateShift a={a} onDone={() => {}} />
                </div>
              ))}
            </div>
          </>
        )}

        {session?.user?.role === "STUDENT" && <PersonalPlans />}
      </main>
    </div>
  );
}
