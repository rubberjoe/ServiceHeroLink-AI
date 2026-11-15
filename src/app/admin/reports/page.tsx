"use client";

import { useEffect, useState } from "react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { AdminShell } from "@/components/admin/AdminShell";

export default function AdminReportsPage() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const [items, setItems] = useState<any[]>([]);

  useEffect(() => {
    if (status === "authenticated" && session?.user?.role !== "ADMIN") {
      router.push("/");
    }
  }, [status, session, router]);

  useEffect(() => {
    if (session?.user?.role !== "ADMIN") return;
    fetch("/api/reports")
      .then((r) => r.json())
      .then((d) => setItems(d.items || []));
  }, [session]);

  async function updateStatus(reportId: string, newStatus: string) {
    await fetch("/api/reports", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ reportId, status: newStatus }),
    });
    setItems((prev) =>
      prev.map((r) => (r.id === reportId ? { ...r, status: newStatus } : r))
    );
  }

  return (
    <AdminShell title="Reports">
      <div className="space-y-4">
        {items.map((r) => (
          <div key={r.id} className="rounded-xl border border-slate-800 bg-slate-900 p-4">
            <div className="flex flex-wrap justify-between gap-2">
              <div>
                <p className="font-medium">{r.type}</p>
                <p className="text-sm text-slate-400">
                  by {r.reporter?.name} · {new Date(r.createdAt).toLocaleString()}
                </p>
              </div>
              <span className="rounded-full bg-slate-800 px-2 py-0.5 text-xs">{r.status}</span>
            </div>
            <p className="mt-2 text-sm text-slate-300">{r.description}</p>
            {r.organization && (
              <p className="mt-1 text-xs text-slate-500">Org: {r.organization.name}</p>
            )}
            {r.opportunity && (
              <p className="mt-1 text-xs text-slate-500">Opp: {r.opportunity.title}</p>
            )}
            <div className="mt-3 flex gap-2">
              {["UNDER_REVIEW", "RESOLVED", "DISMISSED"].map(
                (s) =>
                  r.status !== s && (
                    <button
                      key={s}
                      type="button"
                      onClick={() => updateStatus(r.id, s)}
                      className="rounded bg-slate-700 px-2 py-1 text-xs hover:bg-slate-600"
                    >
                      {s}
                    </button>
                  )
              )}
            </div>
          </div>
        ))}
        {items.length === 0 && (
          <p className="text-slate-500">No reports yet.</p>
        )}
      </div>
    </AdminShell>
  );
}
