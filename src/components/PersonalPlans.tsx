"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Camera } from "lucide-react";

type Plan = {
  id: string;
  title: string;
  organizationName: string | null;
  address: string | null;
  city: string | null;
  date: string | null;
  startTime: string | null;
  endTime: string | null;
  status: "PLANNED" | "DONE" | "CANCELLED";
  hours: number | null;
  description: string | null;
};

const when = (p: Plan) =>
  [
    p.date ? new Date(p.date).toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric", timeZone: "UTC" }) : "No date yet",
    p.startTime && p.endTime ? `${p.startTime}–${p.endTime}` : p.startTime,
  ]
    .filter(Boolean)
    .join(" · ");

/** The student's own plans (opportunities they found themselves, e.g. on a flyer). Private to them. */
export function PersonalPlans() {
  const [plans, setPlans] = useState<Plan[] | null>(null);
  const [doneFor, setDoneFor] = useState<string | null>(null);
  const [hours, setHours] = useState("");
  const [error, setError] = useState("");

  function load() {
    fetch("/api/student/plans")
      .then((r) => r.json())
      .then((d) => setPlans(d.items || []))
      .catch(() => setPlans([]));
  }
  useEffect(load, []);

  async function update(id: string, body: object | null) {
    setError("");
    const res = await fetch(`/api/student/plans/${id}`, {
      method: body ? "PATCH" : "DELETE",
      headers: { "Content-Type": "application/json" },
      body: body ? JSON.stringify(body) : undefined,
    });
    const d = await res.json().catch(() => ({}));
    if (!res.ok) return setError(d.error || "Something went wrong.");
    setDoneFor(null);
    setHours("");
    load();
  }

  if (plans === null) return null;
  const upcoming = plans.filter((p) => p.status === "PLANNED");
  const finished = plans.filter((p) => p.status !== "PLANNED");

  return (
    <section className="mt-10">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-lg font-semibold text-slate-900">My own plans</h2>
        <Link href="/scan-flyer" className="btn-secondary text-sm">
          <Camera className="mr-2 h-4 w-4" />
          Scan a flyer
        </Link>
      </div>
      <p className="mb-3 text-sm text-slate-500">
        Opportunities you found yourself. Only you can see these, and their hours aren&apos;t verified by an organization.
      </p>
      {error && <p className="mb-3 rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-800">{error}</p>}

      {upcoming.length === 0 ? (
        <p className="text-slate-500">No plans yet. Found a flyer? Scan it and we&apos;ll check if it&apos;s on ServiceHeroLink first.</p>
      ) : (
        <div className="space-y-3">
          {upcoming.map((p) => (
            <div key={p.id} className="card p-5">
              {p.organizationName && <p className="text-sm text-brand-700">{p.organizationName}</p>}
              <h3 className="font-semibold text-slate-900">{p.title}</h3>
              <p className="text-sm text-slate-600">{when(p)}</p>
              {(p.address || p.city) && <p className="text-sm text-slate-600">{[p.address, p.city].filter(Boolean).join(", ")}</p>}
              {p.description && <p className="mt-2 text-sm text-slate-700">{p.description}</p>}
              {doneFor === p.id ? (
                <form
                  className="mt-3 flex flex-wrap items-end gap-2"
                  onSubmit={(e) => {
                    e.preventDefault();
                    update(p.id, { status: "DONE", hours });
                  }}
                >
                  <div>
                    <label className="label" htmlFor={`h-${p.id}`}>How many hours?</label>
                    <input id={`h-${p.id}`} type="number" min="0.25" max="24" step="0.25" className="input w-28" value={hours} onChange={(e) => setHours(e.target.value)} />
                  </div>
                  <button type="submit" className="btn-primary text-sm">Save</button>
                  <button type="button" className="btn-secondary text-sm" onClick={() => setDoneFor(null)}>Cancel</button>
                </form>
              ) : (
                <div className="mt-3 flex flex-wrap gap-2">
                  <button type="button" className="btn-primary text-sm" onClick={() => setDoneFor(p.id)}>I did it</button>
                  <button type="button" className="rounded-lg border border-slate-200 px-3 py-1.5 text-sm text-slate-700" onClick={() => update(p.id, { status: "CANCELLED" })}>
                    Not going
                  </button>
                  <button type="button" className="rounded-lg border border-slate-200 px-3 py-1.5 text-sm text-red-600" onClick={() => update(p.id, null)}>
                    Delete
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {finished.length > 0 && (
        <div className="mt-4 space-y-2">
          {finished.map((p) => (
            <div key={p.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-100 bg-white p-4 text-sm">
              <span className="flex flex-wrap gap-x-2">
                <span data-no-translate>{p.title}</span>
                <span>{when(p)}</span>
                <span className="text-slate-500">
                  {p.status === "DONE" ? (p.hours ? `${p.hours} hours (not verified)` : "Done") : "Not going"}
                </span>
              </span>
              <span className="flex gap-3">
                {p.status === "CANCELLED" && (
                  <button type="button" className="text-brand-700 underline" onClick={() => update(p.id, { status: "PLANNED" })}>
                    Going after all
                  </button>
                )}
                <button type="button" className="text-red-600 underline" onClick={() => update(p.id, null)}>
                  Delete
                </button>
              </span>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
