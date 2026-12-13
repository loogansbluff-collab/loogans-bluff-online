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
      ? "fixed bottom-14 left-3 z-20 rounded bg-slate-900/90 px-3 py-2 text-xs font-semibold text-white shadow-lg sm:px-4 sm:text-sm"
      : "fixed bottom-6 left-4 z-20 rounded bg-slate-900/90 px-3 py-2 text-xs font-semibold text-white shadow-lg sm:px-4 sm:text-sm"}>
      HOW TO PLAY
    </Link>
  );
}
