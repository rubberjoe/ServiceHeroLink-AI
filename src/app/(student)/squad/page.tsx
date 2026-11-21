"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Navbar } from "@/components/Navbar";
import { AiBadge } from "@/components/AiBadge";
import { Users, Link2, X, CalendarCheck } from "lucide-react";

type Member = { id: string; firstName: string; isMe: boolean };
type Match = {
  id: string; title: string; organization: string; city: string | null; isRemote: boolean; spotsLeft: number;
  groupScore: number; sharedDays: string[]; scores: { firstName: string; isMe: boolean; score: number }[];
};
type Data = { me: { code: string; link: string }; members: Member[]; invalid: string[]; matches: Match[] };

const KEY = "vm_squad";
const COLORS = ["bg-brand-600", "bg-sky-600", "bg-violet-600", "bg-rose-600", "bg-amber-600", "bg-teal-600"];
const loadCodes = (): string[] => { try { const v = JSON.parse(localStorage.getItem(KEY) || "[]"); return Array.isArray(v) ? v : []; } catch { return []; } };
const saveCodes = (c: string[]) => { try { localStorage.setItem(KEY, JSON.stringify(c)); } catch {} };

export default function SquadPage() {
  const [codes, setCodes] = useState<string[] | null>(null);
  const [data, setData] = useState<Data | null>(null);
  const [input, setInput] = useState("");
  const [copied, setCopied] = useState(false);
  const [loading, setLoading] = useState(true);
  const [signedOut, setSignedOut] = useState(false);

  // Pick up ?join=CODE from a friend's link, then remember the squad on this device
  useEffect(() => {
    const join = new URLSearchParams(window.location.search).get("join");
    let c = loadCodes();
    if (join && !c.includes(join)) { c = [...c, join].slice(-5); saveCodes(c); }
    if (join) window.history.replaceState(null, "", "/squad");
    setCodes(c);
  }, []);

  useEffect(() => {
    if (codes === null) return;
    setLoading(true);
    fetch(`/api/squad?codes=${encodeURIComponent(codes.join(","))}`)
      .then((r) => { if (r.status === 401) setSignedOut(true); return r.json(); })
      .then((d: Data) => {
        if (!d.members) return;
        setData(d);
        // Forget codes that turned out to be bad so they don't keep showing errors
        if (d.invalid?.length) { const ok = codes.filter((c) => !d.invalid.includes(c)); saveCodes(ok); }
      })
      .finally(() => setLoading(false));
  }, [codes]);

  function add() {
    const v = input.trim();
    if (!v || !codes) return;
    const code = /join=([\w-]+)/.exec(v)?.[1] ?? v;
    if (code === data?.me.code) { setInput(""); return; }
    const next = Array.from(new Set([...codes, code])).slice(-5);
    saveCodes(next);
    setCodes(next);
    setInput("");
  }
  function remove(id: string) {
    if (!codes) return;
    const next = codes.filter((c) => !c.startsWith(id + "-"));
    saveCodes(next);
    setCodes(next);
  }
  async function copy() {
    if (!data) return;
    try {
      if (navigator.share) await navigator.share({ title: "Join my volunteer squad", text: "Let's find somewhere to volunteer together!", url: data.me.link });
      else { await navigator.clipboard.writeText(data.me.link); setCopied(true); setTimeout(() => setCopied(false), 2000); }
    } catch {}
  }

  const members = data?.members ?? [];
  return (
    <div className="min-h-screen">
      <Navbar />
      <main className="mx-auto max-w-4xl px-4 py-8 sm:px-6">
        <div className="flex items-center gap-3">
          <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-100 text-brand-700"><Users className="h-6 w-6" aria-hidden="true" /></span>
          <div>
            <AiBadge label="AI group matching" className="mb-2" />
            <h1 className="text-2xl font-bold text-slate-900 sm:text-3xl">Squad match</h1>
            <p className="text-slate-600">Volunteer with friends. We find opportunities that fit everyone&apos;s interests, ages and schedules.</p>
          </div>
        </div>

        <section className="mt-6 grid gap-4 md:grid-cols-2">
          <div className="rounded-2xl border border-slate-200 bg-white p-5">
            <h2 className="font-semibold text-slate-900">1. Send friends your squad link</h2>
            <p className="mt-1 text-sm text-slate-500">They open it while signed in, and you&apos;re added to their squad. They need a student account.</p>
            <button onClick={copy} disabled={!data} className="btn-primary mt-3 inline-flex items-center gap-2"><Link2 className="h-4 w-4" /> {copied ? "Link copied!" : "Share my link"}</button>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-5">
            <h2 className="font-semibold text-slate-900">2. Or paste a friend&apos;s link</h2>
            <form className="mt-3 flex gap-2" onSubmit={(e) => { e.preventDefault(); add(); }}>
              <input className="input min-w-0 flex-1" placeholder="Paste their squad link or code" value={input} onChange={(e) => setInput(e.target.value)} aria-label="Friend's squad link or code" />
              <button className="btn-secondary" disabled={!input.trim()}>Add</button>
            </form>
            {data?.invalid && data.invalid.length > 0 && <p role="alert" className="mt-2 text-sm text-red-700">That link didn&apos;t work. Ask your friend to share it again.</p>}
          </div>
        </section>

        <section className="mt-6">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-500">Your squad</h2>
          <ul className="mt-2 flex flex-wrap gap-2">
            {members.map((m, i) => (
              <li key={m.id} className="fade-up flex items-center gap-2 rounded-full border border-slate-200 bg-white py-1 pl-1 pr-3 text-sm">
                <span className={`flex h-7 w-7 items-center justify-center rounded-full text-xs font-bold text-white ${COLORS[i % COLORS.length]}`}>{m.firstName.charAt(0)}</span>
                {m.isMe ? "You" : m.firstName}
                {!m.isMe && <button onClick={() => remove(m.id)} aria-label={`Remove ${m.firstName}`} className="text-slate-400 hover:text-slate-700"><X className="h-3.5 w-3.5" /></button>}
              </li>
            ))}
          </ul>
        </section>

        <section className="mt-8">
          {signedOut ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-slate-600">
              <p>Sign in with a student account to build your squad. If a friend sent you a link, we&apos;ll remember it.</p>
              <Link href="/login?callbackUrl=/squad" className="btn-primary mt-4 inline-block">Sign in</Link>
            </div>
          ) : loading ? (
            <div className="space-y-3"><div className="skeleton h-28" /><div className="skeleton h-28" /></div>
          ) : members.length < 2 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-slate-600">
              <p className="text-3xl">👯</p>
              <p className="mt-2">Add at least one friend to see opportunities you can do together.</p>
            </div>
          ) : data!.matches.length === 0 ? (
            <p className="rounded-2xl border border-slate-200 bg-white p-6 text-center text-slate-600">No opportunity has room for all {members.length} of you right now. Try a smaller squad.</p>
          ) : (
            <>
              <h2 className="text-lg font-semibold text-slate-900">Best picks for all {members.length} of you</h2>
              <ul className="stagger mt-3 space-y-3">
                {data!.matches.map((m) => (
                  <li key={m.id}>
                    <Link href={`/opportunities/${m.id}`} className="card block p-4 transition duration-200 hover:-translate-y-0.5 hover:shadow-md">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className="font-semibold text-slate-900">{m.title}</p>
                          <p className="text-sm text-slate-500">{m.organization} · {m.isRemote ? "Remote" : m.city} · {m.spotsLeft} spots left</p>
                        </div>
                        <span className="shrink-0 rounded-full bg-brand-100 px-3 py-1 text-sm font-bold text-brand-800">{m.groupScore}% squad fit</span>
                      </div>
                      <div className="mt-3 grid gap-1.5 sm:grid-cols-2">
                        {m.scores.map((s, i) => (
                          <div key={i} className="flex items-center gap-2 text-xs text-slate-600">
                            <span className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[10px] font-bold text-white ${COLORS[i % COLORS.length]}`}>{s.firstName.charAt(0)}</span>
                            <span className="w-14 shrink-0 truncate">{s.isMe ? "You" : s.firstName}</span>
                            <span className="h-2 flex-1 overflow-hidden rounded-full bg-slate-100">
                              <span className={`block h-full rounded-full ${COLORS[i % COLORS.length]}`} style={{ width: `${s.score}%` }} />
                            </span>
                            <span className="w-8 text-right tabular-nums">{s.score}%</span>
                          </div>
                        ))}
                      </div>
                      {m.sharedDays.length > 0 && (
                        <p className="mt-3 flex items-center gap-1.5 text-sm font-medium text-brand-700">
                          <CalendarCheck className="h-4 w-4" aria-hidden="true" /> Everyone&apos;s free: {m.sharedDays.join(", ")}
                        </p>
                      )}
                    </Link>
                  </li>
                ))}
              </ul>
            </>
          )}
        </section>
      </main>
    </div>
  );
}
