"use client";

import { useEffect, useState } from "react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { AdminShell } from "@/components/admin/AdminShell";
import { FLAG_LABELS, type FlagType } from "@/lib/safety-flags";

export default function AdminOpportunitiesPage() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const [items, setItems] = useState<any[]>([]);
  const [filter, setFilter] = useState("");
  const [msg, setMsg] = useState("");

  useEffect(() => {
    if (status === "authenticated" && session?.user?.role !== "ADMIN") {
      router.push("/");
    }
  }, [status, session, router]);

  function load() {
    const params = new URLSearchParams();
    if (filter) params.set("status", filter);
    fetch(`/api/admin/opportunities?${params}`)
      .then((r) => r.json())
      .then((d) => setItems(d.items || []));
  }

  useEffect(() => {
    if (session?.user?.role === "ADMIN") load();
  }, [session, filter]);

  async function setStatus(opportunityId: string, newStatus: string) {
    if (!confirm(`Set opportunity to ${newStatus}?`)) return;
    const res = await fetch("/api/admin/opportunities", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ opportunityId, status: newStatus }),
    });
    const data = await res.json();
    if (!res.ok) {
      setMsg(data.error || "Failed");
      return;
    }
    setMsg(`Updated → ${data.status}`);
    load();
  }

  return (
    <AdminShell title="Opportunities">
      <div className="mb-4">
        <select
          className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm"
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
        >
          <option value="">All statuses</option>
          <option value="PENDING_REVIEW">Waiting for safety review</option>
          <option value="OPEN">Open</option>
          <option value="CLOSED">Closed</option>
          <option value="DRAFT">Draft</option>
          <option value="ARCHIVED">Archived</option>
          <option value="REMOVED">Removed</option>
        </select>
      </div>
      {msg && <p className="mb-3 text-sm text-brand-400">{msg}</p>}
      <div className="space-y-3">
        {items.map((o) => (
          <div
            key={o.id}
            className="rounded-xl border border-slate-800 bg-slate-900 p-4"
          >
            <div className="flex flex-wrap justify-between gap-2">
              <div>
                <Link
                  href={`/opportunities/${o.id}`}
                  className="font-semibold text-white hover:underline"
                >
                  {o.title}
                </Link>
                <p className="text-xs text-slate-500">
                  {o.organization?.name} · {o.status} ·{" "}
                  {[o.city, o.state].filter(Boolean).join(", ")}
                </p>
              </div>
              <div className="flex flex-wrap gap-1">
                {o.status !== "REMOVED" && (
                  <button
                    type="button"
                    onClick={() => setStatus(o.id, "REMOVED")}
                    className="rounded bg-red-900 px-2 py-1 text-xs"
                  >
                    Remove
                  </button>
                )}
                {o.status === "PENDING_REVIEW" && (
                  <button
                    type="button"
                    onClick={() => setStatus(o.id, "OPEN")}
                    className="rounded bg-brand-800 px-2 py-1 text-xs"
                  >
                    Approve &amp; post
                  </button>
                )}
                {o.status === "REMOVED" && (
                  <button
                    type="button"
                    onClick={() => setStatus(o.id, "OPEN")}
                    className="rounded bg-brand-800 px-2 py-1 text-xs"
                  >
                    Restore
                  </button>
                )}
                {o.status === "OPEN" && (
                  <button
                    type="button"
                    onClick={() => setStatus(o.id, "ARCHIVED")}
                    className="rounded bg-slate-700 px-2 py-1 text-xs"
                  >
                    Archive
                  </button>
                )}
              </div>
            </div>
            {o.safetyFlags && (() => {
              let flags: { type: FlagType; evidence: string; why: string; by: string }[] = [];
              try { flags = JSON.parse(o.safetyFlags); } catch {}
              return flags.length > 0 ? (
                <ul className="mt-3 space-y-1 rounded-lg border border-amber-800 bg-amber-950/40 p-3 text-xs text-amber-200">
                  {flags.map((f, i) => (
                    <li key={i}>
                      <strong>{FLAG_LABELS[f.type] ?? f.type}</strong> ({f.by === "ai" ? "AI" : "rules"}): &ldquo;{f.evidence}&rdquo; — {f.why}
                    </li>
                  ))}
                </ul>
              ) : null;
            })()}
          </div>
        ))}
        {items.length === 0 && (
          <p className="text-slate-500">No opportunities found</p>
        )}
      </div>
    </AdminShell>
  );
}
