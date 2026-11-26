"use client";

import { useState } from "react";
import Link from "next/link";
import { useSession } from "next-auth/react";
import { ArrowRight, Mic } from "lucide-react";
import { VoiceButton } from "@/components/VoiceButton";

/**
 * "Try it": say something and see the text. Signed-in users get our AI speech-to-text;
 * signed-out visitors use the browser's own speech recognition (nothing goes to our server).
 */
export function VoiceDemo({ dark = false }: { dark?: boolean }) {
  const { data: session, status } = useSession();
  const [heard, setHeard] = useState("");
  const [mode, setMode] = useState<"server" | "browser" | "none" | null>(null);
  const isStudent = !!session?.user?.studentProfileId;
  const muted = dark ? "text-violet-100/80" : "text-slate-500";

  if (status === "loading") return <div className="h-28" aria-hidden="true" />;
  return (
    <div className="flex flex-col items-center text-center">
      <VoiceButton variant="big" label="Tap and say something" allowServer={!!session} onMode={setMode} onText={setHeard} />
      {mode === "none" && (
        <p className={`text-sm ${muted}`}>
          <Mic className="mr-1 inline h-4 w-4" aria-hidden="true" />
          {session ? "Voice input needs a browser with microphone support." : "Sign in to use our AI speech-to-text, or open this page in Chrome, Edge or Safari to try it now."}
        </p>
      )}
      <div className={`mt-4 min-h-[3.5rem] w-full max-w-md rounded-xl px-4 py-3 text-left ${dark ? "bg-white/10 text-white" : "bg-white text-slate-800 ring-1 ring-violet-100"}`} aria-live="polite">
        <p className={`text-xs font-medium uppercase tracking-wide ${muted}`}>What the AI heard</p>
        <p className="mt-1">{heard || <span className={muted}>Your words will show up here.</span>}</p>
      </div>
      {heard && (
        <Link
          href={isStudent ? `/hero?q=${encodeURIComponent(heard)}` : "/register"}
          className={`mt-3 inline-flex items-center gap-1 text-sm font-semibold underline ${dark ? "text-white" : "text-violet-700"}`}
        >
          {isStudent ? "Ask ServiceHero AI this" : "Sign up to ask ServiceHero AI by voice"} <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Link>
      )}
      <p className={`mt-3 max-w-md text-xs ${muted}`}>
        {mode === "server"
          ? "Speech-to-text by our AI (Gemini, with OpenAI as backup). English or Spanish. The recording is turned into text and never saved."
          : mode === "browser"
            ? "Signed out, this demo uses your browser's built-in speech recognition. Signed in, the site uses AI speech-to-text. Recordings are never saved by ServiceHeroLink."
            : "English or Spanish. Recordings are never saved."}
      </p>
    </div>
  );
}
