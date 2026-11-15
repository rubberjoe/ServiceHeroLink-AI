import { NextResponse } from "next/server";
import { CANONICAL_PRODUCTION_URL, getAppHostname, getAppUrl } from "@/lib/app-url";

/**
 * Safe public diagnostic — never returns secrets or full connection strings.
 */
export async function GET() {
  const hostname = getAppHostname();
  const resolved = getAppUrl();
  return NextResponse.json({
    ok: true,
    appHostname: hostname,
    resolvedUrlMatchesCanonical:
      resolved.replace(/\/$/, "") === CANONICAL_PRODUCTION_URL,
    canonicalHostname: new URL(CANONICAL_PRODUCTION_URL).hostname,
    hasNextPublicAppUrl: Boolean(process.env.NEXT_PUBLIC_APP_URL?.trim()),
    hasNextAuthUrl: Boolean(process.env.NEXTAUTH_URL?.trim()),
    hasAppUrl: Boolean(process.env.APP_URL?.trim()),
    hasNextAuthSecret: Boolean(process.env.NEXTAUTH_SECRET?.trim()),
    nodeEnv: process.env.NODE_ENV || "unknown",
  });
}
