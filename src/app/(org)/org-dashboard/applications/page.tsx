"use client";

import { useEffect, useState } from "react";
import { useSession } from "next-auth/react";
import { useRouter, useSearchParams } from "next/navigation";
import { Navbar } from "@/components/Navbar";
import { formatTimestamp } from "@/lib/utils";
import { ApplicantCheck } from "@/components/ApplicantCheck";
import { ApplicantBulkReview } from "@/components/ApplicantBulkReview";
import { AiBadge } from "@/components/AiBadge";
import { Suspense } from "react";

interface App {
  id: string;
  status: string;
  matchScore?: number;
  matchReasons?: string;
  answers?: string;
  message?: string;
  createdAt: string;
  student: {
    age?: number;
    skills?: string;
    interests?: string;
    user: { name: string; email: string };
  };
  opportunity: { id: string; title: string };
}

function ApplicationsList() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const searchParams = useSearchParams();
  const oppFilter = searchParams.get("opportunity");
  const [apps, setApps] = useState<App[]>([]);
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState<string | null>(null);
  const [completing, setCompleting] = useState<string | null>(null);
  const [hours, setHours] = useState("2");
  const [error, setError] = useState<{ id: string; text: string } | null>(null);
  const [tick, setTick] = useState(0);

  useEffect(() => {
    if (status === "unauthenticated") router.push("/login");
  }, [status, router]);

  useEffect(() => {
    if (status !== "authenticated") return;
    fetch("/api/applications")
      .then((r) => r.json())
      .then((data) => {
        let list = Array.isArray(data) ? data : [];
        if (oppFilter) {
          list = list.filter((a: App) => a.opportunity.id === oppFilter);
        }
        setApps(list);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, [status, oppFilter, tick]);

  async function updateStatus(id: string, newStatus: string, completedHours?: string) {
    setUpdating(id);
    setError(null);
    const body: Record<string, unknown> = { applicationId: id, status: newStatus };
    if (newStatus === "COMPLETED" && completedHours) body.hours = parseFloat(completedHours);
    const res = await fetch("/api/applications", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    if (res.ok) {
      setApps((prev) =>
        prev.map((a) => (a.id === id ? { ...a, status: newStatus } : a))
      );
      setCompleting(null);
    } else {
      const d = await res.json().catch(() => ({}));
      setError({ id, text: d.error || "Couldn't update. Try again." });
    }
    setUpdating(null);
  }

  // Same rules as the server: only accepted volunteers can be marked completed, and completed is final
  const NEXT_STATUS: Record<string, string[]> = {
    SUBMITTED: ["REVIEWING", "ACCEPTED", "REJECTED"],
    REVIEWING: ["ACCEPTED", "REJECTED"],
    ACCEPTED: ["COMPLETED", "REJECTED"],
    REJECTED: ["REVIEWING", "ACCEPTED"],
    COMPLETED: [],
  };
  const LABEL: Record<string, string> = { REVIEWING: "Mark reviewing", ACCEPTED: "Accept", REJECTED: "Decline", COMPLETED: "Mark completed" };

  const statusColor: Record<string, string> = {
    SUBMITTED: "bg-amber-100 text-amber-800",
    REVIEWING: "bg-blue-100 text-blue-800",
    ACCEPTED: "bg-brand-100 text-brand-800",
    REJECTED: "bg-red-100 text-red-800",
    COMPLETED: "bg-slate-100 text-slate-700",
  };

  return (
    <div className="min-h-screen">
      <Navbar />
      <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8">
        <AiBadge label="AI applicant check" className="mb-2" />
        <h1 className="text-2xl font-bold text-slate-900">Applicants</h1>
        <p className="mt-1 text-slate-600">
          New applicants sorted by AI match, then every application with the AI requirement check.
        </p>

        {!oppFilter && <ApplicantBulkReview onChange={() => setTick((t) => t + 1)} />}

        <h2 className="mt-8 text-lg font-semibold text-slate-900">All applications</h2>

        {loading ? (
          <div className="py-16 text-center text-slate-500">Loading...</div>
        ) : apps.length === 0 ? (
          <div className="card mt-8 py-12 text-center text-slate-500">
            No applications yet.
          </div>
        ) : (
          <div className="mt-4 space-y-4">
            {apps.map((app) => {
              const interests = app.student.interests
                ? JSON.parse(app.student.interests)
                : [];
              const skills = app.student.skills
                ? JSON.parse(app.student.skills)
                : [];
              const answers = app.answers ? JSON.parse(app.answers) : [];
              const reasons = app.matchReasons
                ? JSON.parse(app.matchReasons)
                : [];

              return (
                <div key={app.id} className="card p-5">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <p className="font-semibold text-slate-900">
                        {app.student.user.name}
                      </p>
                      <p className="text-sm text-slate-500">
                        {app.student.user.email}
                        {app.student.age && ` · Age ${app.student.age}`}
                      </p>
                      <p className="mt-1 text-sm text-slate-600">
                        Applied to:{" "}
                        <span className="font-medium">
                          {app.opportunity.title}
                        </span>{" "}
                        · {formatTimestamp(app.createdAt)}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      {app.matchScore != null && (
                        <span className="badge match-high">
                          {app.matchScore}% Match
                        </span>
                      )}
                      <span
                        className={`badge ${statusColor[app.status] || ""}`}
                      >
                        {app.status}
                      </span>
                    </div>
                  </div>

                  {(interests.length > 0 || skills.length > 0) && (
                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {interests.slice(0, 4).map((i: string) => (
                        <span key={i} className="badge bg-slate-100 text-slate-600">
                          {i}
                        </span>
                      ))}
                      {skills.slice(0, 4).map((s: string) => (
                        <span
                          key={s}
                          className="badge bg-brand-50 text-brand-700"
                        >
                          {s}
                        </span>
                      ))}
                    </div>
                  )}

                  {reasons.length > 0 && (
                    <ul className="mt-2 text-xs text-slate-500">
                      {reasons.slice(0, 3).map((r: string, i: number) => (
                        <li key={i}>✓ {r}</li>
                      ))}
                    </ul>
                  )}

                  {answers.length > 0 && (
                    <div className="mt-3 space-y-1 text-sm">
                      {answers.map((a: any, i: number) => (
                        <div key={i}>
                          <span className="font-medium text-slate-700">
                            {a.question}:
                          </span>{" "}
                          <span className="text-slate-600">{a.answer}</span>
                        </div>
                      ))}
                    </div>
                  )}

                  {app.message && (
                    <p className="mt-2 text-sm text-slate-600">
                      <span className="font-medium">Message:</span> {app.message}
                    </p>
                  )}

                  <ApplicantCheck applicationId={app.id} />

                  {completing === app.id ? (
                    <form
                      className="mt-4 flex flex-wrap items-end gap-2 rounded-lg bg-slate-50 p-3"
                      onSubmit={(e) => {
                        e.preventDefault();
                        updateStatus(app.id, "COMPLETED", hours);
                      }}
                    >
                      <div>
                        <label className="label" htmlFor={`hours-${app.id}`}>How many hours did they volunteer?</label>
                        <input
                          id={`hours-${app.id}`}
                          type="number"
                          min="0.25"
                          max="24"
                          step="0.25"
                          required
                          autoFocus
                          className="input w-28"
                          value={hours}
                          onChange={(e) => setHours(e.target.value)}
                        />
                      </div>
                      <button type="submit" className="btn-primary text-sm" disabled={updating === app.id}>
                        {updating === app.id ? "Saving..." : "Save as completed"}
                      </button>
                      <button type="button" className="btn-secondary text-sm" onClick={() => setCompleting(null)}>
                        Cancel
                      </button>
                      <p className="w-full text-xs text-slate-500">These hours are added to the student&apos;s verified hours.</p>
                    </form>
                  ) : (
                    <div className="mt-4 flex flex-wrap gap-2">
                      {(NEXT_STATUS[app.status] ?? []).map(
                        (s) => (
                            <button
                              key={s}
                              disabled={updating === app.id}
                              onClick={() => {
                                if (s === "COMPLETED") {
                                  setHours("2");
                                  setCompleting(app.id);
                                } else updateStatus(app.id, s);
                              }}
                              className="btn-secondary text-xs"
                            >
                              {LABEL[s]}
                            </button>
                          )
                      )}
                    </div>
                  )}
                  {error?.id === app.id && <p className="mt-2 text-sm text-red-700">{error.text}</p>}
                </div>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
}

export default function OrgApplicationsPage() {
  return (
    <Suspense fallback={<div>Loading...</div>}>
      <ApplicationsList />
    </Suspense>
  );
}
