"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

/** Close / Reopen / Publish button for an organization's own listing. */
export function OpportunityStatusButton({ id, status }: { id: string; status: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const action = status === "OPEN" || status === "FILLED" || status === "DEMO" ? "close" : status === "CLOSED" || status === "DRAFT" ? "open" : null;
  if (!action) return null;
  const label = action === "close" ? "Close" : status === "DRAFT" ? "Publish" : "Reopen";

  async function run() {
    setBusy(true);
    setError("");
    const res = await fetch(`/api/org/opportunities/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action }),
    });
    const data = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok) return setError(data.error || "Something went wrong. Try again.");
    router.refresh();
  }

  return (
    <div className="flex flex-col items-end">
      <button onClick={run} disabled={busy} className={`${action === "close" ? "btn-secondary" : "btn-primary"} text-sm`}>
        {busy ? "Saving..." : label}
      </button>
      {error && <p className="mt-1 max-w-[14rem] text-right text-xs text-rose-700">{error}</p>}
    </div>
  );
}
