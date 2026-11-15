import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { allowAiCall, speechChain, transcribeAudio } from "@/lib/ai";

export const dynamic = "force-dynamic";

// About 30 seconds of 16 kHz mono 16-bit WAV, base64-encoded, plus headroom
const MAX_BASE64 = 1_400_000;

/** Whether the server can transcribe speech (otherwise the page uses the browser's own). */
export async function GET() {
  return NextResponse.json({ server: speechChain().length > 0 });
}

/**
 * Speech to text for any signed-in user: { audio: base64 WAV, language: "en" | "es" } → { text }.
 * The recording isn't stored; only an AI-usage line (no audio, no text) is logged.
 */
export async function POST(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) return NextResponse.json({ error: "Sign in to use voice input." }, { status: 401 });
  if (!speechChain().length) return NextResponse.json({ error: "Voice input isn't turned on.", noServer: true }, { status: 503 });
  if (!allowAiCall(`voice:${session.user.id}`, 10, 150)) {
    return NextResponse.json({ error: "That's a lot of recordings. Please type for a few minutes." }, { status: 429 });
  }
  const b = await req.json().catch(() => ({}));
  const audio = typeof b.audio === "string" ? b.audio : "";
  if (!audio || audio.length > MAX_BASE64 || !/^[A-Za-z0-9+/=]+$/.test(audio)) {
    return NextResponse.json({ error: "Keep recordings under 30 seconds." }, { status: 400 });
  }
  // A real WAV file starts with "RIFF....WAVE"
  const head = Buffer.from(audio.slice(0, 16), "base64").toString("latin1");
  if (!head.startsWith("RIFF") || !head.includes("WAVE")) return NextResponse.json({ error: "That recording couldn't be read." }, { status: 400 });
  try {
    const { text, meta } = await transcribeAudio(audio, b.language === "es" ? "es" : "en");
    return NextResponse.json({ text: text.slice(0, 1000), provider: meta.provider, usedBackup: meta.fallback });
  } catch (err) {
    console.error("Transcription failed:", err instanceof Error ? err.message.slice(0, 300) : err);
    return NextResponse.json({ error: "Couldn't turn that into text. Try again or type it." }, { status: 502 });
  }
}
