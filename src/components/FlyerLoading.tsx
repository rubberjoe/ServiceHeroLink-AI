"use client";

import { useEffect, useRef, useState } from "react";
import { Check, Loader2 } from "lucide-react";

const STEPS = ["Reading the text", "Finding the dates and times", "Picking the causes", "Filling in your form"];
const ICONS = ["💚", "💛", "🧡", "💜", "⭐"];
const BEST_KEY = "vm_flyer_best";

type Bubble = { id: number; x: number; icon: string; speed: number; popped: boolean };

/**
 * Shown while the AI reads a flyer: the flyer with a scanning line, the steps, and a small
 * "pop the hearts" game so the wait (sometimes a minute on the free AI plan) feels shorter.
 */
export function FlyerLoading({ image, onCancel }: { image: string | null; onCancel: () => void }) {
  const [step, setStep] = useState(0);
  const [seconds, setSeconds] = useState(0);
  const [bubbles, setBubbles] = useState<Bubble[]>([]);
  const [score, setScore] = useState(0);
  const [best, setBest] = useState(0);
  const nextId = useRef(0);
  const reduced = useRef(false);

  useEffect(() => {
    reduced.current = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    try { setBest(Number(localStorage.getItem(BEST_KEY)) || 0); } catch {}
    const tick = setInterval(() => setSeconds((s) => s + 1), 1000);
    const steps = setInterval(() => setStep((s) => Math.min(STEPS.length - 1, s + 1)), 3000);
    // A new heart every ~0.9s; each floats up and leaves on its own
    const spawn = setInterval(() => {
      const id = nextId.current++;
      setBubbles((b) => [...b.slice(-14), { id, x: 6 + Math.random() * 82, icon: ICONS[Math.floor(Math.random() * ICONS.length)], speed: 3.5 + Math.random() * 2.5, popped: false }]);
      setTimeout(() => setBubbles((b) => b.filter((x) => x.id !== id)), 7000);
    }, 900);
    return () => { clearInterval(tick); clearInterval(steps); clearInterval(spawn); };
  }, []);

  function pop(id: number) {
    setBubbles((b) => b.map((x) => (x.id === id ? { ...x, popped: true } : x)));
    setTimeout(() => setBubbles((b) => b.filter((x) => x.id !== id)), 350);
    setScore((s) => {
      const n = s + 1;
      if (n > best) {
        setBest(n);
        try { localStorage.setItem(BEST_KEY, String(n)); } catch {}
      }
      return n;
    });
  }

  return (
    <div role="status" aria-live="polite" className="mt-4 overflow-hidden rounded-xl border border-brand-200 bg-white">
      <style>{`
        @keyframes flyerScan { 0% { top: -10%; } 100% { top: 105%; } }
        @keyframes heartRise { from { transform: translateY(0) scale(1); } to { transform: translateY(-230px) scale(1.15); } }
        @keyframes heartPop { to { transform: scale(2.2); opacity: 0; } }
        .flyer-scan { animation: flyerScan 1.8s ease-in-out infinite alternate; }
        .heart-rise { animation-name: heartRise; animation-timing-function: linear; animation-fill-mode: forwards; }
        .heart-pop { animation: heartPop 0.35s ease-out forwards; }
      `}</style>
      <div className="grid gap-4 p-4 sm:grid-cols-[140px_1fr]">
        <div className="relative mx-auto h-44 w-32 overflow-hidden rounded-lg border border-slate-200 bg-slate-50 shadow-inner sm:mx-0">
          {image ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={image} alt="Your flyer" className="h-full w-full object-cover" />
          ) : (
            <div className="skeleton h-full w-full" />
          )}
          <div className="flyer-scan absolute inset-x-0 h-8 bg-gradient-to-b from-transparent via-brand-400/50 to-transparent" aria-hidden="true" />
          <div className="absolute inset-0 ring-2 ring-inset ring-brand-400/60" aria-hidden="true" />
        </div>

        <div className="min-w-0">
          <p className="font-semibold text-slate-900">Reading your flyer… <span className="font-normal tabular-nums text-slate-500">{seconds}s</span></p>
          <ul className="mt-2 space-y-1 text-sm">
            {STEPS.map((s, i) => (
              <li key={s} className={`flex items-center gap-2 ${i < step ? "text-brand-700" : i === step ? "text-slate-900" : "text-slate-400"}`}>
                {i < step ? <Check className="h-4 w-4" aria-hidden="true" /> : i === step ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : <span className="h-4 w-4 rounded-full border border-slate-300" aria-hidden="true" />}
                {s}
              </li>
            ))}
          </ul>
          {seconds >= 12 && (
            <p className="mt-2 text-xs text-amber-700">
              The AI is busy right now (the free plan only takes a few requests a minute). Hang tight, it&apos;s in line.
            </p>
          )}
          <button type="button" onClick={onCancel} className="mt-2 text-xs text-slate-500 underline hover:text-slate-700">Cancel</button>
        </div>
      </div>

      <div className="border-t border-slate-100 bg-gradient-to-b from-brand-50/60 to-white px-4 pb-3 pt-2">
        <div className="flex items-center justify-between text-xs text-slate-600">
          <span>While you wait: tap the hearts!</span>
          <span className="tabular-nums">Score <strong className="text-brand-700">{score}</strong> · Best {best}</span>
        </div>
        <div className="relative mt-1 h-40 overflow-hidden rounded-lg" aria-label="Pop the hearts game">
          {bubbles.map((b) => (
            <button
              key={b.id}
              type="button"
              aria-label="Pop heart"
              onClick={() => !b.popped && pop(b.id)}
              className={`absolute bottom-0 select-none text-2xl leading-none transition-transform hover:scale-125 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 ${b.popped ? "heart-pop" : reduced.current ? "" : "heart-rise"}`}
              style={{
                left: `${b.x}%`,
                animationDuration: b.popped ? undefined : `${b.speed}s`,
                // Reduced motion: hearts appear in place instead of floating
                bottom: reduced.current && !b.popped ? `${(b.id * 37) % 70}%` : undefined,
              }}
            >
              {b.icon}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
