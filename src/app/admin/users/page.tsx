"use client";

import { useEffect, useState } from "react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import { AdminShell } from "@/components/admin/AdminShell";

export default function AdminUsersPage() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const [items, setItems] = useState<any[]>([]);
  const [q, setQ] = useState("");
  const [role, setRole] = useState("");
  const [msg, setMsg] = useState("");

  useEffect(() => {
    if (status === "authenticated" && session?.user?.role !== "ADMIN") {
      router.push("/");
    }
  }, [status, session, router]);

  function load() {
    const params = new URLSearchParams();
    if (q) params.set("q", q);
    if (role) params.set("role", role);
    fetch(`/api/admin/users?${params}`)
      .then((r) => r.json())
      .then((d) => setItems(d.items || []));
  }

  useEffect(() => {
    if (session?.user?.role === "ADMIN") load();
  }, [session, role]);

  async function setStatus(userId: string, newStatus: string) {
    if (!confirm(`Set status to ${newStatus}?`)) return;
    const res = await fetch("/api/admin/users", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ userId, status: newStatus }),
    });
    const data = await res.json();
    if (!res.ok) {
      setMsg(data.error || "Failed");
      return;
    }
    setMsg(`Updated ${data.email}`);
    load();
  }

  return (
    <AdminShell title="Users">
      <div className="mb-4 flex flex-wrap gap-2">
        <input
          className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm"
          placeholder="Search name or email..."
          value={q}
          onChange={(e) => setQ(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && load()}
        />
        <select
          className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm"
          value={role}
          onChange={(e) => setRole(e.target.value)}
        >
          <option value="">All roles</option>
          <option value="STUDENT">Student</option>
          <option value="ORGANIZATION">Organization</option>
          <option value="ADMIN">Admin</option>
        </select>
        <button
          type="button"
          onClick={load}
          className="rounded-lg bg-slate-700 px-3 py-2 text-sm"
        >
          Search
        </button>
      </div>
      {msg && <p className="mb-3 text-sm text-brand-400">{msg}</p>}
      <div className="overflow-x-auto rounded-xl border border-slate-800">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-slate-800 bg-slate-900 text-slate-400">
            <tr>
              <th className="p-3">User</th>
              <th className="p-3">Role</th>
              <th className="p-3">Status</th>
              <th className="p-3">Joined</th>
              <th className="p-3">Actions</th>
            </tr>
          </thead>
          <tbody>
            {items.map((u) => (
              <tr key={u.id} className="border-b border-slate-800/50">
                <td className="p-3">
                  <div className="font-medium">{u.name}</div>
                  <div className="text-xs text-slate-500">{u.email}</div>
                  {u.organization && (
                    <div className="text-xs text-slate-500">
                      Org: {u.organization.name}
                    </div>
                  )}
                </td>
                <td className="p-3">{u.role}</td>
                <td className="p-3">
                  <span className="rounded-full bg-slate-800 px-2 py-0.5 text-xs">
                    {u.status}
                  </span>
                </td>
                <td className="p-3 text-slate-400">
                  {new Date(u.createdAt).toLocaleDateString()}
                </td>
                <td className="p-3">
                  <div className="flex flex-wrap gap-1">
                    {u.status !== "SUSPENDED" && (
                      <button
                        type="button"
                        onClick={() => setStatus(u.id, "SUSPENDED")}
                        className="rounded bg-red-900 px-2 py-1 text-xs"
                      >
                        Suspend
                      </button>
                    )}
                    {u.status !== "ACTIVE" && (
                      <button
                        type="button"
                        onClick={() => setStatus(u.id, "ACTIVE")}
                        className="rounded bg-brand-800 px-2 py-1 text-xs"
                      >
                        Activate
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {items.length === 0 && (
          <p className="p-6 text-center text-slate-500">No users found</p>
        )}
      </div>
    </AdminShell>
  );
}
