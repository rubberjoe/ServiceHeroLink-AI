"use client";

import { useEffect, useState } from "react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import { AdminShell } from "@/components/admin/AdminShell";

export default function AdminAuditLogPage() {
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
    fetch("/api/admin/audit-log")
      .then((r) => r.json())
      .then((d) => setItems(d.items || []));
  }, [session]);

  return (
    <AdminShell title="Audit log">
      <p className="mb-4 text-sm text-slate-400">
        Append-only record of sensitive admin and platform actions.
      </p>
      <div className="space-y-2">
        {items.map((log) => (
          <div
            key={log.id}
            className="rounded-lg border border-slate-800 bg-slate-900 px-4 py-3 text-sm"
          >
            <div className="flex flex-wrap justify-between gap-2">
              <span className="font-medium text-brand-300">{log.action}</span>
              <span className="text-xs text-slate-500">
                {new Date(log.createdAt).toLocaleString()}
              </span>
            </div>
            <p className="mt-1 text-xs text-slate-400">
              {log.actor?.email || "system"} · {log.targetType}
              {log.targetId ? ` · ${log.targetId.slice(0, 12)}…` : ""}
            </p>
          </div>
        ))}
        {items.length === 0 && (
          <p className="text-slate-500">No audit entries yet.</p>
        )}
      </div>
    </AdminShell>
  );
}
