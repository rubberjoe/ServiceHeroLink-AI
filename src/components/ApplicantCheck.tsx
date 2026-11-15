"use client";

import { useState } from "react";
import { ClipboardCheck, CheckCircle2, MinusCircle, Loader2 } from "lucide-react";

type Summary = {
  requirements: { requirement: string; status: "shown" | "not shown"; evidence: string }[];
  summary: string;
  ageEligible: boolean | null;
  source: "ai" | "rules";
  note: string;
};

/** Reads an application against the listing's own stated requirements. Never a score or a decision. */
export function ApplicantCheck({ applicationId }: { applicationId: string }) {
  const [s, setS] = useState<Summary | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  async function go() {
    setBusy(true);
    setErr("");
    try {
      const r = await fetch(`/api/org/ai/applicant/${applicationId}`);
      const d = await r.json();
      if (!r.ok) setErr(d.error || "Couldn't check this application.");
      else setS(d);
    } catch {
      setErr("Couldn't reach the server.");
    } finally {
      setBusy(false);
    }
  }

  if (!s) {
    return (
      <div className="mt-3">
        <button type="button" onClick={go} disabled={busy} className="inline-flex items-center gap-1.5 text-sm font-medium text-violet-700 hover:underline disabled:opacity-50">
          {busy ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : <ClipboardCheck className="h-4 w-4" aria-hidden="true" />}
          {busy ? "Reading..." : "Check against your requirements"}
        </button>
        {err && <p className="mt-1 text-sm text-rose-700">{err}</p>}
      </div>
    );
  }
  return (
    <div className="mt-3 rounded-lg border border-violet-200 bg-violet-50/60 p-3 text-sm">
      <p className="font-medium text-violet-900">Your listing&apos;s requirements</p>
      {s.ageEligible != null && (
        <p className="mt-1 flex items-center gap-1.5 text-slate-700">
          {s.ageEligible ? <CheckCircle2 className="h-4 w-4 text-emerald-600" aria-hidden="true" /> : <MinusCircle className="h-4 w-4 text-amber-600" aria-hidden="true" />}
          {s.ageEligible ? "Within your age limits (checked by the system)" : "Outside your age limits (checked by the system)"}
        </p>
      )}
      {s.requirements.length > 0 && (
        <ul className="mt-1 space-y-1">
          {s.requirements.map((r) => (
            <li key={r.requirement} className="flex gap-1.5 text-slate-700">
              {r.status === "shown" ? <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" aria-hidden="true" /> : <MinusCircle className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" aria-hidden="true" />}
              <span>
                {r.requirement}: <strong className="font-medium">{r.status === "shown" ? "mentioned" : "not mentioned"}</strong>
                {r.evidence && <span className="block text-xs italic text-slate-500">&ldquo;{r.evidence}&rdquo;</span>}
              </span>
            </li>
          ))}
        </ul>
      )}
      <p className="mt-2 text-slate-700">{s.summary}</p>
      <p className="mt-2 text-xs text-slate-500">
        {s.note} &ldquo;Not mentioned&rdquo; only means they didn&apos;t write about it. You can always ask them.
      </p>
    </div>
  );
}
