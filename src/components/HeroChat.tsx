"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Bot, Send, Sparkles, Database, CheckCircle2, Bookmark, Target, Loader2, ShieldCheck } from "lucide-react";
import type { HeroAction, HeroCard, HeroMessage, HeroReply } from "@/lib/hero/types";
import { VoiceButton } from "@/components/VoiceButton";
import { HeroMemory } from "@/components/HeroMemory";
import { SpeakButton, canSpeak, speak } from "@/components/SpeakButton";
import { useT } from "@/lib/i18n";

type Entry = { role: "user"; text: string } | { role: "assistant"; reply: HeroReply } | { role: "error"; text: string };

const STARTERS = [
  "Find me STEM volunteering this weekend",
  "I want to volunteer with animals but have no experience",
  "Find opportunities that help me build leadership skills",
  "What fits my career interests?",
  "Help me reach my volunteer-hour goal",
  "Find opportunities my friends and I can do together",
];

const PROVIDER_NAME: Record<string, string> = { claude: "Claude", gemini: "Gemini", openai: "OpenAI" };

function Card({ c }: { c: HeroCard }) {
  return (
    <Link href={`/opportunities/${c.id}`} className="block rounded-xl border border-slate-200 bg-white p-3 transition hover:border-brand-300 hover:shadow-sm">
      <div className="flex items-start justify-between gap-2">
        <p className="font-medium text-slate-900">{c.title}</p>
        <span className="shrink-0 rounded-full bg-brand-50 px-2 py-0.5 text-xs font-semibold text-brand-800" aria-label={`Match score ${c.score}`}>
          {c.score}
        </span>
      </div>
      <p className="text-xs text-slate-500">{[c.organization, c.city, c.when].filter(Boolean).join(" · ")}</p>
      {c.reasons.length > 0 && <p className="mt-1 text-xs text-slate-600">{c.reasons.join(" · ")}</p>}
    </Link>
  );
}

function ActionButton({ a }: { a: HeroAction }) {
  const [state, setState] = useState<"idle" | "confirm" | "busy" | "done" | "error">("idle");
  const [msg, setMsg] = useState(a.type === "apply" ? a.message : "");
  const [err, setErr] = useState("");
  const label = a.type === "apply" ? `Apply to ${a.title}` : a.type === "save" ? `Save ${a.title}` : `Set a ${a.hours}-hour goal${a.label ? ` (${a.label})` : ""}${a.due ? ` by ${a.due}` : ""}`;
  const Icon = a.type === "apply" ? CheckCircle2 : a.type === "save" ? Bookmark : Target;

  async function run() {
    setState("busy");
    setErr("");
    const req =
      a.type === "apply"
        ? fetch("/api/applications", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ opportunityId: a.opportunityId, message: msg }) })
        : a.type === "save"
          ? fetch("/api/saved", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ opportunityId: a.opportunityId }) })
          : fetch("/api/student/hours", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ hours: a.hours, label: a.label, due: a.due }) });
    const res = await req.catch(() => null);
    const d = res ? await res.json().catch(() => ({})) : {};
    if (res?.ok) setState("done");
    else {
      setErr(d.error || "That didn't work. Try again.");
      setState("error");
    }
  }

  if (state === "done") {
    return (
      <p className="flex items-center gap-1.5 text-sm font-medium text-emerald-700">
        <CheckCircle2 className="h-4 w-4" aria-hidden="true" /> {a.type === "apply" ? "Application sent" : a.type === "save" ? "Saved" : "Goal set"}
      </p>
    );
  }
  if (state === "idle") {
    return (
      <button type="button" onClick={() => setState("confirm")} className="btn-secondary text-sm">
        <Icon className="mr-1.5 h-4 w-4" aria-hidden="true" /> {label}
      </button>
    );
  }
  return (
    <div className="w-full rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm">
      <p className="font-medium text-amber-900">{label}?</p>
      {a.type === "apply" && (
        <>
          <label className="mt-2 block text-xs text-amber-900" htmlFor={`m-${a.opportunityId}`}>
            Message to the organization (ServiceHero AI drafted it, so check and edit it):
          </label>
          <textarea id={`m-${a.opportunityId}`} className="input mt-1 min-h-[80px] text-sm" value={msg} onChange={(e) => setMsg(e.target.value)} maxLength={600} />
        </>
      )}
      {err && <p className="mt-2 text-rose-700">{err}</p>}
      <div className="mt-2 flex gap-2">
        <button type="button" onClick={run} disabled={state === "busy"} className="btn-primary text-sm">
          {state === "busy" ? "Working..." : "Yes, do it"}
        </button>
        <button type="button" onClick={() => setState("idle")} className="btn-secondary text-sm">
          Cancel
        </button>
      </div>
    </div>
  );
}

function Reply({ r, onAsk }: { r: HeroReply; onAsk: (q: string) => void }) {
  return (
    <div className="space-y-3">
      {r.steps.length > 0 && (
        <p className="flex flex-wrap items-center gap-1.5 text-xs text-slate-500">
          <Database className="h-3.5 w-3.5" aria-hidden="true" />
          {r.steps.join(" → ")}
        </p>
      )}
      <div className="rounded-2xl rounded-tl-sm bg-white p-4 shadow-sm ring-1 ring-slate-200">
        <p className="mb-1 flex items-center gap-1 text-xs font-medium text-violet-700">
          <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
          {r.mode === "ai" ? "ServiceHero AI suggestion" : "Quick answer from your data"}
          <span className="ml-auto"><SpeakButton text={r.answer} /></span>
        </p>
        <p className="whitespace-pre-wrap text-slate-800">{r.answer}</p>
      </div>
      {r.cards.length > 0 && (
        <div>
          <p className="mb-1.5 flex items-center gap-1 text-xs font-medium text-brand-800">
            <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" /> From ServiceHeroLink (real, open listings you&apos;re eligible for)
          </p>
          <div className="grid gap-2 sm:grid-cols-2">
            {r.cards.map((c) => (
              <Card key={c.id} c={c} />
            ))}
          </div>
        </div>
      )}
      {r.actions.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {r.actions.map((a, i) => (
            <ActionButton key={i} a={a} />
          ))}
        </div>
      )}
      {r.followUps.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {r.followUps.map((f) => (
            <button key={f} type="button" onClick={() => onAsk(f)} className="rounded-full border border-slate-200 bg-white px-3 py-1 text-xs text-slate-700 hover:bg-slate-50">
              {f}
            </button>
          ))}
        </div>
      )}
      {r.remembered && r.remembered.length > 0 && (
        <p className="text-xs text-violet-700">{`Remembered: ${r.remembered.join("; ")}. You can see or delete this under Memory.`}</p>
      )}
      <p className="text-[11px] text-slate-400">
        {r.mode === "ai"
          ? `Answered by ${PROVIDER_NAME[r.provider ?? ""] ?? "AI"}${r.usedBackup ? " (backup AI)" : ""}. AI can make mistakes; listing details come from the cards above.`
          : "Basic mode: answered by rules, without an AI model."}
      </p>
    </div>
  );
}

export function HeroChat({ aiOn, firstName }: { aiOn: boolean; firstName: string }) {
  const params = useSearchParams();
  const about = params.get("about");
  const [entries, setEntries] = useState<Entry[]>([]);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [memKey, setMemKey] = useState(0);
  // Talk mode: answers are read aloud as they arrive (pairs with the mic button for a spoken conversation)
  const { lang } = useT();
  const [talk, setTalk] = useState(false);
  const [speechOk, setSpeechOk] = useState(false);
  useEffect(() => {
    setSpeechOk(canSpeak());
    try { setTalk(localStorage.getItem("vm_hero_talk") === "1"); } catch {}
  }, []);
  function toggleTalk() {
    const next = !talk;
    setTalk(next);
    try { localStorage.setItem("vm_hero_talk", next ? "1" : "0"); } catch {}
    if (!next && canSpeak()) window.speechSynthesis.cancel();
  }
  const end = useRef<HTMLDivElement>(null);
  const asked = useRef(false);

  useEffect(() => {
    end.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [entries, busy]);

  // Opened from a listing ("Ask ServiceHero AI"): start with a question about it
  useEffect(() => {
    if (about && !asked.current) {
      asked.current = true;
      ask("Tell me about this opportunity. Is it a good fit for me?");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [about]);

  async function ask(q: string) {
    const message = q.trim();
    if (!message || busy) return;
    setText("");
    const history: HeroMessage[] = entries
      .filter((e): e is Exclude<Entry, { role: "error" }> => e.role !== "error")
      .map((e) => (e.role === "user" ? { role: "user", text: e.text } : { role: "assistant", text: e.reply.answer }));
    setEntries((x) => [...x, { role: "user", text: message }]);
    setBusy(true);
    let squadCodes: string[] = [];
    try {
      squadCodes = JSON.parse(localStorage.getItem("vm_squad") || "[]");
    } catch {}
    try {
      const res = await fetch("/api/hero", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message, history, about, squadCodes }),
      });
      const d = await res.json();
      setEntries((x) => [...x, res.ok ? { role: "assistant", reply: d as HeroReply } : { role: "error", text: d.error || "Something went wrong." }]);
      if (talk) speak(res.ok ? (d as HeroReply).answer : d.error || "Something went wrong.", lang);
      if (res.ok && d.remembered?.length) setMemKey((k) => k + 1);
    } catch {
      setEntries((x) => [...x, { role: "error", text: "Couldn't reach ServiceHero AI. Check your connection." }]);
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col px-4 py-6 sm:px-6">
      <header className="mb-4 flex items-center gap-3">
        <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-brand-500 to-violet-500 text-white shadow">
          <Bot className="h-6 w-6" aria-hidden="true" />
        </span>
        <div className="flex-1">
          <h1 className="text-xl font-bold text-slate-900">ServiceHero AI</h1>
          <p className="text-sm text-slate-600">
            {aiOn ? "Your volunteering assistant. It searches real opportunities and your own records." : "Your volunteering assistant (basic mode: answers by rules until the AI is turned on)."}
          </p>
        </div>
        {speechOk && (
          <button
            type="button"
            onClick={toggleTalk}
            aria-pressed={talk}
            title="Read every answer aloud"
            className={`rounded-full border px-3 py-1.5 text-xs font-medium transition ${talk ? "border-violet-500 bg-violet-50 text-violet-800" : "border-slate-200 text-slate-600 hover:bg-slate-50"}`}
          >
            {talk ? "🔊 Talk mode on" : "🔈 Talk mode"}
          </button>
        )}
        <HeroMemory refreshKey={memKey} />
      </header>

      <div className="flex-1 space-y-5" aria-live="polite">
        {entries.length === 0 && (
          <div className="rounded-2xl bg-gradient-to-br from-brand-50 to-violet-50 p-5">
            <p className="font-medium text-slate-900">Hi{firstName ? ` ${firstName}` : ""}! What can I help you find?</p>
            <p className="mt-1 text-sm text-slate-600">I only use real listings and your own records. I&apos;ll never apply or change anything without asking you first.</p>
            <div className="mt-4 flex flex-wrap gap-2">
              {STARTERS.map((s) => (
                <button key={s} type="button" onClick={() => ask(s)} className="rounded-full border border-slate-200 bg-white px-3 py-1.5 text-sm text-slate-700 hover:border-brand-300">
                  {s}
                </button>
              ))}
            </div>
          </div>
        )}
        {entries.map((e, i) =>
          e.role === "user" ? (
            <div key={i} className="flex justify-end">
              <p className="max-w-[85%] rounded-2xl rounded-tr-sm bg-brand-600 px-4 py-2.5 text-white">{e.text}</p>
            </div>
          ) : e.role === "assistant" ? (
            <Reply key={i} r={e.reply} onAsk={ask} />
          ) : (
            <p key={i} className="rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-800">
              {e.text}
            </p>
          )
        )}
        {busy && (
          <p className="flex items-center gap-2 text-sm text-slate-500">
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> ServiceHero AI is looking that up...
          </p>
        )}
        <div ref={end} />
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          ask(text);
        }}
        className="sticky bottom-0 mt-4 flex items-end gap-2 border-t border-slate-100 bg-white/90 py-3 backdrop-blur"
      >
        <label htmlFor="hero-input" className="sr-only">
          Ask ServiceHero AI
        </label>
        <textarea
          id="hero-input"
          rows={1}
          className="input min-h-[44px] flex-1 resize-none"
          placeholder="Ask about opportunities, your hours, or a career..."
          value={text}
          maxLength={600}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              ask(text);
            }
          }}
        />
        <VoiceButton onText={(t) => setText((cur) => (cur ? `${cur} ${t}` : t))} disabled={busy} />
        <button type="submit" disabled={busy || !text.trim()} className="ai-btn h-11 px-4" aria-label="Send">
          <Send className="h-4 w-4" aria-hidden="true" />
        </button>
      </form>
    </main>
  );
}
