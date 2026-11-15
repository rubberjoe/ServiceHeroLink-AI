import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { aiEnabled } from "@/lib/ai";
import { readFlyer } from "@/lib/flyer";
import { createHash } from "crypto";

// Same image again (a retry, a second listing from one flyer): reuse the answer instead of
// spending another AI request. Kept in memory for a few hours, newest 50 flyers.
const cache = new Map<string, { at: number; result: unknown }>();
const CACHE_MS = 6 * 3600000;

// Reads a flyer photo into listing fields for the organization to review. Nothing is saved here.
export async function POST(req: Request) {
  const session = await getServerSession(authOptions);
  if (session?.user?.role !== "ORGANIZATION" && session?.user?.role !== "ADMIN") {
    return NextResponse.json({ error: "Organizations only" }, { status: 401 });
  }
  if (!aiEnabled()) {
    return NextResponse.json({ error: "Reading flyers needs the AI to be turned on for this site." }, { status: 503 });
  }
  const b = await req.json().catch(() => ({}));
  if (typeof b.image !== "string") return NextResponse.json({ error: "No photo received." }, { status: 400 });
  const key = createHash("sha256").update(b.image).digest("hex");
  const hit = cache.get(key);
  if (hit && Date.now() - hit.at < CACHE_MS) return NextResponse.json(hit.result);
  try {
    const result = await readFlyer(b.image);
    if ("error" in result) return NextResponse.json(result, { status: 400 });
    cache.set(key, { at: Date.now(), result });
    if (cache.size > 50) cache.delete(cache.keys().next().value!);
    return NextResponse.json(result);
  } catch (err) {
    console.error("Flyer reading failed:", err);
    // Organizations only: show the AI's reason (no keys or personal data in it) so problems can be fixed
    const reason = err instanceof Error ? err.message.slice(0, 200) : "unknown";
    return NextResponse.json({ error: `Something went wrong reading that flyer. Try again. (Details: ${reason})` }, { status: 500 });
  }
}
