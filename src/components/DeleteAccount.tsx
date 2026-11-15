"use client";

import { useState } from "react";
import { signOut } from "next-auth/react";

/** "Delete my account" with a type-DELETE check on the page (no browser pop-up). */
export function DeleteAccount({ organization = false }: { organization?: boolean }) {
  const [open, setOpen] = useState(false);
  const [typed, setTyped] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function run() {
    setBusy(true);
    setError("");
    const res = await fetch("/api/account", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ confirm: typed.trim().toUpperCase() }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      setBusy(false);
      return setError(data.error || "Something went wrong. Try again.");
    }
    signOut({ callbackUrl: "/" });
  }

  return (
    <section className="card mt-10 border-rose-200 p-5">
      <h2 className="font-semibold text-slate-900">Delete account</h2>
      <p className="mt-1 text-sm text-slate-600">
        {organization
          ? "This permanently deletes your login, your organization and all its listings. It can't be undone."
          : "This permanently deletes your profile, applications, hours and reflections. It can't be undone."}
      </p>
      {!open ? (
        <button type="button" onClick={() => setOpen(true)} className="btn-secondary mt-3 text-sm text-rose-700">
          Delete my account
        </button>
      ) : (
        <div className="mt-3 space-y-2">
          <label className="label" htmlFor="confirm-delete">
            Type DELETE to confirm
          </label>
          <div className="flex flex-wrap gap-2">
            <input id="confirm-delete" className="input w-40" value={typed} onChange={(e) => setTyped(e.target.value)} autoComplete="off" />
            <button type="button" className="btn-secondary text-sm" onClick={() => { setOpen(false); setTyped(""); setError(""); }} disabled={busy}>
              Cancel
            </button>
            <button
              type="button"
              className="btn-primary bg-rose-600 text-sm hover:bg-rose-700"
              disabled={busy || typed.trim().toUpperCase() !== "DELETE"}
              onClick={run}
            >
              {busy ? "Deleting..." : "Delete forever"}
            </button>
          </div>
          {error && <p className="text-sm text-rose-700">{error}</p>}
        </div>
      )}
    </section>
  );
}
