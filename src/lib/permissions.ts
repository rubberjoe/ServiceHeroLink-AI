import { getServerSession } from "next-auth";
import { authOptions } from "./auth";
import { prisma } from "./prisma";

export type OrgMemberRole = "OWNER" | "ADMIN" | "EDITOR" | "VIEWER";

export async function requireSession() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return { error: "Unauthorized" as const, status: 401 as const, session: null };
  }
  // Check user not suspended
  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: { id: true, role: true, status: true, email: true, name: true },
  });
  if (!user || user.status === "SUSPENDED" || user.status === "DEACTIVATED") {
    return { error: "Account suspended" as const, status: 403 as const, session: null };
  }
  return { session, user, error: null, status: 200 as const };
}

export async function requireAdmin() {
  const result = await requireSession();
  if (result.error || !result.user) return result;
  if (result.user.role !== "ADMIN") {
    return { error: "Forbidden" as const, status: 403 as const, session: null, user: null };
  }
  return result;
}

/** Get org membership for a user. Never trust client-supplied orgId without this check. */
export async function getOrgMembership(userId: string, organizationId: string) {
  return prisma.organizationMember.findUnique({
    where: {
      organizationId_userId: { organizationId, userId },
    },
  });
}

/** Can manage org profile / verification / members */
export function canManageOrg(role: string | undefined) {
  return role === "OWNER" || role === "ADMIN";
}

/** Can create/edit opportunities */
export function canEditOpportunities(role: string | undefined) {
  return role === "OWNER" || role === "ADMIN" || role === "EDITOR";
}

export async function requireOrgPermission(
  userId: string,
  organizationId: string,
  minRole: "VIEWER" | "EDITOR" | "ADMIN" | "OWNER" = "EDITOR"
) {
  const rank: Record<string, number> = {
    VIEWER: 1,
    EDITOR: 2,
    ADMIN: 3,
    OWNER: 4,
  };
  const membership = await getOrgMembership(userId, organizationId);
  if (!membership || (rank[membership.role] || 0) < (rank[minRole] || 99)) {
    // Fallback: legacy owner via Organization.userId
    const org = await prisma.organization.findUnique({
      where: { id: organizationId },
      select: { userId: true, verificationStatus: true },
    });
    if (org?.userId === userId) {
      return { membership: { role: "OWNER" as const, organizationId, userId }, org };
    }
    return { error: "Forbidden" as const, membership: null, org: null };
  }
  const org = await prisma.organization.findUnique({
    where: { id: organizationId },
    select: { userId: true, verificationStatus: true },
  });
  return { membership, org, error: null };
}

export function slugify(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 60) || "organization";
}

export async function uniqueSlug(base: string, excludeId?: string): Promise<string> {
  let slug = slugify(base);
  let n = 0;
  // Cap attempts then fall back to timestamp suffix for guaranteed uniqueness
  while (n < 1000) {
    const candidate = n === 0 ? slug : `${slug}-${n}`;
    try {
      const existing = await prisma.organization.findUnique({
        where: { slug: candidate },
        select: { id: true },
      });
      if (!existing || existing.id === excludeId) return candidate;
    } catch (e) {
      // If slug column/unique index is mid-migration, still return a candidate
      console.error(
        "[uniqueSlug] lookup failed",
        e instanceof Error ? e.message.slice(0, 200) : "unknown"
      );
      return `${candidate}-${Date.now().toString(36)}`;
    }
    n++;
  }
  return `${slug}-${Date.now().toString(36)}`;
}

export async function writeAuditLog(params: {
  actorId?: string | null;
  action: string;
  targetType: string;
  targetId?: string | null;
  metadata?: Record<string, unknown>;
}) {
  await prisma.auditLog.create({
    data: {
      actorId: params.actorId || null,
      action: params.action,
      targetType: params.targetType,
      targetId: params.targetId || null,
      metadata: params.metadata ? JSON.stringify(params.metadata) : null,
    },
  });
}

/** Validate image URL is http(s) and looks like an image path — no executable uploads */
export function isSafeImageUrl(url: string | null | undefined): boolean {
  if (!url || typeof url !== "string") return false;
  try {
    const u = new URL(url);
    if (!["http:", "https:"].includes(u.protocol)) return false;
    if (url.length > 2000) return false;
    // Block obvious non-image schemes and data: except small images optional
    const path = u.pathname.toLowerCase();
    const okExt = [".jpg", ".jpeg", ".png", ".gif", ".webp", ".svg"].some((e) =>
      path.endsWith(e)
    );
    // Allow common CDNs without extension
    const trustedHost =
      u.hostname.includes("cloudinary") ||
      u.hostname.includes("imgur") ||
      u.hostname.includes("unsplash") ||
      u.hostname.includes("images.") ||
      u.hostname.includes("cdn.");
    return okExt || trustedHost || path.includes("/image");
  } catch {
    return false;
  }
}

export function sanitizeText(input: string | null | undefined, maxLen = 5000): string {
  if (!input) return "";
  return String(input)
    .replace(/<[^>]*>/g, "")
    .trim()
    .slice(0, maxLen);
}
