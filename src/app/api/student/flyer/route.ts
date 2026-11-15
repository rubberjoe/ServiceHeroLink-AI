import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { aiEnabled } from "@/lib/ai";
import { readFlyer } from "@/lib/flyer";
import { createHash } from "crypto";

// Same photo again (a retry): reuse the answer instead of another AI request. Newest 50, a few hours.
const cache = new Map<string, { at: number; result: unknown }>();
const CACHE_MS = 6 * 3600000;

// A student's photo of a flyer they found → the details on it. Nothing is saved here.
export async function POST(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.studentProfileId) return NextResponse.json({ error: "Students only" }, { status: 401 });
  if (!aiEnabled()) {
    return NextResponse.json({ error: "Reading photos needs the AI, which isn't turned on yet. Type the details in instead.", noAi: true }, { status: 503 });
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
    console.error("Student flyer reading failed:", err);
    return NextResponse.json({ error: "Something went wrong reading that flyer. Try again, or type the details in." }, { status: 500 });
  }
}
