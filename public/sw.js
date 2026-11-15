// Minimal service worker so browsers treat the site as an installable app.
// Pages always come from the network; if the network is down, show a simple offline page.
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (event) => event.waitUntil(self.clients.claim()));

self.addEventListener("fetch", (event) => {
  if (event.request.mode !== "navigate") return;
  event.respondWith(
    fetch(event.request).catch(
      () =>
        new Response(
          '<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><title>Offline</title>' +
            '<body style="font-family:system-ui;text-align:center;padding:4rem 1rem;color:#0f172a">' +
            "<h1>You're offline</h1><p>Reconnect to the internet to keep finding opportunities.</p></body>",
          { headers: { "Content-Type": "text/html; charset=utf-8" } }
        )
    )
  );
});

// Push notifications (shift reminders, waitlist spots, "help needed now")
self.addEventListener("push", (event) => {
  let data = {};
  try { data = event.data ? event.data.json() : {}; } catch { data = { title: "ServiceHeroLink", body: event.data && event.data.text() }; }
  event.waitUntil(
    self.registration.showNotification(data.title || "ServiceHeroLink", {
      body: data.body || "",
      icon: "/pwa-icon/192",
      badge: "/pwa-icon/192",
      data: { url: data.url || "/" },
    })
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const url = new URL((event.notification.data && event.notification.data.url) || "/", self.location.origin).href;
  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((wins) => {
      const open = wins.find((w) => w.url.startsWith(self.location.origin));
      if (open) { open.navigate(url); return open.focus(); }
      return self.clients.openWindow(url);
    })
  );
});
