"use client";

import { useEffect, useState } from "react";
import { Volume2, Square } from "lucide-react";
import { useT } from "@/lib/i18n";

/** Reads text aloud with the browser's own speech (no AI request, nothing sent anywhere). */
export function speak(text: string, lang: string, onEnd?: () => void) {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return false;
  window.speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text.replace(/[*_#>`]/g, "").slice(0, 1500));
  u.lang = lang === "es" ? "es-ES" : "en-US";
  u.rate = 1;
  u.onend = () => onEnd?.();
  u.onerror = () => onEnd?.();
  window.speechSynthesis.speak(u);
  return true;
}

export const canSpeak = () => typeof window !== "undefined" && "speechSynthesis" in window;

/** A small 🔊 button that reads one answer aloud, or stops it. Hidden when the browser can't speak. */
export function SpeakButton({ text }: { text: string }) {
  const { lang } = useT();
  const [ok, setOk] = useState(false);
  const [on, setOn] = useState(false);

  useEffect(() => {
    setOk(canSpeak());
    return () => { if (canSpeak()) window.speechSynthesis.cancel(); };
  }, []);

  if (!ok) return null;
  return (
    <button
      type="button"
      onClick={() => {
        if (on) {
          window.speechSynthesis.cancel();
          setOn(false);
        } else if (speak(text, lang, () => setOn(false))) setOn(true);
      }}
      aria-label={on ? "Stop reading aloud" : "Read this answer aloud"}
      aria-pressed={on}
      className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium text-violet-700 hover:bg-violet-50"
    >
      {on ? <Square className="h-3.5 w-3.5" aria-hidden="true" /> : <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />}
      {on ? "Stop" : "Read aloud"}
    </button>
  );
}
