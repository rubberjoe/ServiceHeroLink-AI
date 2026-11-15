"use client";

import { useEffect, useState } from "react";
import { useSession } from "next-auth/react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { Suspense } from "react";
import { AdminShell } from "@/components/admin/AdminShell";

function OrgAdminInner() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const searchParams = useSearchParams();
  const [items, setItems] = useState<any[]>([]);
  const [filter, setFilter] = useState(searchParams.get("status") || "");
  const [q, setQ] = useState("");
  const [msg, setMsg] = useState("");

  useEffect(() => {
    if (status === "authenticated" && session?.user?.role !== "ADMIN") {
      router.push("/");
    }
  }, [status, session, router]);

  function load() {
    const params = new URLSearchParams();
    if (filter) params.set("status", filter);
    if (q) params.set("q", q);
    fetch(`/api/admin/organizations?${params}`)
      .then((r) => r.json())
      .then((d) => setItems(d.items || []));
  }

  useEffect(() => {
    if (session?.user?.role === "ADMIN") load();
  }, [session, filter]);

  async function importDupage() {
    if (!confirm("Add the DuPage County organizations? Existing data is not changed or deleted.")) return;
    setMsg("Importing… this can take up to a minute.");
    const res = await fetch("/api/admin/import-dupage-orgs", { method: "POST" });
    const data = await res.json();
    if (!res.ok) {
      setMsg(data.error || "Import failed");
      return;
    }
    setMsg(`Imported ${data.orgsCreated} organizations (${data.oppsCreated} opportunities); ${data.orgsSkipped} already existed.`);
    load();
  }

  async function seedStudents() {
    if (!confirm("Add demo students (name@student.edu, password CHANGE_ME_student) and register them for matching opportunities?")) return;
    setMsg("Creating demo students…");
    const res = await fetch("/api/admin/seed-demo-students", { method: "POST" });
    const data = await res.json();
    setMsg(res.ok ? `Created ${data.created} students (${data.skipped} existed); ${data.registrations} registrations added.` : data.error || "Failed");
  }

  async function act(organizationId: string, action: string) {
    let reason = "";
    if (action === "REJECT" || action === "SUSPEND") {
      reason = prompt("Reason (required):") || "";
      if (!reason) return;
    }
    if (!confirm(`Confirm ${action}?`)) return;
    const res = await fetch("/api/admin/organizations", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ organizationId, action, reason }),
    });
    const data = await res.json();
    if (!res.ok) {
      setMsg(data.error || "Failed");
      return;
    }
    setMsg(`Done: ${action} → ${data.verificationStatus}`);
    load();
  }

  return (
    <AdminShell title="Organizations">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <button
          type="button"
          onClick={importDupage}
          className="rounded-lg bg-brand-600 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-500"
        >
          Import DuPage organizations
        </button>
        <button
          type="button"
          onClick={seedStudents}
          className="rounded-lg border border-slate-600 px-4 py-2 text-sm font-semibold text-slate-200 hover:bg-slate-800"
        >
          Add demo students
        </button>
        <div className="flex gap-2">
          <input
            className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm"
            placeholder="Search..."
            value={q}
            onChange={(e) => setQ(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && load()}
          />
          <select
            className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm"
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
          >
            <option value="">All statuses</option>
            <option value="PENDING">Pending</option>
            <option value="VERIFIED">Verified</option>
            <option value="REJECTED">Rejected</option>
            <option value="SUSPENDED">Suspended</option>
          </select>
        </div>
      </div>

      {msg && <p className="mb-4 text-sm text-brand-400">{msg}</p>}

      <div className="overflow-x-auto rounded-xl border border-slate-800">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-slate-800 bg-slate-900 text-slate-400">
            <tr>
              <th className="p-3">Organization</th>
              <th className="p-3">Status</th>
              <th className="p-3">Location</th>
              <th className="p-3">Opps</th>
              <th className="p-3">Actions</th>
            </tr>
          </thead>
          <tbody>
            {items.map((o) => (
              <tr key={o.id} className="border-b border-slate-800/50">
                <td className="p-3">
                  <div className="font-medium">{o.name}</div>
                  <div className="text-xs text-slate-500">{o.user?.email}</div>
                </td>
                <td className="p-3">
                  <span className="rounded-full bg-slate-800 px-2 py-0.5 text-xs">
                    {o.verificationStatus}
                  </span>
                </td>
                <td className="p-3 text-slate-400">
                  {[o.city, o.state].filter(Boolean).join(", ") || "—"}
                </td>
                <td className="p-3">{o._count?.opportunities ?? 0}</td>
                <td className="p-3">
                  <div className="flex flex-wrap gap-1">
                    {o.verificationStatus !== "VERIFIED" && (
                      <button
                        type="button"
                        onClick={() => act(o.id, "APPROVE")}
                        className="rounded bg-brand-700 px-2 py-1 text-xs hover:bg-brand-600"
                      >
                        Approve
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => act(o.id, "REJECT")}
                      className="rounded bg-slate-700 px-2 py-1 text-xs hover:bg-slate-600"
                    >
                      Reject
                    </button>
                    <button
                      type="button"
                      onClick={() => act(o.id, "SUSPEND")}
                      className="rounded bg-red-900 px-2 py-1 text-xs hover:bg-red-800"
                    >
                      Suspend
                    </button>
                    {o.verificationStatus === "SUSPENDED" && (
                      <button
                        type="button"
                        onClick={() => act(o.id, "RESTORE")}
                        className="rounded bg-slate-700 px-2 py-1 text-xs"
                      >
                        Restore
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {items.length === 0 && (
          <p className="p-6 text-center text-slate-500">No organizations found</p>
        )}
      </div>
    </AdminShell>
  );
}

export default function AdminOrganizationsPage() {
  return (
    <Suspense fallback={<div className="p-8 text-white">Loading...</div>}>
      <OrgAdminInner />
    </Suspense>
  );
}
