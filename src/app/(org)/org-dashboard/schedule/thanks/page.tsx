"use client";

import { useEffect, useState } from "react";
import { Loader2, Sparkles } from "lucide-react";
import { AiBadge } from "@/components/AiBadge";
import { VoiceButton } from "@/components/VoiceButton";

type Item = { id: string; volunteer: string; shift: string; opportunity: string; date: string; thanked: { message: string } | null; rating: "up" | "down" | null };
type Draft = { id: string; message: string; source: "ai" | "template" };

const TEMPLATES = [
  "Thank you, {first}! Your help made a real difference today. We'd love to see you again soon.",
  "{first}, we couldn't have done it without you. Thanks for giving your time to our community!",
  "Thanks for showing up and jumping right in, {first}. You were a big help to our team.",
];

/**
 * Thank-you notes after a shift. The AI drafts a personal note for each volunteer (it never
 * sees their names); the organization edits and sends. A single message for everyone is still
 * available underneath.
 */
export default function ThankVolunteers() {
  const [items, setItems] = useState<Item[] | null>(null);
  const [picked, setPicked] = useState<string[]>([]);
  const [message, setMessage] = useState(TEMPLATES[0]);
  const [note, setNote] = useState("");
  const [drafts, setDrafts] = useState<Draft[] | null>(null);
  const [draftSource, setDraftSource] = useState<"ai" | "template" | null>(null);
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState<"" | "draft" | "send">("");

  function load() {
    fetch("/api/org/thanks").then((r) => r.json()).then((d) => {
      const list: Item[] = d.items || [];
      setItems(list);
      setPicked(list.filter((i) => !i.thanked).map((i) => i.id));
    }).catch(() => setItems([]));
  }
  useEffect(load, []);

  async function draft() {
    setBusy("draft");
    setMsg("");
    const r = await fetch("/api/org/thanks/draft", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ assignmentIds: picked.slice(0, 30), note }) });
    const d = await r.json().catch(() => ({}));
    setBusy("");
    if (!r.ok) return setMsg(d.error || "Couldn't draft notes. Try again.");
    setDrafts(d.drafts || []);
    setDraftSource(d.source);
  }

  async function send(body: object) {
    setBusy("send");
    setMsg("");
    const r = await fetch("/api/org/thanks", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    const d = await r.json().catch(() => ({}));
    setBusy("");
    setMsg(r.ok ? `Sent ${d.sent} thank-you note${d.sent === 1 ? "" : "s"} 💌` : d.error || "Something went wrong.");
    if (r.ok) {
      setDrafts(null);
      load();
    }
  }

  const open = items?.filter((i) => !i.thanked) ?? [];
  const done = items?.filter((i) => i.thanked) ?? [];
  const byId = new Map((items ?? []).map((i) => [i.id, i]));
  const up = items?.filter((i) => i.rating === "up").length ?? 0;
  const rated = items?.filter((i) => i.rating).length ?? 0;

  return (
    <main className="mx-auto max-w-4xl px-4 pb-8 pt-4">
      <AiBadge label="AI thank-you notes" className="mb-2" />
      <h1 className="text-2xl font-bold text-slate-900">Thank your volunteers</h1>
      <p className="mt-1 text-slate-600">The AI drafts a personal note for each volunteer from their shift and role. You read and edit every note before it&apos;s sent. It shows up in the volunteer&apos;s record and as a notification.</p>
      {rated > 0 && <p className="mt-2 text-sm text-slate-600">Volunteers rated {rated} recent shift{rated === 1 ? "" : "s"}: <strong className="text-brand-700">{Math.round((up / rated) * 100)}% 👍</strong></p>}
      {msg && <p role="status" className="mt-3 rounded-lg bg-brand-50 px-3 py-2 text-sm text-brand-800">{msg}</p>}

      <section className="mt-6">
        <div className="flex items-center justify-between">
          <h2 className="font-semibold text-slate-900">Not thanked yet ({open.length})</h2>
          {open.length > 0 && (
            <button type="button" className="text-sm text-brand-700 underline" onClick={() => setPicked(picked.length === open.length ? [] : open.map((i) => i.id))}>
              {picked.length === open.length ? "Select none" : "Select all"}
            </button>
          )}
        </div>
        {!items ? <div className="skeleton mt-2 h-24 w-full" /> : open.length === 0 ? (
          <p className="mt-2 text-sm text-slate-500">Everyone from the last 60 days has been thanked. 🎉</p>
        ) : (
          <ul className="mt-2 divide-y divide-slate-100 rounded-xl border border-slate-200 bg-white">
            {open.map((i) => (
              <li key={i.id}>
                <label className="flex cursor-pointer items-center gap-3 p-3 text-sm">
                  <input type="checkbox" checked={picked.includes(i.id)} onChange={() => setPicked(picked.includes(i.id) ? picked.filter((x) => x !== i.id) : [...picked, i.id])} />
                  <span className="flex-1"><strong>{i.volunteer}</strong> · {i.opportunity} — {i.shift}</span>
                  <span className="text-slate-500">{new Date(i.date).toLocaleDateString(undefined, { timeZone: "UTC" })}</span>
                  {i.rating && <span aria-label={i.rating === "up" ? "Rated thumbs up" : "Rated thumbs down"}>{i.rating === "up" ? "👍" : "👎"}</span>}
                </label>
              </li>
            ))}
          </ul>
        )}
      </section>

      {open.length > 0 && (
        <section className="ai-surface mt-6 space-y-3 p-5 pt-6">
          <span className="ai-chip ai-panel-label">AI writes a personal note for each volunteer</span>
          <label className="block text-sm font-medium text-slate-800">
            What happened at the shift? <span className="font-normal text-slate-500">(optional, helps the AI be specific)</span>
            <span className="mt-1 flex items-start gap-2">
              <textarea className="input min-h-[70px] flex-1 font-normal" maxLength={300} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Type or tap the mic, e.g. We sorted the whole holiday food drive in one morning." />
              <VoiceButton onText={(t) => setNote((n) => (n ? `${n} ${t}` : t))} />
            </span>
          </label>
          <button type="button" className="ai-btn" disabled={!!busy || picked.length === 0} onClick={draft}>
            {busy === "draft" ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : <Sparkles className="h-4 w-4" aria-hidden="true" />}
            {`Draft ${Math.min(picked.length, 30)} personal note${picked.length === 1 ? "" : "s"}`}
          </button>
          <p className="text-xs text-slate-500">Names are never sent to the AI: it writes {"{first}"} and we fill in each first name. Notes with numbers you didn&apos;t write, links or contact details are replaced with a template.</p>

          {drafts && (
            <div className="space-y-3 border-t border-violet-100 pt-3">
              <p className="text-sm text-slate-600">{draftSource === "ai" ? "Drafts are ready. Edit anything, then send." : "The AI wasn't available, so these are templates. Edit them, then send."}</p>
              {drafts.map((d) => (
                <label key={d.id} className="block text-sm">
                  <span className="flex items-center gap-2 font-medium text-slate-800">
                    {byId.get(d.id)?.volunteer ?? "Volunteer"}
                    <span className="text-xs font-normal text-slate-500">{byId.get(d.id)?.shift}</span>
                    {d.source === "ai" ? <AiBadge label="AI draft" /> : <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs text-slate-500">template</span>}
                  </span>
                  <textarea className="input mt-1 min-h-[70px]" maxLength={500} value={d.message}
                    onChange={(e) => setDrafts((all) => all?.map((x) => (x.id === d.id ? { ...x, message: e.target.value } : x)) ?? null)} />
                </label>
              ))}
              <button type="button" className="btn-primary" disabled={!!busy || drafts.every((d) => !d.message.trim())}
                onClick={() => send({ notes: drafts.filter((d) => d.message.trim()).map((d) => ({ assignmentId: d.id, message: d.message })) })}>
                {busy === "send" ? "Sending…" : `Send ${drafts.length} note${drafts.length === 1 ? "" : "s"}`}
              </button>
            </div>
          )}
        </section>
      )}

      {open.length > 0 && (
        <details className="mt-6 rounded-xl border border-slate-200 bg-white p-5 text-sm">
          <summary className="cursor-pointer font-medium text-slate-600">Or send one message to everyone selected</summary>
          <div className="mt-3 space-y-3">
            <div className="flex flex-wrap gap-2">
              {TEMPLATES.map((t, i) => (
                <button key={i} type="button" onClick={() => setMessage(t)} className={`rounded-full border px-3 py-1 text-sm ${message === t ? "border-slate-500 bg-slate-50 text-slate-800" : "border-slate-200 text-slate-600 hover:bg-slate-50"}`}>
                  Template {i + 1}
                </button>
              ))}
            </div>
            <textarea className="input min-h-[90px]" maxLength={500} value={message} onChange={(e) => setMessage(e.target.value)} />
            <p className="text-xs text-slate-500">{"{first}"} becomes each volunteer&apos;s first name.</p>
            <button type="button" className="btn-secondary" disabled={!!busy || picked.length === 0 || !message.trim()} onClick={() => send({ assignmentIds: picked, message })}>
              {`Send to ${picked.length} volunteer${picked.length === 1 ? "" : "s"}`}
            </button>
          </div>
        </details>
      )}

      {done.length > 0 && (
        <section className="mt-6">
          <h2 className="font-semibold text-slate-900">Already thanked ({done.length})</h2>
          <ul className="mt-2 space-y-1 text-sm text-slate-600">
            {done.map((i) => <li key={i.id}>✓ {i.volunteer} · {i.shift}, {new Date(i.date).toLocaleDateString(undefined, { timeZone: "UTC" })}</li>)}
          </ul>
        </section>
      )}
    </main>
  );
}
