"use client";

import { useEffect, useState } from "react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  Building2,
  Users,
  Briefcase,
  Flag,
  ShieldCheck,
  AlertTriangle,
} from "lucide-react";
import { AdminShell } from "@/components/admin/AdminShell";

interface Stats {
  totalUsers: number;
  students: number;
  orgUsers: number;
  verifiedOrgs: number;
  pendingOrgs: number;
  rejectedOrgs: number;
  suspendedOrgs: number;
  activeOpps: number;
  draftOpps: number;
  openReports: number;
  recentUsers: {
    id: string;
    name: string;
    email: string;
    role: string;
    createdAt: string;
  }[];
  pendingVerifications: {
    id: string;
    submittedAt: string;
    organization: { id: string; name: string; slug: string; city?: string };
  }[];
}

export default function AdminDashboard() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const [stats, setStats] = useState<Stats | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    if (status === "unauthenticated") router.push("/login");
    if (status === "authenticated" && session?.user?.role !== "ADMIN") {
      router.push("/");
    }
  }, [status, session, router]);

  useEffect(() => {
    if (session?.user?.role !== "ADMIN") return;
    fetch("/api/admin/stats")
      .then(async (r) => {
        if (!r.ok) throw new Error("Forbidden");
        return r.json();
      })
      .then(setStats)
      .catch(() => setError("Unable to load admin stats"));
  }, [session]);

  if (status === "loading" || (!stats && !error)) {
    return (
      <AdminShell>
        <p className="text-slate-400">Loading admin dashboard...</p>
      </AdminShell>
    );
  }

  if (error || !stats) {
    return (
      <AdminShell>
        <p className="text-red-400">{error || "Failed to load"}</p>
      </AdminShell>
    );
  }

  const cards = [
    { label: "Total users", value: stats.totalUsers, icon: Users },
    { label: "Volunteers", value: stats.students, icon: Users },
    { label: "Org accounts", value: stats.orgUsers, icon: Building2 },
    { label: "Verified orgs", value: stats.verifiedOrgs, icon: ShieldCheck },
    { label: "Pending review", value: stats.pendingOrgs, icon: AlertTriangle },
    { label: "Suspended", value: stats.suspendedOrgs, icon: AlertTriangle },
    { label: "Active opportunities", value: stats.activeOpps, icon: Briefcase },
    { label: "Open reports", value: stats.openReports, icon: Flag },
  ];

  return (
    <AdminShell title="Admin Control Center">
      <p className="mb-6 text-slate-400">
        Live platform metrics from the database
      </p>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {cards.map((c) => (
          <div
            key={c.label}
            className="rounded-xl border border-slate-800 bg-slate-900 p-4"
          >
            <div className="flex items-center justify-between">
              <p className="text-sm text-slate-400">{c.label}</p>
              <c.icon className="h-4 w-4 text-slate-500" aria-hidden="true" />
            </div>
            <p className="mt-2 text-3xl font-bold">{c.value}</p>
          </div>
        ))}
      </div>

      <div className="mt-8 grid gap-6 lg:grid-cols-2">
        <section className="rounded-xl border border-slate-800 bg-slate-900 p-5">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-semibold">Verification queue</h2>
            <Link href="/admin/verification" className="text-sm text-brand-400">
              View all
            </Link>
          </div>
          {stats.pendingVerifications.length === 0 ? (
            <p className="text-sm text-slate-500">No pending verifications</p>
          ) : (
            <ul className="space-y-3">
              {stats.pendingVerifications.map((v) => (
                <li key={v.id} className="flex justify-between text-sm">
                  <span>
                    {v.organization.name}
                    {v.organization.city && (
                      <span className="text-slate-500">
                        {" "}
                        · {v.organization.city}
                      </span>
                    )}
                  </span>
                  <Link
                    href="/admin/verification"
                    className="text-brand-400 hover:underline"
                  >
                    Review
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="rounded-xl border border-slate-800 bg-slate-900 p-5">
          <h2 className="mb-4 font-semibold">Recent registrations</h2>
          <ul className="space-y-3">
            {stats.recentUsers.map((u) => (
              <li key={u.id} className="flex justify-between text-sm">
                <span>
                  {u.name} <span className="text-slate-500">({u.role})</span>
                </span>
                <span className="text-slate-500">
                  {new Date(u.createdAt).toLocaleDateString()}
                </span>
              </li>
            ))}
          </ul>
        </section>
      </div>

      <div className="mt-8 flex flex-wrap gap-3">
        <Link
          href="/admin/verification"
          className="rounded-lg bg-amber-600 px-4 py-2 text-sm font-semibold text-white hover:bg-amber-500"
        >
          Review organizations ({stats.pendingOrgs})
        </Link>
        <Link
          href="/admin/reports"
          className="rounded-lg bg-slate-700 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-600"
        >
          Review reports ({stats.openReports})
        </Link>
      </div>
    </AdminShell>
  );
}
