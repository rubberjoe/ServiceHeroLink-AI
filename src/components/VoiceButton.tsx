"use client";

import { useEffect, useRef, useState } from "react";
import { Mic, Square, Loader2 } from "lucide-react";
import { useT } from "@/lib/i18n";

/**
 * Voice input: tap, speak (up to 30 s), tap again, and the words appear in the text box.
 *
 * With an AI key, the recording is converted to a small WAV file in the browser and turned into
 * text on our server by Gemini (OpenAI as backup). Without one, the browser's own speech
 * recognition is used where the browser has it (Chrome, Edge, Safari). The recording is never
 * saved.
 */

const MAX_SECONDS = 30;
let serverCheck: Promise<boolean> | null = null;

type SR = { lang: string; interimResults: boolean; continuous: boolean; start(): void; stop(): void; onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null; onend: (() => void) | null; onerror: ((e: { error: string }) => void) | null };
const browserRecognizer = (): (new () => SR) | null => {
  if (typeof window === "undefined") return null;
  const w = window as unknown as { SpeechRecognition?: new () => SR; webkitSpeechRecognition?: new () => SR };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
};

/** Mono 16 kHz 16-bit PCM WAV, base64: small, and every speech service accepts it. */
async function toWavBase64(blob: Blob): Promise<string> {
  const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  const ctx = new Ctx();
  const decoded = await ctx.decodeAudioData(await blob.arrayBuffer());
  await ctx.close().catch(() => {});
  const rate = 16000;
  const offline = new OfflineAudioContext(1, Math.ceil(decoded.duration * rate), rate);
  const src = offline.createBufferSource();
  src.buffer = decoded;
  src.connect(offline.destination);
  src.start();
  const pcm = (await offline.startRendering()).getChannelData(0);
  const buf = new ArrayBuffer(44 + pcm.length * 2);
  const v = new DataView(buf);
  const str = (o: number, s: string) => {
    for (let i = 0; i < s.length; i++) v.setUint8(o + i, s.charCodeAt(i));
  };
  str(0, "RIFF");
  v.setUint32(4, 36 + pcm.length * 2, true);
  str(8, "WAVE");
  str(12, "fmt ");
  v.setUint32(16, 16, true);
  v.setUint16(20, 1, true);
  v.setUint16(22, 1, true);
  v.setUint32(24, rate, true);
  v.setUint32(28, rate * 2, true);
  v.setUint16(32, 2, true);
  v.setUint16(34, 16, true);
  str(36, "data");
  v.setUint32(40, pcm.length * 2, true);
  for (let i = 0; i < pcm.length; i++) v.setInt16(44 + i * 2, Math.max(-1, Math.min(1, pcm[i])) * 0x7fff, true);
  const bytes = new Uint8Array(buf);
  let bin = "";
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode.apply(null, Array.from(bytes.subarray(i, i + 0x8000)));
  return btoa(bin);
}

/**
 * `variant="icon"`: a small mic next to a text box (the words go into the box so you can check them).
 * `variant="big"`: a large "tap to talk" button with a label, for places where talking is the main way in.
 */
export function VoiceButton({ onText, disabled, variant = "icon", label, allowServer = true, onMode }: { onText: (text: string) => void; disabled?: boolean; variant?: "icon" | "big"; label?: string; allowServer?: boolean; onMode?: (m: "server" | "browser" | "none") => void }) {
  const { lang } = useT();
  const [mode, setMode] = useState<"server" | "browser" | "none" | null>(null);
  const [state, setState] = useState<"idle" | "recording" | "working">("idle");
  const [secs, setSecs] = useState(0);
  const [err, setErr] = useState("");
  const recorder = useRef<MediaRecorder | null>(null);
  const recog = useRef<SR | null>(null);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);
  // Live sound level while recording (0-1), so you can see the mic is hearing you
  const [level, setLevel] = useState(0);
  const meter = useRef<{ ctx: AudioContext; raf: number } | null>(null);

  function startMeter(stream: MediaStream) {
    try {
      const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const ctx = new Ctx();
      const an = ctx.createAnalyser();
      an.fftSize = 256;
      ctx.createMediaStreamSource(stream).connect(an);
      const data = new Uint8Array(an.frequencyBinCount);
      const tick = () => {
        an.getByteTimeDomainData(data);
        let peak = 0;
        for (let i = 0; i < data.length; i++) peak = Math.max(peak, Math.abs(data[i] - 128));
        setLevel(Math.min(1, peak / 64));
        if (meter.current) meter.current.raf = requestAnimationFrame(tick);
      };
      meter.current = { ctx, raf: requestAnimationFrame(tick) };
    } catch {}
  }
  function stopMeter() {
    if (meter.current) {
      cancelAnimationFrame(meter.current.raf);
      meter.current.ctx.close().catch(() => {});
      meter.current = null;
    }
    setLevel(0);
  }

  useEffect(() => {
    serverCheck ??= fetch("/api/ai/transcribe")
      .then((r) => r.json())
      .then((d) => !!d.server)
      .catch(() => false);
    serverCheck.then((server) => {
      const canRecord = typeof window !== "undefined" && !!navigator.mediaDevices?.getUserMedia && typeof MediaRecorder !== "undefined";
      const m = server && canRecord && allowServer ? "server" : browserRecognizer() ? "browser" : "none";
      setMode(m);
      onMode?.(m);
    });
    return () => {
      if (timer.current) clearInterval(timer.current);
      stopMeter();
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  function stopTimer() {
    if (timer.current) clearInterval(timer.current);
    timer.current = null;
  }

  async function start() {
    setErr("");
    if (mode === "browser") {
      const R = browserRecognizer()!;
      const r = new R();
      r.lang = lang === "es" ? "es-US" : "en-US";
      r.interimResults = false;
      r.continuous = false;
      r.onresult = (e) => {
        const text = Array.from(e.results).map((x) => x[0].transcript).join(" ").trim();
        if (text) onText(text);
      };
      r.onerror = (e) => setErr(e.error === "not-allowed" ? "Allow the microphone to use voice input." : "Didn't catch that. Try again.");
      r.onend = () => {
        stopTimer();
        setState("idle");
      };
      recog.current = r;
      r.start();
      setState("recording");
      setSecs(0);
      timer.current = setInterval(() => setSecs((s) => s + 1), 1000);
      return;
    }
    let stream: MediaStream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch {
      setErr("Allow the microphone to use voice input.");
      return;
    }
    const chunks: Blob[] = [];
    const rec = new MediaRecorder(stream);
    rec.ondataavailable = (e) => e.data.size && chunks.push(e.data);
    rec.onstop = async () => {
      stopMeter();
      stream.getTracks().forEach((t) => t.stop());
      stopTimer();
      setState("working");
      try {
        const audio = await toWavBase64(new Blob(chunks, { type: rec.mimeType }));
        const res = await fetch("/api/ai/transcribe", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ audio, language: lang === "es" ? "es" : "en" }) });
        const d = await res.json().catch(() => ({}));
        if (!res.ok) setErr(d.error || "Couldn't turn that into text.");
        else if (d.text) onText(d.text);
        else setErr("Didn't hear any words. Try again, a little closer to the mic.");
      } catch {
        setErr("Couldn't read that recording. Try again.");
      } finally {
        setState("idle");
      }
    };
    recorder.current = rec;
    startMeter(stream);
    rec.start();
    setState("recording");
    setSecs(0);
    timer.current = setInterval(() => {
      setSecs((s) => {
        if (s + 1 >= MAX_SECONDS && rec.state === "recording") rec.stop();
        return s + 1;
      });
    }, 1000);
  }

  function stop() {
    if (recorder.current?.state === "recording") recorder.current.stop();
    recog.current?.stop();
  }

  if (mode === null || mode === "none") return null;
  const recording = state === "recording";
  const working = state === "working";
  const Icon = working ? Loader2 : recording ? Square : Mic;
  // Five bars that follow the sound level (browser mode has no level, so they pulse)
  const bars = (
    <span className="flex h-4 items-end gap-0.5" aria-hidden="true">
      {[0.5, 0.8, 1, 0.8, 0.5].map((w, i) => (
        <span key={i} className={`w-1 rounded-full bg-rose-500 transition-[height] duration-75 ${mode === "browser" ? "animate-pulse" : ""}`}
          style={{ height: `${mode === "browser" ? 60 : Math.max(15, Math.min(100, level * 100 * w + 15))}%` }} />
      ))}
    </span>
  );
  const errBox = err && (
    <span role="alert" className={`absolute z-10 w-56 rounded-lg bg-slate-900 px-2 py-1 text-xs text-white shadow ${variant === "big" ? "top-full mt-2" : "bottom-12 right-0"}`}>
      {err}
    </span>
  );

  if (variant === "big") {
    const text = working ? "Turning your words into text…" : recording ? `Listening… tap to stop (0:${String(secs).padStart(2, "0")})` : label || "Tap and talk";
    return (
      <span className="relative inline-flex flex-col items-center gap-2">
        <button
          type="button"
          onClick={recording ? stop : start}
          disabled={disabled || working}
          aria-pressed={recording}
          aria-label={recording ? "Stop recording" : label || "Tap and talk"}
          className={`relative inline-flex h-16 w-16 items-center justify-center rounded-full text-white shadow-lg transition ${
            recording ? "bg-rose-600 ring-8 ring-rose-200" : "ai-btn ai-glow p-0 hover:scale-105"
          }`}
        >
          {recording && <span className="absolute inset-0 animate-ping rounded-full bg-rose-400/40" aria-hidden="true" />}
          <Icon className={`relative h-7 w-7 ${working ? "animate-spin" : ""}`} aria-hidden="true" />
        </button>
        <span className="flex items-center gap-2 text-sm font-medium text-slate-700" aria-live="polite">
          {recording && bars}
          {text}
        </span>
        {errBox}
      </span>
    );
  }

  return (
    <span className="relative inline-flex flex-col items-center">
      <button
        type="button"
        onClick={recording ? stop : start}
        disabled={disabled || working}
        aria-pressed={recording}
        aria-label={recording ? "Stop recording" : "Speak instead of typing"}
        title={recording ? "Stop" : "Speak instead of typing (AI speech-to-text)"}
        className={`inline-flex h-11 min-w-[44px] items-center justify-center gap-1.5 rounded-lg border px-2.5 transition ${
          recording ? "border-rose-300 bg-rose-50 text-rose-700" : "border-violet-200 bg-violet-50 text-violet-700 hover:bg-violet-100"
        }`}
      >
        <Icon className={`h-4 w-4 ${working ? "animate-spin" : ""}`} aria-hidden="true" />
        {recording && bars}
      </button>
      {recording && <span className="absolute -top-5 text-[11px] font-medium tabular-nums text-rose-700">{`0:${String(secs).padStart(2, "0")}`}</span>}
      {errBox}
    </span>
  );
}
