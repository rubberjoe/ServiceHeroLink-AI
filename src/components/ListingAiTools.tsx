"use client";

import { useState } from "react";
import { Sparkles, Wand2, Loader2 } from "lucide-react";
import { VoiceButton } from "@/components/VoiceButton";

export type ListingDraft = {
  title: string;
  description: string;
  responsibilities: string[];
  requirements: string;
  categories: string[];
  skills: string[];
  suggestedMinAge: number | null;
  source: "ai" | "rules";
};

/** "Describe it in a sentence and the AI writes the listing." The organization edits everything before posting. */
export function WriteWithAi({ onDraft }: { onDraft: (d: ListingDraft) => void }) {
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<{ ok: boolean; text: string } | null>(null);

  async function go() {
    setBusy(true);
    setNote(null);
    try {
      const r = await fetch("/api/org/ai/listing-draft", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ text }) });
      const d = await r.json();
      if (!r.ok) return setNote({ ok: false, text: d.error || "Couldn't write a draft." });
      onDraft(d.draft);
      setNote({
        ok: true,
        text:
          (d.draft.source === "ai" ? "Drafted by AI below. Check every field: it only used what you wrote." : "Filled in what we could pick out (the AI isn't on). Finish the rest below.") +
          (d.safetyFlags?.length ? ` Heads up: ${d.safetyFlags.map((f: string) => `"${f}"`).join(", ")} would send it to a safety review.` : ""),
      });
    } catch {
      setNote({ ok: false, text: "Couldn't reach the AI. Try again." });
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="mt-6 rounded-xl border border-violet-200 bg-gradient-to-br from-violet-50 to-white p-4">
      <h2 className="flex items-center gap-2 font-semibold text-slate-900">
        <Sparkles className="h-5 w-5 text-violet-600" aria-hidden="true" /> Describe it, and AI writes the listing
      </h2>
      <p className="mt-1 text-sm text-slate-600">One or two sentences, like &ldquo;We need teens to sort donated food on Saturday mornings at our pantry in Wheaton.&rdquo;</p>
      <label htmlFor="ai-brief" className="sr-only">
        Short description
      </label>
      <textarea id="ai-brief" className="input mt-2 min-h-[70px]" maxLength={1000} value={text} onChange={(e) => setText(e.target.value)} />
      <div className="mt-2 flex items-center gap-2">
        <button type="button" className="btn-secondary" disabled={busy || text.trim().length < 15} onClick={go}>
          {busy ? <Loader2 className="mr-1.5 h-4 w-4 animate-spin" aria-hidden="true" /> : <Sparkles className="mr-1.5 h-4 w-4" aria-hidden="true" />}
          {busy ? "Writing..." : "Write my listing"}
        </button>
        <VoiceButton onText={(t) => setText((c) => (c ? `${c} ${t}` : t).slice(0, 1000))} disabled={busy} />
      </div>
      {note && (
        <p role="status" className={`mt-2 text-sm ${note.ok ? "text-violet-900" : "text-rose-700"}`}>
          {note.text}
        </p>
      )}
    </section>
  );
}

/** Rewrites the description more clearly. Shows the result first; nothing changes until they accept. */
export function ImproveWithAi({ text, onAccept }: { text: string; onAccept: (t: string) => void }) {
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<{ description: string; changes: string[] } | null>(null);
  const [err, setErr] = useState("");

  async function go() {
    setBusy(true);
    setErr("");
    setResult(null);
    try {
      const r = await fetch("/api/org/ai/improve", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ text }) });
      const d = await r.json();
      if (!r.ok) setErr(d.error || "Couldn't improve it.");
      else if (d.rejected) setErr(d.rejected);
      else setResult(d);
    } catch {
      setErr("Couldn't reach the AI.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mt-2">
      <button type="button" className="inline-flex items-center gap-1 text-sm font-medium text-violet-700 hover:underline disabled:opacity-50" disabled={busy || text.trim().length < 20} onClick={go}>
        {busy ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : <Wand2 className="h-4 w-4" aria-hidden="true" />}
        {busy ? "Improving..." : "Improve with AI"}
      </button>
      {err && <p className="mt-1 text-sm text-rose-700">{err}</p>}
      {result && (
        <div className="mt-2 rounded-lg border border-violet-200 bg-violet-50 p-3 text-sm">
          <p className="font-medium text-violet-900">Suggested rewrite (same facts):</p>
          <p className="mt-1 whitespace-pre-wrap text-slate-800">{result.description}</p>
          {result.changes.length > 0 && <p className="mt-2 text-xs text-slate-600">{`Changes: ${result.changes.join("; ")}`}</p>}
          <div className="mt-2 flex gap-2">
            <button
              type="button"
              className="btn-primary text-sm"
              onClick={() => {
                onAccept(result.description);
                setResult(null);
              }}
            >
              Use this
            </button>
            <button type="button" className="btn-secondary text-sm" onClick={() => setResult(null)}>
              Keep mine
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export type SuggestedTag = { skill: string; level: number; evidence: string; confidence: number };

/**
 * The listing assistant: what's missing, and skill tags to approve. Nothing changes until the
 * organization acts: approved tags are sent with the listing; unapproved ones are dropped.
 */
export function ListingAssistant({ fields, approved, onApprove }: { fields: Record<string, unknown>; approved: SuggestedTag[] | null; onApprove: (t: SuggestedTag[] | null) => void }) {
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [res, setRes] = useState<{ missing: { field: string; issue: string; by: "rules" | "ai" }[]; suggestedTags: SuggestedTag[]; tagSource: string } | null>(null);
  const [picked, setPicked] = useState<Set<string>>(new Set());

  async function go() {
    setBusy(true);
    setErr("");
    try {
      const r = await fetch("/api/org/ai/check-listing", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(fields) });
      const d = await r.json();
      if (!r.ok) setErr(d.error || "Couldn't check the listing.");
      else {
        setRes(d);
        setPicked(new Set(d.suggestedTags.map((t: SuggestedTag) => t.skill)));
        onApprove(null);
      }
    } catch {
      setErr("Couldn't reach the assistant.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="ai-surface p-4 pt-5">
      <span className="ai-chip ai-panel-label">AI</span>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="font-semibold text-violet-950">Listing assistant</p>
          <p className="text-xs text-slate-600">Checks for missing details and suggests the career skills this role builds. You approve everything.</p>
        </div>
        <button type="button" className="btn-secondary text-sm" disabled={busy} onClick={go}>
          {busy ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : res ? "Check again" : "Check my listing"}
        </button>
      </div>
      {err && <p className="mt-2 text-sm text-rose-700">{err}</p>}
      {res && (
        <div className="mt-3 space-y-3 text-sm">
          <div>
            <p className="font-medium text-slate-900">{res.missing.length ? "Could be clearer" : "Nothing obvious is missing."}</p>
            <ul className="mt-1 space-y-1">
              {res.missing.map((m, i) => (
                <li key={i} className="text-slate-700">
                  <span className="font-medium">{m.field}:</span> {m.issue}
                  {m.by === "ai" && <span className="ml-1 text-[10px] uppercase tracking-wide text-violet-600">AI</span>}
                </li>
              ))}
            </ul>
          </div>
          <div>
            <p className="font-medium text-slate-900">Suggested skill tags</p>
            {res.suggestedTags.length === 0 ? (
              <p className="text-slate-600">No skills found in the text yet. Describe what volunteers do and check again.</p>
            ) : (
              <>
                <ul className="mt-1 space-y-1">
                  {res.suggestedTags.map((t) => (
                    <li key={t.skill}>
                      <label className="flex items-start gap-2">
                        <input
                          type="checkbox"
                          className="mt-1"
                          checked={picked.has(t.skill)}
                          onChange={() => {
                            const n = new Set(picked);
                            if (n.has(t.skill)) n.delete(t.skill);
                            else n.add(t.skill);
                            setPicked(n);
                            onApprove(null);
                          }}
                        />
                        <span>
                          <span className="font-medium text-slate-900">{t.skill}</span>
                          <span className="block text-xs italic text-slate-600">{`From your text: “${t.evidence}”`}</span>
                        </span>
                      </label>
                    </li>
                  ))}
                </ul>
                <div className="mt-2 flex flex-wrap items-center gap-2">
                  <button type="button" className="btn-primary text-sm" disabled={!picked.size} onClick={() => onApprove(res.suggestedTags.filter((t) => picked.has(t.skill)))}>
                    {`Approve ${picked.size} ${picked.size === 1 ? "tag" : "tags"}`}
                  </button>
                  {approved && <span className="text-xs font-medium text-emerald-700">{`Approved: ${approved.map((t) => t.skill).join(", ")}. They'll be saved with the listing.`}</span>}
                </div>
                <p className="mt-1 text-xs text-slate-500">{`${res.tagSource === "ai" ? "Suggested by AI" : "Found by keyword rules"}; every quote is checked against your text. If you don't approve, tags are added automatically when you save.`}</p>
              </>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
