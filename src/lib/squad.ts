import { createHmac, timingSafeEqual } from "crypto";

/**
 * A squad code lets a friend add you to their group without knowing your email.
 * It is your profile id plus a short signature, so codes can't be guessed or made up.
 */
function sig(profileId: string) {
  const secret = process.env.NEXTAUTH_SECRET;
  if (!secret) throw new Error("NEXTAUTH_SECRET is not set");
  return createHmac("sha256", `squad:${secret}`).update(profileId).digest("hex").slice(0, 10);
}

export const squadCode = (profileId: string) => `${profileId}-${sig(profileId)}`;

export function parseSquadCode(raw: string): string | null {
  // Accept a bare code or a full link like https://…/squad?join=CODE
  const code = (/join=([\w-]+)/.exec(raw)?.[1] ?? raw).trim();
  const i = code.lastIndexOf("-"); // signature is hex, so the last dash is the separator
  if (i <= 0) return null;
  const id = code.slice(0, i);
  const a = Buffer.from(code.slice(i + 1));
  const b = Buffer.from(sig(id));
  return a.length === b.length && timingSafeEqual(a, b) ? id : null;
}
