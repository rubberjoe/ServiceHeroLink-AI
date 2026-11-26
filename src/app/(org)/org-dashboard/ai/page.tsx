"use client";

import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { VoiceButton } from "@/components/VoiceButton";
import { Navbar } from "@/components/Navbar";
import { AiBadge } from "@/components/AiBadge";
import { MiniBars } from "@/components/MiniBars";
import { BrainCircuit, AlertTriangle, CheckCircle2, AlertOctagon, Megaphone, FlaskConical, Table2, BarChart3, Send, Loader2, Info } from "lucide-react";

type Prediction = {
  expected: number;
  low: number;
  high: number;
  capacity: number;
  fillPct: number;
  risk: "high" | "medium" | "low";
  shortBy: number;
  byNotice: { days: number; expected: number }[];
  recommendedNoticeDays: number;
};
type EventF = {
  id: string;
  listingId: string | null;
  title: string;
  date: string;
  kind: "shift" | "one-time" | "weekly";
  signedUpSoFar: number | null;
  prediction: Prediction;
  recruitBy: string;
  strategies: string[];
};
type Report = {
  trainedAt: string;
  dataSource: "synthetic" | "real";
  rows: { train: number; validation: number; test: number };
  realEventsAvailable: number;
  chosen: string;
  chosenParams: string;
  candidates: { name: string; params: string; valMAE: number; testMAE: number; testRMSE: number; testR2: number }[];
  interval: { low: number; high: number; testCoverage: number };
  importance: { feature: string; value: number }[];
  realCheck: { n: number; mae: number; rmse: number } | null;
  limitations: string[];
};
type Perf = {
  id: string;
  title: string;
  applications: number;
  accepted: number;
  acceptanceRate: number | null;
  daysToFirstApplicant: number | null;
  fillPct: number | null;
  invitationsSent: number;
  applicationsWithin7DaysOfInvite: number;
};
type Data = { events: EventF[]; report: Report | null; trends: { label: string; applications: number; signups: number; hours: number }[]; performance: Perf[]; verified: boolean };

const RISK = {
  high: { label: "High risk", icon: AlertOctagon, cls: "bg-rose-100 text-rose-800" },
  medium: { label: "Watch", icon: AlertTriangle, cls: "bg-amber-100 text-amber-900" },
  low: { label: "On track", icon: CheckCircle2, cls: "bg-emerald-100 text-emerald-800" },
};
const fmtDate = (d: string) => new Date(`${d}T12:00:00Z`).toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric", timeZone: "UTC" });

function RecruitPanel({ listingId, onClose }: { listingId: string; onClose: () => void }) {
  const [d, setD] = useState<{ eligible: number; strongMatches: number; draft: { message: string; source: string }; lastSent: { createdAt: string; recipients: number } | null; limits: { recipients: number } } | null>(null);
  const [msg, setMsg] = useState("");
  const [state, setState] = useState<"loading" | "ready" | "confirm" | "sending" | "sent" | "error">("loading");
  const [note, setNote] = useState("");
  useEffect(() => {
    fetch(`/api/org/ai/recruit?opportunityId=${listingId}`)
      .then(async (r) => {
        const j = await r.json();
        if (!r.ok) throw new Error(j.error || "Couldn't load.");
        setD(j);
        setMsg(j.draft.message);
        setState("ready");
      })
      .catch((e) => {
        setNote(e.message);
        setState("error");
      });
  }, [listingId]);
  async function send() {
    setState("sending");
    const r = await fetch("/api/org/ai/recruit", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ opportunityId: listingId, body: msg }) });
    const j = await r.json().catch(() => ({}));
    if (r.ok) {
      setNote(`Sent to ${j.sent} matched ${j.sent === 1 ? "student" : "students"}. You won't see who; they'll see it in their notifications.`);
      setState("sent");
    } else {
      setNote(j.error || "Couldn't send.");
      setState("ready");
    }
  }
  const n = Math.min(d?.strongMatches ?? 0, d?.limits.recipients ?? 25);
  return (
    <div className="mt-3 rounded-xl border border-brand-200 bg-brand-50/50 p-4 text-sm">
      {state === "loading" && (
        <p className="flex items-center gap-2 text-slate-600">
          <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> Finding matched students and drafting an invitation...
        </p>
      )}
      {state === "error" && <p className="text-rose-700">{note}</p>}
      {d && state !== "loading" && state !== "error" && (
        <>
          <p className="text-slate-700">
            {`${d.eligible} students are eligible (age, avoid lists); ${d.strongMatches} are strong matches (score 60+) and haven't applied.`}
            <span className="block text-xs text-slate-500">You only see counts. Students&apos; names and profiles are never shared with you.</span>
          </p>
          {d.lastSent && <p className="mt-1 text-xs text-slate-500">{`Last invitation: ${new Date(d.lastSent.createdAt).toLocaleDateString()} to ${d.lastSent.recipients} students.`}</p>}
          <label className="mt-3 block font-medium text-slate-900" htmlFor={`msg-${listingId}`}>
            Invitation {d.draft.source === "ai" ? "(drafted by AI; edit it, it's yours)" : "(template; edit it)"}
          </label>
          <div className="mt-1 flex items-start gap-2">
            <textarea id={`msg-${listingId}`} className="input min-h-[90px] flex-1" maxLength={500} value={msg} onChange={(e) => setMsg(e.target.value)} disabled={state === "sent"} />
            <VoiceButton onText={(t) => setMsg((m) => (m ? `${m} ${t}` : t))} disabled={state === "sent"} />
          </div>
          {note && <p className={`mt-2 ${state === "sent" ? "text-emerald-700" : "text-rose-700"}`}>{note}</p>}
          <div className="mt-2 flex flex-wrap gap-2">
            {state === "ready" && (
              <button type="button" className="btn-primary text-sm" disabled={!n || msg.trim().length < 20} onClick={() => setState("confirm")}>
                <Send className="mr-1.5 h-4 w-4" aria-hidden="true" /> Review and send
              </button>
            )}
            {state === "confirm" && (
              <>
                <span className="self-center font-medium text-amber-900">{`Send this to ${n} students? You can send one invitation per listing each week.`}</span>
                <button type="button" className="btn-primary text-sm" onClick={send}>
                  Yes, send
                </button>
                <button type="button" className="btn-secondary text-sm" onClick={() => setState("ready")}>
                  Not yet
                </button>
              </>
            )}
            {state === "sending" && <span className="text-slate-600">Sending...</span>}
            <button type="button" className="btn-secondary text-sm" onClick={onClose}>
              Close
            </button>
          </div>
        </>
      )}
    </div>
  );
}

function OrgAi() {
  const created = useSearchParams().get("created");
  const [d, setD] = useState<Data | null>(null);
  const [error, setError] = useState("");
  const [open, setOpen] = useState<string | null>(null);
  const [asTable, setAsTable] = useState(false);

  useEffect(() => {
    fetch("/api/org/ai/insights")
      .then(async (r) => {
        const j = await r.json();
        if (!r.ok) throw new Error(j.error || "Couldn't load insights.");
        setD(j);
        // Just posted a listing: open its invitation panel
        const ev = (j as Data).events.find((e) => e.listingId === created);
        if (ev) setOpen(ev.id);
      })
      .catch((e) => setError(e.message));
  }, [created]);

  const r = d?.report;
  const warnings = d?.events.filter((e) => e.prediction.risk === "high") ?? [];
  return (
    <div className="min-h-screen">
      <Navbar />
      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
        <AiBadge label="Machine learning + AI" className="mb-2" />
        <h1 className="flex items-center gap-2 text-2xl font-bold text-slate-900 sm:text-3xl">
          <BrainCircuit className="h-7 w-7 text-brand-600" aria-hidden="true" /> AI Insights
        </h1>
        <p className="mt-1 text-slate-600">Forecasts of how many volunteers will sign up, early warnings for understaffed events, and help recruiting.</p>
        {created && d && (
          <p className="mt-4 rounded-lg bg-brand-50 px-3 py-2 text-sm text-brand-900">
            {d.events.some((e) => e.listingId === created)
              ? "Your listing is posted. Here's its forecast, and the students who match it are ready to invite below."
              : "Your listing is posted. Add a date or weekly days to it to see a forecast here."}
          </p>
        )}

        {error && <p className="mt-6 rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-800">{error}</p>}
        {!d && !error && <div className="card mt-6 h-40 animate-pulse bg-slate-100" aria-busy="true" />}

        {r && (
          <p className={`mt-5 flex gap-2 rounded-lg px-3 py-2 text-sm ${r.dataSource === "synthetic" ? "bg-violet-50 text-violet-900" : "bg-brand-50 text-brand-900"}`}>
            <FlaskConical className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span>
              {r.dataSource === "synthetic"
                ? `Forecasts come from a model trained on SYNTHETIC (made-up but realistic) events, because ServiceHeroLink has ${r.realEventsAvailable} real past events so far. Treat them as estimates until real history builds up; the model retrains weekly and switches to real data automatically.`
                : "Forecasts come from a model trained on real ServiceHeroLink events."}
            </span>
          </p>
        )}

        {d && warnings.length > 0 && (
          <section className="mt-6 rounded-xl border border-rose-200 bg-rose-50 p-4" aria-labelledby="warn">
            <h2 id="warn" className="flex items-center gap-2 font-semibold text-rose-900">
              <AlertOctagon className="h-5 w-5" aria-hidden="true" /> {`${warnings.length} ${warnings.length === 1 ? "event looks" : "events look"} understaffed`}
            </h2>
            <ul className="mt-2 space-y-1 text-sm text-rose-900">
              {warnings.slice(0, 5).map((e) => (
                <li key={e.id}>{`${e.title} (${fmtDate(e.date)}): expect about ${e.prediction.expected} of ${e.prediction.capacity} spots filled, about ${e.prediction.shortBy} short.`}</li>
              ))}
            </ul>
          </section>
        )}

        {d && (
          <section className="mt-8" aria-labelledby="fc">
            <h2 id="fc" className="text-lg font-semibold text-slate-900">Upcoming events</h2>
            {d.events.length === 0 ? (
              <p className="card mt-3 p-6 text-sm text-slate-600">
                No upcoming events to forecast. Add a date or a weekly schedule to a listing, or add shifts on your <Link href="/org-dashboard/schedule" className="font-medium text-brand-700 underline">Schedule</Link>.
              </p>
            ) : (
              <ul className="mt-3 space-y-3">
                {d.events.map((e) => {
                  const R = RISK[e.prediction.risk];
                  const p = e.prediction;
                  return (
                    <li key={e.id} className="card p-4">
                      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                        <div className="min-w-0">
                          <p className="font-semibold text-slate-900">{e.title}</p>
                          <p className="text-sm text-slate-500">
                            {`${fmtDate(e.date)}${e.kind === "weekly" ? " (next weekly date)" : ""} · ${p.capacity} spots`}
                            {e.signedUpSoFar != null && ` · ${e.signedUpSoFar} signed up so far`}
                          </p>
                        </div>
                        <span className={`inline-flex shrink-0 items-center gap-1 self-start rounded-full px-2.5 py-1 text-xs font-medium ${R.cls}`}>
                          <R.icon className="h-3.5 w-3.5" aria-hidden="true" /> {R.label}
                        </span>
                      </div>
                      <div className="mt-3">
                        <div className="flex justify-between text-xs text-slate-600">
                          <span>{`Expected sign-ups: ${p.expected} (likely ${p.low}–${p.high})`}</span>
                          <span>{`${p.fillPct}% of spots`}</span>
                        </div>
                        <div className="relative mt-1 h-2.5 rounded-full bg-slate-100" aria-hidden="true">
                          <div className="absolute h-full rounded-full bg-brand-200" style={{ left: `${(p.low / p.capacity) * 100}%`, width: `${Math.max(1, ((p.high - p.low) / p.capacity) * 100)}%` }} />
                          <div className="absolute top-0 h-full w-1 rounded-full bg-brand-700" style={{ left: `calc(${(p.expected / p.capacity) * 100}% - 2px)` }} />
                        </div>
                      </div>
                      {p.risk !== "low" && (
                        <div className="mt-3 text-sm text-slate-700">
                          <p>{`Start recruiting by ${fmtDate(e.recruitBy)} (${p.recommendedNoticeDays}+ days ahead works best for events like this).`}</p>
                          {e.strategies.length > 0 && (
                            <ul className="mt-1 list-disc pl-5 text-slate-600">
                              {e.strategies.map((s) => (
                                <li key={s}>{s}</li>
                              ))}
                            </ul>
                          )}
                        </div>
                      )}
                      {e.listingId && d.verified && (
                        <div className="mt-3">
                          {open === e.id ? (
                            <RecruitPanel listingId={e.listingId} onClose={() => setOpen(null)} />
                          ) : (
                            <button type="button" className="btn-secondary text-sm" onClick={() => setOpen(e.id)}>
                              <Megaphone className="mr-1.5 h-4 w-4" aria-hidden="true" /> Invite matched students
                            </button>
                          )}
                        </div>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
            {!d.verified && <p className="mt-3 text-sm text-slate-500">AI recruiting (inviting matched students) unlocks when your organization is verified.</p>}
          </section>
        )}

        {d && (
          <section className="mt-10" aria-labelledby="tr">
            <div className="flex items-center justify-between">
              <h2 id="tr" className="text-lg font-semibold text-slate-900">Last 12 months</h2>
              <button type="button" className="inline-flex items-center gap-1 text-sm font-medium text-brand-700 hover:underline" onClick={() => setAsTable(!asTable)}>
                {asTable ? <BarChart3 className="h-4 w-4" aria-hidden="true" /> : <Table2 className="h-4 w-4" aria-hidden="true" />} {asTable ? "Show charts" : "Show as table"}
              </button>
            </div>
            <p className="text-xs text-slate-500">Verified counts from ServiceHeroLink records.</p>
            {asTable ? (
              <div className="mt-3 overflow-x-auto rounded-xl border border-slate-200 bg-white">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-slate-200 text-slate-500">
                    <tr>
                      <th className="p-2">Month</th>
                      <th className="p-2 text-right">Applications</th>
                      <th className="p-2 text-right">Shift sign-ups</th>
                      <th className="p-2 text-right">Verified hours</th>
                    </tr>
                  </thead>
                  <tbody>
                    {d.trends.map((t) => (
                      <tr key={t.label} className="border-b border-slate-100 last:border-0">
                        <td className="p-2">{t.label}</td>
                        <td className="p-2 text-right">{t.applications}</td>
                        <td className="p-2 text-right">{t.signups}</td>
                        <td className="p-2 text-right">{t.hours}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="mt-3 grid gap-3 md:grid-cols-3">
                <MiniBars title="Applications" unit="applications" data={d.trends.map((t) => ({ label: t.label, value: t.applications }))} />
                <MiniBars title="Shift sign-ups" unit="sign-ups" data={d.trends.map((t) => ({ label: t.label, value: t.signups }))} />
                <MiniBars title="Verified hours" unit="hours" data={d.trends.map((t) => ({ label: t.label, value: t.hours }))} />
              </div>
            )}
          </section>
        )}

        {d && d.performance.length > 0 && (
          <section className="mt-10" aria-labelledby="pf">
            <h2 id="pf" className="text-lg font-semibold text-slate-900">Recruitment by listing</h2>
            <div className="mt-3 overflow-x-auto rounded-xl border border-slate-200 bg-white">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-200 text-slate-500">
                  <tr>
                    <th className="p-2">Listing</th>
                    <th className="p-2 text-right">Applications</th>
                    <th className="p-2 text-right">Accepted</th>
                    <th className="p-2 text-right">Days to first</th>
                    <th className="p-2 text-right">Spots filled</th>
                    <th className="p-2 text-right">Invited</th>
                  </tr>
                </thead>
                <tbody>
                  {d.performance.map((p) => (
                    <tr key={p.id} className="border-b border-slate-100 last:border-0">
                      <td className="p-2">{p.title}</td>
                      <td className="p-2 text-right">{p.applications}</td>
                      <td className="p-2 text-right">{p.acceptanceRate == null ? "–" : `${p.accepted} (${p.acceptanceRate}%)`}</td>
                      <td className="p-2 text-right">{p.daysToFirstApplicant ?? "–"}</td>
                      <td className="p-2 text-right">{p.fillPct == null ? "–" : `${p.fillPct}%`}</td>
                      <td className="p-2 text-right">{p.invitationsSent ? `${p.invitationsSent} → ${p.applicationsWithin7DaysOfInvite} applied within 7 days` : "–"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="mt-1 text-xs text-slate-500">Applications after an invitation show timing, not proof the invitation caused them.</p>
          </section>
        )}

        {r && (
          <section className="mt-10 rounded-xl border border-slate-200 bg-white p-5" aria-labelledby="mc">
            <h2 id="mc" className="flex items-center gap-2 text-lg font-semibold text-slate-900">
              <Info className="h-5 w-5 text-slate-500" aria-hidden="true" /> How the forecast works
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              {`We tested ${r.candidates.length} models on events they had never seen (the newest ${r.rows.test}), after choosing on ${r.rows.validation} validation events and training on ${r.rows.train}. The winner was ${r.chosen.toLowerCase()} (${r.chosenParams}). Lower error is better.`}
            </p>
            <div className="mt-3 overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-200 text-slate-500">
                  <tr>
                    <th className="p-2">Model</th>
                    <th className="p-2 text-right">Avg. error (MAE)</th>
                    <th className="p-2 text-right">RMSE</th>
                    <th className="p-2 text-right">R²</th>
                  </tr>
                </thead>
                <tbody>
                  {r.candidates.map((c) => (
                    <tr key={c.name + c.params} className={`border-b border-slate-100 last:border-0 ${c.name === r.chosen && c.params === r.chosenParams ? "font-semibold text-brand-800" : ""}`}>
                      <td className="p-2">
                        {c.name} <span className="text-xs font-normal text-slate-500">{c.params !== "-" ? c.params : ""}</span>
                      </td>
                      <td className="p-2 text-right">{`${c.testMAE} sign-ups`}</td>
                      <td className="p-2 text-right">{c.testRMSE}</td>
                      <td className="p-2 text-right">{c.testR2}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="mt-3 text-sm text-slate-600">{`The "likely" range held the real number for ${Math.round(r.interval.testCoverage * 100)}% of test events (it aims for 80%).`}</p>
            {r.realCheck && <p className="mt-1 text-sm text-slate-600">{`Checked against ${r.realCheck.n} real ServiceHeroLink events: average error ${r.realCheck.mae} sign-ups.`}</p>}
            {r.importance.length > 0 && (
              <>
                <h3 className="mt-4 text-sm font-semibold text-slate-900">What matters most to the forecast</h3>
                <ul className="mt-2 space-y-1.5">
                  {r.importance.map((f) => (
                    <li key={f.feature} className="grid grid-cols-[10rem_1fr_3rem] items-center gap-2 text-xs text-slate-600">
                      <span>{f.feature}</span>
                      <span className="h-2 rounded-full bg-slate-100" aria-hidden="true">
                        <span className="block h-2 rounded-full bg-brand-500" style={{ width: `${(f.value / r.importance[0].value) * 100}%` }} />
                      </span>
                      <span className="text-right">{`+${f.value}`}</span>
                    </li>
                  ))}
                </ul>
                <p className="mt-1 text-xs text-slate-500">How much worse the average error gets when that factor is scrambled. It never uses anything about individual volunteers.</p>
              </>
            )}
            <ul className="mt-4 list-disc space-y-1 pl-5 text-xs text-slate-500">
              {r.limitations.map((l) => (
                <li key={l}>{l}</li>
              ))}
            </ul>
          </section>
        )}
      </main>
    </div>
  );
}

export default function OrgAiPage() {
  return (
    <Suspense fallback={null}>
      <OrgAi />
    </Suspense>
  );
}
