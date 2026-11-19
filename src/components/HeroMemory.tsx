"use client";

import { useEffect, useState } from "react";
import { Brain, Trash2, X } from "lucide-react";

type State = { on: boolean; items: { id: string; fact: string; createdAt: string }[] };

/** The student's control over what ServiceHero AI remembers: on/off, see everything, forget. */
export function HeroMemory({ refreshKey }: { refreshKey: number }) {
  const [open, setOpen] = useState(false);
  const [s, setS] = useState<State | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    fetch("/api/hero/memory")
      .then((r) => (r.ok ? r.json() : null))
      .then(setS)
      .catch(() => {});
  }, [refreshKey]);

  async function call(method: "PUT" | "DELETE", arg: { on?: boolean; id?: string }) {
    setBusy(true);
    const r = await fetch(method === "DELETE" ? `/api/hero/memory?id=${encodeURIComponent(arg.id!)}` : "/api/hero/memory", {
      method,
      headers: { "Content-Type": "application/json" },
      body: method === "PUT" ? JSON.stringify({ on: arg.on }) : undefined,
    });
    if (r.ok) setS(await r.json());
    setBusy(false);
  }

  if (!s) return null;
  return (
    <div className="relative">
      <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 py-1 text-xs text-slate-700 hover:bg-slate-50">
        <Brain className="h-3.5 w-3.5" aria-hidden="true" />
        {s.on ? `Memory on (${s.items.length})` : "Memory off"}
      </button>
      {open && (
        <div className="absolute right-0 z-20 mt-2 w-80 rounded-xl border border-slate-200 bg-white p-4 text-sm shadow-lg">
          <div className="flex items-start justify-between gap-2">
            <p className="font-semibold text-slate-900">What ServiceHero AI remembers</p>
            <button type="button" onClick={() => setOpen(false)} aria-label="Close" className="text-slate-400 hover:text-slate-600">
              <X className="h-4 w-4" />
            </button>
          </div>
          <label className="mt-3 flex items-start gap-2">
            <input type="checkbox" className="mt-0.5" checked={s.on} disabled={busy} onChange={(e) => call("PUT", { on: e.target.checked })} />
            <span className="text-slate-700">
              Remember my volunteering preferences between chats
              <span className="block text-xs text-slate-500">Only short things like &ldquo;prefers weekends&rdquo;. Never contact details or anything personal. Turning this off deletes everything.</span>
            </span>
          </label>
          {s.on && (
            <div className="mt-3">
              {s.items.length === 0 ? (
                <p className="text-xs text-slate-500">Nothing yet. Tell ServiceHero AI what you like, e.g. &ldquo;I prefer Saturday mornings.&rdquo;</p>
              ) : (
                <>
                  <ul className="max-h-48 space-y-1 overflow-y-auto">
                    {s.items.map((m) => (
                      <li key={m.id} className="flex items-start justify-between gap-2 rounded-md bg-slate-50 px-2 py-1.5">
                        <span className="text-slate-700">{m.fact}</span>
                        <button type="button" disabled={busy} onClick={() => call("DELETE", { id: m.id })} aria-label={`Forget: ${m.fact}`} className="shrink-0 text-slate-400 hover:text-rose-600">
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </li>
                    ))}
                  </ul>
                  <button type="button" disabled={busy} onClick={() => call("DELETE", { id: "all" })} className="mt-2 text-xs font-medium text-rose-700 hover:underline">
                    Forget everything
                  </button>
                </>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
