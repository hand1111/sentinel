"use client";

import SplineScene from "./SplineScene";

/**
 * Page-wide Spline backdrop. Fixed to the viewport so it stays behind the
 * content across scroll — the cosmos literally follows you down the page.
 * Heavily dimmed + screen-blended so text remains legible above it.
 */
type Props = {
  onReady?: () => void;
};

export default function GlobalSpline({ onReady }: Props) {
  return (
    <div
      aria-hidden
      className="global-spline"
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 0,
        pointerEvents: "none",
        mixBlendMode: "screen",
        opacity: 0.55,
      }}
    >
      <div style={{ width: "100%", height: "100%" }}>
        <SplineScene onReady={onReady} />
      </div>
    </div>
  );
}
