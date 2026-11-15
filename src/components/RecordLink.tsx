"use client";

import { useEffect, useState } from "react";
import { GraduationCap } from "lucide-react";

/** Lets a student share a read-only record of verified hours with a counselor or parent, and turn it off again. */
export function RecordLink({ initial }: { initial: boolean }) {
  const [url, setUrl] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (initial) fetch("/api/student/record-link").then((r) => r.json()).then((d) => setUrl(d.url ?? null)).catch(() => {});
  }, [initial]);

  async function call(method: "POST" | "DELETE") {
    setBusy(true);
    const d = await fetch("/api/student/record-link", { method }).then((r) => r.json()).catch(() => ({}));
    setUrl(d.url ?? null);
    setBusy(false);
  }
  async function copy() {
    if (!url) return;
    try { await navigator.clipboard.writeText(url); setCopied(true); setTimeout(() => setCopied(false), 2000); } catch {}
  }

  return (
    <section className="rounded-xl border border-slate-200 bg-white p-5">
      <h2 className="flex items-center gap-2 font-semibold text-slate-900"><GraduationCap className="h-5 w-5 text-brand-600" aria-hidden="true" /> Share with a counselor or parent</h2>
      <p className="mt-1 text-sm text-slate-500">
        A private, read-only page of your verified hours they can open without an account, and download as a spreadsheet.
        Only people with the link can see it, and you can turn it off any time.
      </p>
      {url ? (
        <div className="mt-3 space-y-2">
          <div className="flex flex-wrap gap-2">
            <input readOnly value={url} className="input min-w-0 flex-1 font-mono text-xs" onFocus={(e) => e.target.select()} aria-label="Share link" />
            <button type="button" onClick={copy} className="btn-primary text-sm">{copied ? "Copied!" : "Copy link"}</button>
          </div>
          <div className="flex flex-wrap gap-4 text-sm">
            <a href={url} target="_blank" rel="noreferrer" className="text-brand-700 underline">Preview</a>
            <button type="button" disabled={busy} onClick={() => call("POST")} className="text-slate-600 underline">Make a new link</button>
            <button type="button" disabled={busy} onClick={() => call("DELETE")} className="text-red-600 underline">Stop sharing</button>
          </div>
        </div>
      ) : (
        <button type="button" disabled={busy} onClick={() => call("POST")} className="btn-secondary mt-3 text-sm">Create share link</button>
      )}
    </section>
  );
}
