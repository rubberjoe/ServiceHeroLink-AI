import { ImageResponse } from "next/og";
import { NextRequest, NextResponse } from "next/server";
import { LOGO_DATA_URI } from "@/lib/logo-svg";

// Edge, like the site's other generated images (the Node image renderer breaks on Windows dev machines)
export const runtime = "edge";

type Recap = {
  year: number; firstName: string; hours: number; shifts: number; organizations: number;
  topCause: { name: string } | null; topSkill: { name: string } | null; longestStreak: number; busiestMonth: string | null;
};

const Stat = ({ value, label }: { value: string; label: string }) => (
  <div style={{ display: "flex", flexDirection: "column", alignItems: "center", width: 440, padding: "36px 0", borderRadius: 36, background: "rgba(255,255,255,0.12)" }}>
    <div style={{ fontSize: 120, fontWeight: 800, lineHeight: 1 }}>{value}</div>
    <div style={{ fontSize: 34, marginTop: 12, opacity: 0.85 }}>{label}</div>
  </div>
);

// 1080×1920 story-sized "Year in Service" card, ready for Instagram/TikTok stories.
export async function GET(req: NextRequest) {
  // Same numbers as the recap page: ask the recap API as this user (it checks the session)
  const res = await fetch(new URL(`/api/student/recap?year=${encodeURIComponent(req.nextUrl.searchParams.get("year") || "")}`, req.nextUrl.origin), {
    headers: { cookie: req.headers.get("cookie") || "" },
    cache: "no-store",
  });
  if (!res.ok) return NextResponse.json({ error: "Students only" }, { status: res.status === 401 ? 401 : 500 });
  const r: Recap = await res.json();
  const year = r.year;
  const first = r.firstName;
  const lines = [
    r.topCause && `Top cause: ${r.topCause.name}`,
    r.topSkill && `Top skill: ${r.topSkill.name}`,
    r.longestStreak > 1 && `Longest streak: ${r.longestStreak} weeks`,
    r.busiestMonth && `Busiest month: ${r.busiestMonth}`,
  ].filter(Boolean) as string[];

  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", alignItems: "center", color: "white", padding: "110px 70px", background: "linear-gradient(160deg, #22c55e 0%, #15803d 45%, #064e3b 100%)", fontFamily: "sans-serif" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={LOGO_DATA_URI} width={84} height={84} alt="" />
          <div style={{ fontSize: 44, fontWeight: 700 }}>ServiceHeroLink</div>
        </div>
        <div style={{ fontSize: 46, marginTop: 110, opacity: 0.9 }}>{first ? `${first}'s` : "My"}</div>
        <div style={{ fontSize: 110, fontWeight: 800, lineHeight: 1.05, textAlign: "center" }}>{`${year} in Service`}</div>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", marginTop: 90 }}>
          <div style={{ fontSize: 260, fontWeight: 900, lineHeight: 1, color: "#fde68a" }}>{String(r.hours)}</div>
          <div style={{ fontSize: 48, marginTop: 8 }}>verified volunteer hours</div>
        </div>
        <div style={{ display: "flex", gap: 40, marginTop: 80 }}>
          <Stat value={String(r.shifts)} label={r.shifts === 1 ? "shift" : "shifts"} />
          <Stat value={String(r.organizations)} label={r.organizations === 1 ? "organization" : "organizations"} />
        </div>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 18, marginTop: 70, fontSize: 40 }}>
          {lines.map((l) => <div key={l}>{l}</div>)}
        </div>
        <div style={{ display: "flex", marginTop: "auto", fontSize: 34, opacity: 0.85 }}>Find yours at ServiceHeroLink</div>
      </div>
    ),
    { width: 1080, height: 1920, headers: { "Cache-Control": "private, no-store" } }
  );
}
