import { ImageResponse } from "next/og";
import { BRAND } from "@/config/site";

export const alt = `${BRAND.name} — ${BRAND.tagline}`;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function TwitterImage() {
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
          background: "#09090b",
          gap: 24,
        }}
      >
        <div
          style={{
            fontSize: 72,
            fontWeight: 700,
            color: "#f59e0b",
            fontFamily: "sans-serif",
            letterSpacing: "0.1em",
          }}
        >
          SENTINEL
        </div>
        <div
          style={{
            fontSize: 32,
            color: "#a1a1aa",
            fontFamily: "sans-serif",
          }}
        >
          DeFi&apos;s Circuit Breaker
        </div>
      </div>
    ),
    { ...size }
  );
}
