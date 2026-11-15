"use client";

import { useEffect, useState } from "react";

const COLORS = ["#16a34a", "#4ade80", "#f59e0b", "#3b82f6", "#ec4899"];

/** A short burst of confetti. Decorative only; disappears after a few seconds. */
export function Confetti({ onDone }: { onDone?: () => void }) {
  const [bits] = useState(() =>
    Array.from({ length: 48 }, (_, i) => ({
      left: Math.random() * 100,
      delay: Math.random() * 0.8,
      dur: 2 + Math.random() * 1.8,
      size: 6 + Math.random() * 6,
      color: COLORS[i % COLORS.length],
    }))
  );
  useEffect(() => {
    const t = setTimeout(() => onDone?.(), 4500);
    return () => clearTimeout(t);
  }, [onDone]);
  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-[60] overflow-hidden print:hidden">
      {bits.map((b, i) => (
        <span key={i} className="absolute top-0 block rounded-sm"
          style={{ left: `${b.left}%`, width: b.size, height: b.size * 0.6, background: b.color, animation: `confetti-fall ${b.dur}s ease-in ${b.delay}s both` }} />
      ))}
    </div>
  );
}
