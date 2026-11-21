"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useSession } from "next-auth/react";
import { Navbar } from "@/components/Navbar";
import { AiBadge } from "@/components/AiBadge";
import { Confetti } from "@/components/Confetti";
import { MatchRadar } from "@/components/MatchRadar";
import { HelpNow } from "@/components/HelpNow";
import { useT } from "@/lib/i18n";

type Opp = {
  id: string; title: string; city: string; description?: string | null; matchScore?: number | null;
  matchReasons?: string[]; matchBreakdown?: { label: string; earned: number; weight: number }[]; organization?: { name: string };
};

const SKIP_KEY = "vm_skipped";

export default function Discover() {
  const { data } = useSession();
  const { t } = useT();
  const [opps, setOpps] = useState<Opp[] | null>(null);
  const [i, setI] = useState(0);
  const [done, setDone] = useState({ joined: 0, saved: 0 });
  const [note, setNote] = useState("");
  const [party, setParty] = useState(false);
  const [dx, setDx] = useState(0);
  const [dragging, setDragging] = useState(false);
  const startX = useRef(0);
  const captured = useRef(false);

  useEffect(() => {
    let skipped: string[] = [];
    try { skipped = JSON.parse(localStorage.getItem(SKIP_KEY) || "[]"); } catch {}
    // discover=1: the server hides what you skipped or applied to and ranks by match + what you've liked
    fetch("/api/opportunities?discover=1")
      .then((r) => r.json())
      .then((d) => {
        const list: Opp[] = Array.isArray(d) ? d : d.opportunities || [];
        setOpps(list.filter((o) => !skipped.includes(o.id)));
      })
      .catch(() => setOpps([]));
  }, []);

  const hour = new Date().getHours();
  const hello = t(hour < 12 ? "hello_m" : hour < 18 ? "hello_a" : "hello_e");
  const first = data?.user?.name?.split(" ")[0];
  const cur = opps?.[i];

  function next(message: string) {
    setNote(message);
    setI((n) => n + 1);
  }

  async function join() {
    if (!cur) return;
    const r = await fetch("/api/applications", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ opportunityId: cur.id, message: "Hi! I'd love to help out." }) });
    const d = await r.json().catch(() => ({}));
    if (r.ok || d.error === "Already applied") {
      if (r.ok) { setDone((x) => ({ ...x, joined: x.joined + 1 })); setParty(true); }
      next(r.ok ? t("msg_joined", { org: cur.organization?.name ?? "—" }) : t("msg_already"));
    } else {
      setNote(d.error || t("msg_err"));
    }
  }
  async function save() {
    if (!cur) return;
    await fetch("/api/saved", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ opportunityId: cur.id }) });
    setDone((x) => ({ ...x, saved: x.saved + 1 }));
    next(t("msg_saved"));
  }
  function skip() {
    if (!cur) return;
    if (data?.user?.studentProfileId) {
      fetch("/api/discover/skip", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ opportunityId: cur.id }) }).catch(() => {});
    } else {
      try {
        const s: string[] = JSON.parse(localStorage.getItem(SKIP_KEY) || "[]");
        localStorage.setItem(SKIP_KEY, JSON.stringify(s.concat(cur.id).slice(-200)));
      } catch {}
    }
    next(t("msg_skip"));
  }

  function fly(to: number, action: () => void) {
    setDx(to);
    setTimeout(() => { action(); setDx(0); }, 220);
  }
  function onDown(e: React.PointerEvent<HTMLElement>) {
    startX.current = e.clientX;
    captured.current = false;
    setDragging(true);
  }
  function onMove(e: React.PointerEvent<HTMLElement>) {
    if (!dragging) return;
    const d = e.clientX - startX.current;
    if (!captured.current && Math.abs(d) > 6) {
      e.currentTarget.setPointerCapture(e.pointerId); // only once it is clearly a swipe, so taps on links still work
      captured.current = true;
    }
    if (captured.current) setDx(d);
  }
  function onUp() {
    setDragging(false);
    if (!captured.current) return;
    if (dx > 110) fly(600, join);
    else if (dx < -110) fly(-600, skip);
    else setDx(0);
  }

  return (
    <div className="min-h-screen">
      {party && <Confetti onDone={() => setParty(false)} />}
      <Navbar />
      <main className="mx-auto max-w-md px-4 py-8">
        <AiBadge label="AI learns your taste" className="mb-2" />
        <h1 className="text-2xl font-bold text-slate-900">{hello}{first ? `, ${first}` : ""} 👋</h1>
        <p className="mt-1 text-slate-600">{t("discover_sub")}</p>
        <HelpNow />

        {opps === null ? (
          <div className="skeleton mt-6 h-72 w-full" />
        ) : cur ? (
          <>
            <p className="mt-4 text-sm text-slate-500">{t("count", { n: i + 1, total: opps.length })}</p>
            <div key={cur.id} className="fade-up mt-2">
            <article
              onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp}
              style={{ transform: `translateX(${dx}px) rotate(${dx / 18}deg)`, transition: dragging ? "none" : "transform 0.25s ease", touchAction: "pan-y" }}
              className="relative cursor-grab select-none rounded-2xl border border-slate-200 bg-white p-5 shadow-sm active:cursor-grabbing"
            >
              <span style={{ opacity: Math.min(1, Math.max(0, dx) / 110) }} className="pointer-events-none absolute left-4 top-4 -rotate-12 rounded border-2 border-brand-600 px-2 py-1 text-sm font-bold text-brand-700">{t("stamp_in")}</span>
              <span style={{ opacity: Math.min(1, Math.max(0, -dx) / 110) }} className="pointer-events-none absolute right-4 top-4 rotate-12 rounded border-2 border-slate-400 px-2 py-1 text-sm font-bold text-slate-500">{t("stamp_out")}</span>
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="text-lg font-semibold text-slate-900">{cur.title}</h2>
                  <p className="text-sm text-slate-500">{cur.organization?.name} · {cur.city}</p>
                </div>
                {cur.matchScore != null && (
                  <span className="rounded-full bg-brand-100 px-3 py-1 text-sm font-bold text-brand-800">{Math.round(cur.matchScore)}%</span>
                )}
              </div>
              {cur.matchReasons && cur.matchReasons.length > 0 && (
                <ul className="mt-3 space-y-1 text-sm text-slate-700">
                  {cur.matchReasons.slice(0, 4).map((r) => <li key={r}>✓ {r}</li>)}
                </ul>
              )}
              {cur.matchBreakdown && cur.matchBreakdown.some((b) => b.weight > 0) && (
                <div className="mt-3 flex flex-col items-center" aria-label="How this match was built">
                  <p className="self-start text-xs font-semibold uppercase tracking-wide text-slate-400">{t("why_fits")}</p>
                  <MatchRadar breakdown={cur.matchBreakdown} size={210} />
                </div>
              )}
              {cur.description && <p className="mt-3 line-clamp-3 text-sm text-slate-600">{cur.description}</p>}
              <Link href={`/opportunities/${cur.id}`} className="mt-2 inline-block text-sm font-medium text-brand-700 underline">{t("more_details")}</Link>
            </article>
            </div>
            <p className="mt-3 text-center text-xs text-slate-400">{t("swipe_hint")}</p>
            <div className="mt-2 grid grid-cols-3 gap-2">
              <button onClick={skip} className="btn-secondary py-3">{t("not_for_me")}</button>
              <button onClick={save} className="btn-secondary py-3">{t("save")}</button>
              <button onClick={join} className="btn-primary py-3">{t("im_in")}</button>
            </div>
            {note && <p role="status" className="mt-3 text-center text-sm text-slate-600">{note}</p>}
          </>
        ) : (
          <div className="fade-up mt-8 rounded-2xl border border-slate-200 bg-white p-6 text-center">
            <p className="text-3xl">🎉</p>
            <h2 className="mt-2 text-lg font-semibold text-slate-900">{t("caught_up")}</h2>
            <p className="mt-1 text-slate-600">
              {done.joined > 0 ? t("joined_summary", { j: done.joined, s: done.saved }) : ""}{t("caught_sub")}
            </p>
            <div className="mt-4 flex justify-center gap-2">
              <Link href="/opportunities?view=map" className="btn-primary">{t("open_map")}</Link>
              <Link href="/opportunities" className="btn-secondary">{t("see_all")}</Link>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
