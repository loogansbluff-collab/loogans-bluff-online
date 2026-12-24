"use client";

import Link from "next/link";

export default function ControlsLegend() {
  return (
    <Link href="/how-to-play" className="fixed bottom-4 left-3 z-20 rounded bg-slate-900/90 px-3 py-2 text-xs font-semibold text-white shadow-lg sm:px-4 sm:text-sm lg:bottom-6 lg:left-4">
      HOW TO PLAY
    </Link>
  );
}
