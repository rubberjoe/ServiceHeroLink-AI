"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Trash2 } from "lucide-react";

/** Deletes a listing nobody has signed up for. Asks once on the page (no browser pop-up). */
export function DeleteListingButton({ id, title }: { id: string; title: string }) {
  const router = useRouter();
  const [asking, setAsking] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function run() {
    setBusy(true);
    setError("");
    const res = await fetch(`/api/org/opportunities/${id}`, { method: "DELETE" });
    const data = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok) return setError(data.error || "Something went wrong. Try again.");
    router.refresh();
  }

  if (!asking)
    return (
      <button onClick={() => setAsking(true)} className="btn-secondary text-sm text-rose-700" aria-label={`Delete ${title}`}>
        <Trash2 className="mr-1.5 h-3.5 w-3.5" />
        Delete
      </button>
    );
  return (
    <div className="flex w-full flex-col items-end gap-1 sm:w-auto">
      <p className="text-right text-sm text-slate-700">Delete this listing for good?</p>
      <div className="flex gap-2">
        <button onClick={() => setAsking(false)} disabled={busy} className="btn-secondary text-sm">
          Cancel
        </button>
        <button onClick={run} disabled={busy} className="btn-primary bg-rose-600 text-sm hover:bg-rose-700">
          {busy ? "Deleting..." : "Yes, delete"}
        </button>
      </div>
      {error && <p className="max-w-[16rem] text-right text-xs text-rose-700">{error}</p>}
    </div>
  );
}
