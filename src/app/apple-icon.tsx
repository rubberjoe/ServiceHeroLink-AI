import { ImageResponse } from "next/og";
import { LOGO_DATA_URI } from "@/lib/logo-svg";

export const runtime = "edge";

export const size = { width: 180, height: 180 };
export const contentType = "image/png";

// iPhone home-screen icon: the logo on a soft green tile
export default function AppleIcon() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center", background: "#f0fdf4" }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={LOGO_DATA_URI} width={144} height={144} alt="" />
      </div>
    ),
    size
  );
}
