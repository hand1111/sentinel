"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef } from "react";
import { SPLINE_SCENE } from "@/config/site";

/**
 * Load Spline client-only; unblock boot after a fallback timeout if onLoad
 * hasn't fired yet, but never unmount — the scene can keep loading after the
 * page is visible.
 */
const Spline = dynamic(
  () => import("@splinetool/react-spline").then((m) => m.default ?? m),
  { ssr: false, loading: () => null }
);

type Props = {
  onReady?: () => void;
};

export default function SplineScene({ onReady }: Props) {
  const calledRef = useRef(false);
  const signalReady = () => {
    if (!calledRef.current) {
      calledRef.current = true;
      onReady?.();
    }
  };

  useEffect(() => {
    // eslint-disable-next-line no-console
    console.log("[spline] mounting component, scene:", SPLINE_SCENE);
    const t = window.setTimeout(() => {
      // eslint-disable-next-line no-console
      console.warn("[spline] 7s timeout — unblocking boot");
      signalReady();
    }, 7000);
    return () => window.clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div
      aria-hidden
      style={{
        width: "100%",
        height: "100%",
        pointerEvents: "none",
      }}
    >
      <Spline
        scene={SPLINE_SCENE}
        onLoad={signalReady}
        onError={(e: unknown) => {
          // eslint-disable-next-line no-console
          console.warn("[spline] load error:", e);
          signalReady();
        }}
      />
    </div>
  );
}
