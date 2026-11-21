"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";

export default function CheckinPage() {
  const { shiftId } = useParams<{ shiftId: string }>();
  const [msg, setMsg] = useState("Checking you in…");
  const [ok, setOk] = useState<boolean | null>(null);

  useEffect(() => {
    fetch("/api/checkin", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ shiftId }) })
      .then(async (r) => ({ r, d: await r.json() }))
      .then(({ r, d }) => {
        setOk(r.ok);
        setMsg(r.ok ? (d.state === "CHECKED_IN" ? `Checked in to ${d.title}. Scan again when you leave to check out.` : `Checked out of ${d.title}. Your hours were recorded!`) : d.error);
      });
  }, [shiftId]);

  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col items-center justify-center gap-4 px-6 text-center">
      <p className={`text-xl font-semibold ${ok === false ? "text-red-600" : "text-brand-700"}`}>{msg}</p>
      {ok === false && <Link className="btn-primary" href={`/login?callbackUrl=/checkin/${shiftId}`}>Sign in</Link>}
      {ok && <Link className="btn-secondary" href="/service">View my hours</Link>}
    </main>
  );
}
