"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

export default function ControlsLegend() {
  const [touchOnly, setTouchOnly] = useState(false);

  useEffect(() => {
    const update = () => setTouchOnly(window.matchMedia("(pointer: coarse)").matches && !window.matchMedia("(pointer: fine)").matches);
    update();
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  }, []);

  return (
    <Link href="/how-to-play" className={touchOnly
      ? "fixed bottom-14 left-3 z-20 rounded-xl border border-white/10 bg-slate-950/90 px-3 py-2 text-xs font-semibold text-white shadow-2xl backdrop-blur-sm hover:bg-slate-800"
      : "fixed bottom-4 left-4 z-20 block w-[min(22rem,calc(100vw-2rem))] rounded-xl border border-white/10 bg-slate-950/90 px-4 py-3 text-xs font-semibold uppercase tracking-wide text-slate-300 shadow-2xl backdrop-blur-sm hover:text-white"}>
      How to Play
    </Link>
  );
}
