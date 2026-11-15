/**
 * This service's public URL on Render (Render sets RENDER_EXTERNAL_URL per service), falling
 * back to the original ServiceHeroLink address.
 */
export const CANONICAL_PRODUCTION_URL = process.env.RENDER_EXTERNAL_URL || "https://volunteermatch-mbnl.onrender.com";

/**
 * True for a URL we must not send people to: another *.onrender.com service name, such as
 * the old "serviceherolink.onrender.com", which returns 404. A custom domain is fine.
 */
export function isStaleAppUrl(url: string): boolean {
  try {
    const host = new URL(url).hostname;
    return host.endsWith(".onrender.com") && host !== new URL(CANONICAL_PRODUCTION_URL).hostname;
  } catch {
    return true;
  }
}

/**
 * Resolve the public application URL.
 *
 * Priority:
 *   1. NEXT_PUBLIC_APP_URL  (preferred; set at BUILD + runtime on Render)
 *   2. APP_URL              (server-only)
 *   3. NEXTAUTH_URL         (must match public site for auth)
 *   4. Production: CANONICAL_PRODUCTION_URL
 *   5. Development: http://localhost:3000
 * A value pointing at another *.onrender.com name is skipped (see isStaleAppUrl).
 */
export function getAppUrl(): string {
  const cleaned = [process.env.NEXT_PUBLIC_APP_URL, process.env.APP_URL, process.env.NEXTAUTH_URL]
    .map((v) => (v ?? "").trim().replace(/\/$/, ""))
    .find((v) => v && !isStaleAppUrl(v));
  if (cleaned) return cleaned;

  if (process.env.NODE_ENV === "production") {
    return CANONICAL_PRODUCTION_URL;
  }

  return "http://localhost:3000";
}

/** Hostname only, for safe diagnostics (no secrets). */
export function getAppHostname(): string | null {
  try {
    return new URL(getAppUrl()).hostname;
  } catch {
    return null;
  }
}
