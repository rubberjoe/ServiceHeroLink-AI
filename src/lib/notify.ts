import webpush from "web-push";
import { prisma } from "@/lib/prisma";

/**
 * Tell a user something: always saved as an in-app notification (the bell),
 * and also pushed to their phone/browser when Web Push is set up.
 *
 * Push needs VAPID keys (generate once with `npx web-push generate-vapid-keys`):
 *   NEXT_PUBLIC_VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY, VAPID_SUBJECT (mailto: or https: URL)
 * Without them, notifications still appear in the app.
 */
let configured: boolean | null = null;
function pushReady() {
  if (configured !== null) return configured;
  const pub = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
  const priv = process.env.VAPID_PRIVATE_KEY;
  configured = !!(pub && priv);
  if (configured) webpush.setVapidDetails(process.env.VAPID_SUBJECT || "mailto:admin@example.com", pub!, priv!);
  return configured;
}

export type Note = { title: string; body?: string; link?: string };

export async function notify(userId: string, n: Note) {
  await prisma.adminNotification.create({ data: { userId, title: n.title, body: n.body ?? null, link: n.link ?? null } });
  if (!pushReady()) return;
  const subs = await prisma.pushSubscription.findMany({ where: { userId } });
  const payload = JSON.stringify({ title: n.title, body: n.body ?? "", url: n.link ?? "/" });
  await Promise.all(
    subs.map((s) =>
      webpush
        .sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, payload, { TTL: 60 * 60 * 6 })
        .catch(async (e: { statusCode?: number }) => {
          // 404/410: the browser dropped this subscription, so forget it
          if (e?.statusCode === 404 || e?.statusCode === 410) await prisma.pushSubscription.delete({ where: { id: s.id } }).catch(() => {});
        })
    )
  );
}

/** notify() by StudentProfile id. */
export async function notifyStudent(studentId: string, n: Note) {
  const p = await prisma.studentProfile.findUnique({ where: { id: studentId }, select: { userId: true } });
  if (p) await notify(p.userId, n);
}
