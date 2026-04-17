"use client";

import { useEffect, useState } from "react";

type Props = {
  onComplete: () => void;
};

export default function BootSequence({ onComplete }: Props) {
  const [active, setActive] = useState(false);
  const [done, setDone] = useState(false);

  useEffect(() => {
    const raf = requestAnimationFrame(() => setActive(true));
    const timer = window.setTimeout(() => {
      setDone(true);
      onComplete();
    }, 1500);
    return () => {
      cancelAnimationFrame(raf);
      window.clearTimeout(timer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className={`boot-screen${done ? " done" : ""}`}>
      <div className="boot-title">SENTINEL</div>
      <div className="boot-subtitle">initializing protection</div>
      <div className="boot-bar-track">
        <div className={`boot-bar-fill${active ? " active" : ""}`} />
      </div>
    </div>
  );
}
