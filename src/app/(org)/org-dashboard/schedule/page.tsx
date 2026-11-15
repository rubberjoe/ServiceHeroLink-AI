"use client";

import { useEffect, useState } from "react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Navbar } from "@/components/Navbar";
import { formatShiftDate, formatTimeRange } from "@/lib/shifts";

export default function OrgSchedulePage() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const [shifts, setShifts] = useState<any[]>([]);
  const [opps, setOpps] = useState<any[]>([]);
  const [filterOpp, setFilterOpp] = useState("");
  const [msg, setMsg] = useState("");
  const [form, setForm] = useState({
    opportunityId: "",
    title: "",
    date: "",
    startTime: "09:00",
    endTime: "11:00",
    capacity: "",
    description: "",
  });
  const [roles, setRoles] = useState([
    { name: "Volunteer", description: "", capacity: 4 },
  ]);
  const [assign, setAssign] = useState<{
    shiftId: string;
    roleId: string;
    opportunityId: string;
    waitlist?: boolean;
  } | null>(null);
  const [eligible, setEligible] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (status === "unauthenticated") router.push("/login");
    if (status === "authenticated" && session?.user?.role !== "ORGANIZATION") {
      router.push("/dashboard");
    }
  }, [status, session, router]);

  function load() {
    setLoading(true);
    const params = new URLSearchParams();
    if (filterOpp) params.set("opportunityId", filterOpp);
    fetch(`/api/shifts/org-schedule?${params}`)
      .then((r) => r.json())
      .then((d) => {
        setShifts(d.items || []);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }

  useEffect(() => {
    if (session?.user?.role !== "ORGANIZATION") return;
    load();
    fetch("/api/opportunities")
      .then(() => {
        // load org opps from a dedicated approach - use session org
      });
    // Fetch opportunities via org dashboard data pattern - list from schedule unique
  }, [session, filterOpp]);

  useEffect(() => {
    if (session?.user?.role !== "ORGANIZATION") return;
    // Get opportunities from org via applications page pattern
    fetch("/api/shifts/org-schedule")
      .then((r) => r.json())
      .then((d) => {
        const map = new Map();
        for (const s of d.items || []) {
          map.set(s.opportunity.id, s.opportunity);
        }
        setOpps(Array.from(map.values()));
        setShifts(d.items || []);
        setLoading(false);
      });
  }, [session]);

  async function createShift(e: React.FormEvent) {
    e.preventDefault();
    setMsg("");
    const res = await fetch("/api/shifts", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...form,
        capacity: form.capacity ? parseInt(form.capacity, 10) : null,
        roles: roles.filter((r) => r.name.trim()),
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      setMsg(data.error || "Failed to create shift");
      return;
    }
    setMsg("Shift created");
    setForm({
      opportunityId: form.opportunityId,
      title: "",
      date: "",
      startTime: "09:00",
      endTime: "11:00",
      capacity: "",
      description: "",
    });
    load();
  }

  async function openAssign(shiftId: string, roleId: string, opportunityId: string, waitlist = false) {
    setAssign({ shiftId, roleId, opportunityId, waitlist });
    const res = await fetch(
      `/api/shifts/eligible?opportunityId=${opportunityId}`
    );
    const data = await res.json();
    setEligible(data.items || []);
  }

  async function doAssign(studentId: string) {
    if (!assign) return;
    setMsg("");
    const res = await fetch("/api/shifts/assignments", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        shiftId: assign.shiftId,
        roleId: assign.roleId,
        studentId,
        waitlist: !!assign.waitlist,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      setMsg(data.error || "Assignment failed");
      return;
    }
    setMsg(data.waitlisted ? "Added to the waitlist. They'll get the next open spot automatically." : "Volunteer assigned");
    setAssign(null);
    load();
  }

  async function removeAssignment(id: string) {
    if (!confirm("Remove this assignment?")) return;
    await fetch(`/api/shifts/assignments?id=${id}`, { method: "DELETE" });
    load();
  }

  async function cancelShift(id: string) {
    if (!confirm("Cancel this shift and its assignments?")) return;
    await fetch(`/api/shifts/${id}`, { method: "DELETE" });
    load();
  }

  // Need opportunity list for form — fetch from a lightweight endpoint or embed
  useEffect(() => {
    if (session?.user?.role !== "ORGANIZATION") return;
    fetch("/api/opportunities/mine")
      .then(async (r) => {
        if (r.ok) return r.json();
        return null;
      })
      .then((d) => {
        if (d?.items) setOpps(d.items);
      })
      .catch(() => {});
  }, [session]);

  if (status === "loading") {
    return (
      <div className="min-h-screen">
        <Navbar />
        <p className="p-8 text-slate-500">Loading...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen">
      <Navbar />
      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <div>
            <Link href="/org-dashboard" className="text-sm text-slate-500">
              ← Dashboard
            </Link>
            <h1 className="text-2xl font-bold text-slate-900">Schedule</h1>
            <p className="text-slate-600">
              Create shifts, roles, and assign accepted volunteers
            </p>
          </div>
        </div>

        {msg && (
          <p className="mb-4 rounded-lg bg-brand-50 px-4 py-2 text-sm text-brand-800">
            {msg}
          </p>
        )}

        {/* Create shift */}
        <form
          onSubmit={createShift}
          className="card mb-10 space-y-4 p-6"
        >
          <h2 className="font-semibold text-slate-900">Create shift</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block text-sm">
              <span className="font-medium text-slate-700">Opportunity</span>
              <select
                className="input mt-1"
                required
                value={form.opportunityId}
                onChange={(e) =>
                  setForm({ ...form, opportunityId: e.target.value })
                }
              >
                <option value="">Select...</option>
                {opps.map((o) => (
                  <option key={o.id} value={o.id}>
                    {o.title}
                  </option>
                ))}
              </select>
            </label>
            <label className="block text-sm">
              <span className="font-medium text-slate-700">Shift name</span>
              <input
                className="input mt-1"
                required
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                placeholder="Morning shift"
              />
            </label>
            <label className="block text-sm">
              <span className="font-medium text-slate-700">Date</span>
              <input
                type="date"
                className="input mt-1"
                required
                value={form.date}
                onChange={(e) => setForm({ ...form, date: e.target.value })}
              />
            </label>
            <div className="grid grid-cols-2 gap-2">
              <label className="block text-sm">
                <span className="font-medium text-slate-700">Start</span>
                <input
                  type="time"
                  className="input mt-1"
                  required
                  value={form.startTime}
                  onChange={(e) =>
                    setForm({ ...form, startTime: e.target.value })
                  }
                />
              </label>
              <label className="block text-sm">
                <span className="font-medium text-slate-700">End</span>
                <input
                  type="time"
                  className="input mt-1"
                  required
                  value={form.endTime}
                  onChange={(e) =>
                    setForm({ ...form, endTime: e.target.value })
                  }
                />
              </label>
            </div>
            <label className="block text-sm">
              <span className="font-medium text-slate-700">
                Overall capacity (optional)
              </span>
              <input
                type="number"
                min={1}
                className="input mt-1"
                value={form.capacity}
                onChange={(e) =>
                  setForm({ ...form, capacity: e.target.value })
                }
              />
            </label>
            <label className="block text-sm sm:col-span-2">
              <span className="font-medium text-slate-700">Description</span>
              <textarea
                className="input mt-1"
                rows={2}
                value={form.description}
                onChange={(e) =>
                  setForm({ ...form, description: e.target.value })
                }
              />
            </label>
          </div>

          <div>
            <p className="mb-2 text-sm font-medium text-slate-700">Roles</p>
            {roles.map((r, i) => (
              <div
                key={i}
                className="mb-2 grid gap-2 sm:grid-cols-3"
              >
                <input
                  className="input"
                  placeholder="Role name"
                  value={r.name}
                  onChange={(e) => {
                    const next = [...roles];
                    next[i] = { ...next[i], name: e.target.value };
                    setRoles(next);
                  }}
                />
                <input
                  className="input"
                  placeholder="Description"
                  value={r.description}
                  onChange={(e) => {
                    const next = [...roles];
                    next[i] = { ...next[i], description: e.target.value };
                    setRoles(next);
                  }}
                />
                <input
                  type="number"
                  min={1}
                  className="input"
                  placeholder="Capacity"
                  value={r.capacity}
                  onChange={(e) => {
                    const next = [...roles];
                    next[i] = {
                      ...next[i],
                      capacity: parseInt(e.target.value, 10) || 1,
                    };
                    setRoles(next);
                  }}
                />
              </div>
            ))}
            <button
              type="button"
              className="text-sm font-medium text-brand-700"
              onClick={() =>
                setRoles([...roles, { name: "", description: "", capacity: 2 }])
              }
            >
              + Add role
            </button>
          </div>

          <button type="submit" className="btn-primary">
            Save shift
          </button>
        </form>

        {/* Schedule list */}
        <div className="mb-4 flex items-center gap-3">
          <h2 className="text-lg font-semibold text-slate-900">Upcoming shifts</h2>
          <select
            className="input w-auto text-sm"
            value={filterOpp}
            onChange={(e) => {
              setFilterOpp(e.target.value);
            }}
          >
            <option value="">All opportunities</option>
            {opps.map((o) => (
              <option key={o.id} value={o.id}>
                {o.title}
              </option>
            ))}
          </select>
          <button type="button" onClick={load} className="text-sm text-brand-700">
            Refresh
          </button>
        </div>

        {loading ? (
          <p className="text-slate-500">Loading schedule...</p>
        ) : shifts.length === 0 ? (
          <p className="text-slate-500">No shifts yet. Create one above.</p>
        ) : (
          <div className="space-y-4">
            {shifts
              .filter((s) => !filterOpp || s.opportunityId === filterOpp || s.opportunity?.id === filterOpp)
              .map((s) => (
              <div key={s.id} className="card p-5">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <p className="text-sm text-brand-700">
                      {s.opportunity?.title}
                    </p>
                    <h3 className="text-lg font-semibold text-slate-900">
                      {s.title}
                    </h3>
                    <p className="text-sm text-slate-600">
                      {formatShiftDate(s.date)} ·{" "}
                      {formatTimeRange(s.startTime, s.endTime)}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => cancelShift(s.id)}
                    className="text-xs text-red-600"
                  >
                    Cancel shift
                  </button>
                </div>
                <ul className="mt-4 space-y-3">
                  {s.roles?.map((role: any) => {
                    const assigned = (role.assignments || []).filter(
                      (a: any) => a.status !== "CANCELLED"
                    );
                    const full = assigned.length >= role.capacity;
                    return (
                      <li
                        key={role.id}
                        className="rounded-lg border border-slate-100 bg-slate-50 p-3"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="font-medium text-slate-800">
                            {role.name}{" "}
                            <span className="text-slate-500">
                              — {assigned.length}/{role.capacity}
                              {full ? " FULL" : ""}
                            </span>
                          </span>
                          {!full ? (
                            <button
                              type="button"
                              className="text-sm font-medium text-brand-700"
                              onClick={() =>
                                openAssign(
                                  s.id,
                                  role.id,
                                  s.opportunityId || s.opportunity?.id
                                )
                              }
                            >
                              Assign volunteer
                            </button>
                          ) : (
                            <button
                              type="button"
                              className="text-sm font-medium text-amber-700"
                              onClick={() =>
                                openAssign(
                                  s.id,
                                  role.id,
                                  s.opportunityId || s.opportunity?.id,
                                  true
                                )
                              }
                            >
                              Add to waitlist
                            </button>
                          )}
                        </div>
                        <ul className="mt-2 space-y-1 text-sm text-slate-700">
                          {assigned.map((a: any) => (
                            <li
                              key={a.id}
                              className="flex items-center justify-between"
                            >
                              <span>
                                {a.student?.user?.name || "Volunteer"}{" "}
                                <span className="text-xs text-slate-400">
                                  ({a.status})
                                </span>
                              </span>
                              <button
                                type="button"
                                className="text-xs text-red-600"
                                onClick={() => removeAssignment(a.id)}
                              >
                                Remove
                              </button>
                            </li>
                          ))}
                          {assigned.length === 0 && (
                            <li className="text-slate-400">Open</li>
                          )}
                          {role.waitlist?.length > 0 && (
                            <li className="text-xs text-amber-700">
                              Waitlist: {role.waitlist.map((w: any) => w.student?.user?.name || "Volunteer").join(", ")}
                            </li>
                          )}
                        </ul>
                      </li>
                    );
                  })}
                </ul>
              </div>
            ))}
          </div>
        )}

        {/* Assign modal */}
        {assign && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
            <div className="max-h-[80vh] w-full max-w-md overflow-y-auto rounded-xl bg-white p-6 shadow-xl">
              <h3 className="font-semibold text-slate-900">
                {assign.waitlist ? "Add to waitlist" : "Assign volunteer"}
              </h3>
              {assign.waitlist && (
                <p className="mt-1 text-sm text-amber-700">
                  This role is full. The first person in line gets the next spot automatically and is notified.
                </p>
              )}
              <p className="mt-1 text-sm text-slate-500">
                Only volunteers with an accepted application are listed.
              </p>
              <ul className="mt-4 space-y-2">
                {eligible.length === 0 && (
                  <li className="text-sm text-slate-500">
                    No accepted applicants yet. Accept applications first.
                  </li>
                )}
                {eligible.map((v) => (
                  <li
                    key={v.studentId}
                    className="flex items-center justify-between rounded-lg border border-slate-100 px-3 py-2"
                  >
                    <span className="text-sm">
                      {v.name}
                      <span className="block text-xs text-slate-400">
                        {v.email}
                      </span>
                    </span>
                    <button
                      type="button"
                      className="btn-primary text-xs"
                      onClick={() => doAssign(v.studentId)}
                    >
                      {assign.waitlist ? "Add" : "Assign"}
                    </button>
                  </li>
                ))}
              </ul>
              <button
                type="button"
                className="mt-4 text-sm text-slate-600"
                onClick={() => setAssign(null)}
              >
                Close
              </button>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
