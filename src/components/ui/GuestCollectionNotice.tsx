"use client";

import { useEffect } from "react";
import { useGameStore } from "@/state/gameStore";

export default function GuestCollectionNotice() {
  const until = useGameStore(state => state.guestCollectionNoticeUntil);
  const mode = useGameStore(state => state.mode);
  const message=useGameStore(state=>state.collectionNotice);

  useEffect(() => {
    if (!until) return;
    const timer = window.setTimeout(() => {
      if (useGameStore.getState().guestCollectionNoticeUntil === until) {
        useGameStore.setState({ guestCollectionNoticeUntil: 0 });
      }
    }, Math.max(0, until - Date.now()));
    return () => window.clearTimeout(timer);
  }, [until]);

  if (!until || (mode !== "street" && mode !== "interior")) return null;
  return (
    <div role="status" aria-live="polite" className="pointer-events-none fixed inset-x-0 top-20 z-[85] flex justify-center px-4">
      <div className="rounded-lg border border-amber-400 bg-slate-950/95 px-5 py-3 text-center text-base font-semibold text-white shadow-xl">
        {message}
      </div>
    </div>
  );
}
