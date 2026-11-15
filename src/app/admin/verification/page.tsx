"use client";

import { useEffect, useState } from "react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { AdminShell } from "@/components/admin/AdminShell";

export default function AdminVerificationPage() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const [items, setItems] = useState<any[]>([]);
  const [msg, setMsg] = useState("");

  useEffect(() => {
    if (status === "authenticated" && session?.user?.role !== "ADMIN") {
      router.push("/");
    }
  }, [status, session, router]);

  function load() {
    fetch("/api/admin/organizations?status=PENDING")
      .then((r) => r.json())
      .then((d) => setItems(d.items || []));
  }

  useEffect(() => {
    if (session?.user?.role === "ADMIN") load();
  }, [session]);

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
    setMsg(`${action} → ${data.verificationStatus}`);
    load();
  }

  return (
    <AdminShell title="Verification queue">
      {msg && <p className="mb-4 text-sm text-brand-400">{msg}</p>}
      <p className="mb-4 text-sm text-slate-400">
        Organizations awaiting review. Approve only after checking their profile details.
      </p>
      <div className="space-y-3">
        {items.map((o) => (
          <div
            key={o.id}
            className="rounded-xl border border-slate-800 bg-slate-900 p-4"
          >
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="font-semibold">{o.name}</p>
                <p className="text-xs text-slate-500">
                  {o.user?.email} · {[o.city, o.state].filter(Boolean).join(", ") || "No location"}
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  Registered {new Date(o.createdAt).toLocaleString()}
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => act(o.id, "APPROVE")}
                  className="rounded bg-brand-700 px-3 py-1.5 text-xs font-semibold hover:bg-brand-600"
                >
                  Approve
                </button>
                <button
                  type="button"
                  onClick={() => act(o.id, "REJECT")}
                  className="rounded bg-slate-700 px-3 py-1.5 text-xs hover:bg-slate-600"
                >
                  Reject
                </button>
                <button
                  type="button"
                  onClick={() => act(o.id, "REQUEST_INFO")}
                  className="rounded bg-slate-700 px-3 py-1.5 text-xs hover:bg-slate-600"
                >
                  Request info
                </button>
                {o.slug && (
                  <Link
                    href={`/organizations/${o.slug}`}
                    className="rounded bg-slate-800 px-3 py-1.5 text-xs text-slate-300"
                    target="_blank"
                  >
                    View profile
                  </Link>
                )}
              </div>
            </div>
          </div>
        ))}
        {items.length === 0 && (
          <p className="text-slate-500">No organizations pending verification.</p>
        )}
      </div>
    </AdminShell>
  );
}
