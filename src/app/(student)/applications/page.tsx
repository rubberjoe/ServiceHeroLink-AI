"use client";

import { useEffect, useState } from "react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import { Navbar } from "@/components/Navbar";
import Link from "next/link";
import { formatTimestamp } from "@/lib/utils";

interface App {
  id: string;
  status: string;
  matchScore?: number;
  createdAt: string;
  opportunity: {
    id: string;
    title: string;
    organization: { name: string };
  };
}

export default function ApplicationsPage() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const [apps, setApps] = useState<App[]>([]);
  const [loading, setLoading] = useState(true);
  const [withdrawing, setWithdrawing] = useState<string | null>(null);

  useEffect(() => {
    if (status === "unauthenticated") router.push("/login");
  }, [status, router]);

  useEffect(() => {
    if (status !== "authenticated") return;
    fetch("/api/applications")
      .then((r) => r.json())
      .then((data) => {
        setApps(Array.isArray(data) ? data : []);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, [status]);

  async function withdraw(id: string) {
    if (!confirm("Withdraw this application?")) return;
    setWithdrawing(id);
    const res = await fetch("/api/applications", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ applicationId: id }),
    });
    setWithdrawing(null);
    if (res.ok) {
      setApps((prev) => prev.filter((a) => a.id !== id));
    } else {
      const data = await res.json();
      alert(data.error || "Could not withdraw");
    }
  }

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
      <main className="mx-auto max-w-4xl px-4 py-8 sm:px-6 lg:px-8">
        <h1 className="text-2xl font-bold text-slate-900">My Applications</h1>
        <p className="mt-1 text-slate-600">
          Track the status of every opportunity you&apos;ve applied to.
        </p>

        {loading ? (
          <div className="py-16 text-center text-slate-500">Loading...</div>
        ) : apps.length === 0 ? (
          <div className="card mt-8 py-12 text-center">
            <p className="text-slate-500">No applications yet.</p>
            <Link href="/opportunities" className="btn-primary mt-4 inline-flex">
              Browse opportunities
            </Link>
          </div>
        ) : (
          <div className="mt-8 space-y-3">
            {apps.map((app) => (
              <div
                key={app.id}
                className="card flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between"
              >
                <div>
                  <Link
                    href={`/opportunities/${app.opportunity.id}`}
                    className="font-semibold text-slate-900 hover:text-brand-700"
                  >
                    {app.opportunity.title}
                  </Link>
                  <p className="text-sm text-slate-500">
                    {app.opportunity.organization.name} · Applied{" "}
                    {formatTimestamp(app.createdAt)}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-3">
                  {app.matchScore != null && (
                    <span className="text-sm text-slate-500">
                      {app.matchScore}% match
                    </span>
                  )}
                  <span
                    className={`badge ${statusColor[app.status] || "bg-slate-100"}`}
                  >
                    {app.status}
                  </span>
                  {app.status !== "COMPLETED" && app.status !== "REJECTED" && (
                    <button
                      type="button"
                      className="text-sm font-medium text-red-600 hover:text-red-700"
                      disabled={withdrawing === app.id}
                      onClick={() => withdraw(app.id)}
                    >
                      {withdrawing === app.id ? "Withdrawing..." : "Withdraw"}
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
