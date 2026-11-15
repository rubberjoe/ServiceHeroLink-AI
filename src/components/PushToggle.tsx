"use client";

import { useEffect, useState } from "react";
import { BellRing } from "lucide-react";

const KEY = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY || "";

function keyBytes(b64: string) {
  const pad = "=".repeat((4 - (b64.length % 4)) % 4);
  const raw = atob((b64 + pad).replace(/-/g, "+").replace(/_/g, "/"));
  return Uint8Array.from(raw, (c) => c.charCodeAt(0));
}

/** Turn phone/browser notifications on or off for this device. Hidden when push isn't configured or supported. */
export function PushToggle() {
  const [state, setState] = useState<"loading" | "unsupported" | "off" | "on" | "blocked">("loading");

  useEffect(() => {
    if (!KEY || !("serviceWorker" in navigator) || !("PushManager" in window) || !("Notification" in window)) return setState("unsupported");
    if (Notification.permission === "denied") return setState("blocked");
    navigator.serviceWorker.ready
      .then((reg) => reg.pushManager.getSubscription())
      .then((s) => setState(s ? "on" : "off"))
      .catch(() => setState("unsupported"));
  }, []);

  async function turnOn() {
    try {
      const perm = await Notification.requestPermission();
      if (perm !== "granted") return setState(perm === "denied" ? "blocked" : "off");
      const reg = await navigator.serviceWorker.ready;
      const sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: keyBytes(KEY) });
      await fetch("/api/push", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(sub) });
      setState("on");
    } catch {
      setState("off");
    }
  }
  async function turnOff() {
    const reg = await navigator.serviceWorker.ready;
    const sub = await reg.pushManager.getSubscription();
    if (sub) {
      await fetch("/api/push", { method: "DELETE", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ endpoint: sub.endpoint }) }).catch(() => {});
      await sub.unsubscribe().catch(() => {});
    }
    setState("off");
  }

  if (state === "loading" || state === "unsupported") return null;
  return (
    <div className="flex flex-wrap items-center gap-3 rounded-lg border border-slate-200 p-3 text-sm">
      <BellRing className="h-5 w-5 text-brand-600" aria-hidden="true" />
      <p className="flex-1 text-slate-700">
        {state === "on" ? "Notifications are on for this device." : state === "blocked" ? "Notifications are blocked in your browser settings." : "Get shift reminders and last-minute requests on this device."}
      </p>
      {state === "on" ? (
        <button type="button" onClick={turnOff} className="btn-secondary text-sm">Turn off</button>
      ) : state === "off" ? (
        <button type="button" onClick={turnOn} className="btn-primary text-sm">Turn on</button>
      ) : null}
    </div>
  );
}
