import { ImageResponse } from "next/og";
import { LOGO_DATA_URI } from "@/lib/logo-svg";

export const runtime = "edge";

const SIZES = [192, 512];

// PNG install icons for the web app manifest, drawn from the logo
export function GET(_req: Request, { params }: { params: { size: string } }) {
  const size = Number(params.size);
  if (!SIZES.includes(size)) return new Response("Not found", { status: 404 });
  const inner = Math.round(size * 0.8);
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center", background: "#f0fdf4" }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={LOGO_DATA_URI} width={inner} height={inner} alt="" />
      </div>
    ),
    { width: size, height: size }
  );
}
