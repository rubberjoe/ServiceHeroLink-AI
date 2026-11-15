"use client";

import { useEffect, useState } from "react";
import { Navbar } from "@/components/Navbar";

type Item = { id: string; volunteer: string; shift: string; opportunity: string; date: string; thanked: { message: string } | null; rating: "up" | "down" | null };

const TEMPLATES = [
  "Thank you, {first}! Your help made a real difference today. We'd love to see you again soon.",
  "{first}, we couldn't have done it without you. Thanks for giving your time to our community!",
  "Thanks for showing up and jumping right in, {first}. You were a big help to our team.",
];

/** One-tap thank-you notes after a shift. Each lands in the student's profile as a keepsake. */
export default function ThankVolunteers() {
  const [items, setItems] = useState<Item[] | null>(null);
  const [picked, setPicked] = useState<string[]>([]);
  const [message, setMessage] = useState(TEMPLATES[0]);
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);

  function load() {
    fetch("/api/org/thanks").then((r) => r.json()).then((d) => {
      const list: Item[] = d.items || [];
      setItems(list);
      setPicked(list.filter((i) => !i.thanked).map((i) => i.id));
    }).catch(() => setItems([]));
  }
  useEffect(load, []);

  async function send() {
    setBusy(true);
    setMsg("");
    const r = await fetch("/api/org/thanks", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ assignmentIds: picked, message }) });
    const d = await r.json().catch(() => ({}));
    setBusy(false);
    setMsg(r.ok ? `Sent ${d.sent} thank-you note${d.sent === 1 ? "" : "s"} 💌` : d.error || "Something went wrong.");
    if (r.ok) load();
  }

  const open = items?.filter((i) => !i.thanked) ?? [];
  const done = items?.filter((i) => i.thanked) ?? [];
  const up = items?.filter((i) => i.rating === "up").length ?? 0;
  const rated = items?.filter((i) => i.rating).length ?? 0;

  return (
    <div className="min-h-screen">
      <Navbar />
      <main className="mx-auto max-w-4xl px-4 py-8">
        <h1 className="text-2xl font-bold text-slate-900">Thank your volunteers</h1>
        <p className="mt-1 text-slate-600">Send a note after a completed shift. It shows up in the volunteer&apos;s profile and as a notification.</p>
        {rated > 0 && <p className="mt-2 text-sm text-slate-600">Volunteers rated {rated} recent shift{rated === 1 ? "" : "s"}: <strong className="text-brand-700">{Math.round((up / rated) * 100)}% 👍</strong></p>}

        <section className="card mt-6 space-y-3 p-5">
          <h2 className="font-semibold text-slate-900">Message</h2>
          <div className="flex flex-wrap gap-2">
            {TEMPLATES.map((t, i) => (
              <button key={i} type="button" onClick={() => setMessage(t)} className={`rounded-full border px-3 py-1 text-sm ${message === t ? "border-brand-600 bg-brand-50 text-brand-800" : "border-slate-200 text-slate-600 hover:bg-slate-50"}`}>
                Template {i + 1}
              </button>
            ))}
          </div>
          <textarea className="input min-h-[90px]" maxLength={500} value={message} onChange={(e) => setMessage(e.target.value)} />
          <p className="text-xs text-slate-500">{"{first}"} becomes each volunteer&apos;s first name.</p>
          <button type="button" className="btn-primary" disabled={busy || picked.length === 0 || !message.trim()} onClick={send}>
            {busy ? "Sending…" : `Send to ${picked.length} volunteer${picked.length === 1 ? "" : "s"}`}
          </button>
          {msg && <p role="status" className="text-sm text-brand-700">{msg}</p>}
        </section>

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

        {done.length > 0 && (
          <section className="mt-6">
            <h2 className="font-semibold text-slate-900">Already thanked ({done.length})</h2>
            <ul className="mt-2 space-y-1 text-sm text-slate-600">
              {done.map((i) => <li key={i.id}>✓ {i.volunteer} · {i.shift}, {new Date(i.date).toLocaleDateString(undefined, { timeZone: "UTC" })}</li>)}
            </ul>
          </section>
        )}
      </main>
    </div>
  );
}
