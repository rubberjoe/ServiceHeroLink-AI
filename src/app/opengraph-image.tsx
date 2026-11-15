import { ImageResponse } from "next/og";
import { LOGO_DATA_URI } from "@/lib/logo-svg";

export const runtime = "edge";

export const alt = "ServiceHeroLink — Find volunteer opportunities that fit you";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

// Preview image shown when a link to the site is shared
export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          background: "linear-gradient(135deg, #15803d 0%, #166534 55%, #052e16 100%)",
          color: "#fff",
        }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={LOGO_DATA_URI} width={200} height={200} alt="" />
        <div style={{ display: "flex", marginTop: 28, fontSize: 84, fontWeight: 700, letterSpacing: -2 }}>
          <span>Service</span>
          <span style={{ color: "#86efac" }}>Hero</span>
          <span style={{ color: "#fbbf24" }}>Link</span>
        </div>
        <div style={{ marginTop: 16, fontSize: 36, color: "#dcfce7" }}>Find volunteer opportunities that fit you</div>
      </div>
    ),
    size
  );
}
