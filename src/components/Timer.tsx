"use client";

import { useEffect, useState } from "react";

function formatElapsed(totalSeconds: number): string {
  const h = Math.floor(totalSeconds / 3600);
  const m = Math.floor((totalSeconds % 3600) / 60);
  const s = totalSeconds % 60;
  const pad = (n: number) => n.toString().padStart(2, "0");
  return `${pad(h)}:${pad(m)}:${pad(s)}`;
}

/** Ticks a running timer client-side. `startMs` is the entry's start instant (epoch ms), identical on server and client, so the first paint matches and there's no hydration mismatch. */
export default function Timer({ startMs }: { startMs: number }) {
  const [elapsed, setElapsed] = useState(() => Math.max(0, Math.floor((Date.now() - startMs) / 1000)));

  useEffect(() => {
    const id = setInterval(() => {
      setElapsed(Math.max(0, Math.floor((Date.now() - startMs) / 1000)));
    }, 1000);
    return () => clearInterval(id);
  }, [startMs]);

  return (
    <span className="font-mono tabular-nums" suppressHydrationWarning>
      {formatElapsed(elapsed)}
    </span>
  );
}
