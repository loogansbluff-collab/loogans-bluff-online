"use client";

import Script from "next/script";
import { useEffect, useRef, useState } from "react";
import { useGameStore } from "@/state/gameStore";

const MINT = "ARzu2MQk2U3Scqj4aB66H1R6wJigj3bj2sUVD14Y5Mqs";
const TOKEN_URL = `https://app.memewar.zone/token/${MINT}`;

type SwapWindow = Window & {
  MemeWarzoneSwap?: {
    mount: (selector: string, options: { mint: string }) => unknown;
  };
};

export default function LstvLandingPanel() {
  const mode = useGameStore((state) => state.mode);
  const [scriptReady, setScriptReady] = useState(false);
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  const mounted = useRef(false);

  useEffect(() => {
    if (!scriptReady || mode !== "aerial" || mounted.current) return;

    // Keep one widget instance for this page, even when players enter and exit the world.
    mounted.current = true;
    try {
      const swap = (window as SwapWindow).MemeWarzoneSwap;
      if (!swap || typeof swap.mount !== "function") throw new Error("Swap widget unavailable");
      void Promise.resolve(swap.mount("#mwz-swap", { mint: MINT })).then(
        () => setStatus("ready"),
        () => setStatus("error"),
      );
    } catch {
      setStatus("error");
    }
  }, [scriptReady, mode]);

  return (
    <section
      hidden={mode !== "aerial"}
      aria-label="$LSTV trading"
      className="fixed bottom-40 left-1/2 z-30 w-[min(20rem,calc(100vw-1.5rem))] -translate-x-1/2 sm:bottom-32"
    >
      <details
        open
        className="rounded-xl border border-white/20 bg-slate-950/95 text-white shadow-2xl backdrop-blur-sm"
      >
        <summary className="cursor-pointer select-none rounded-t-xl px-3 py-2 text-xs font-bold sm:text-sm text-amber-300 focus-visible:outline focus-visible:outline-2 focus-visible:outline-amber-300">
          Powered by $LSTV
        </summary>
        <div className="max-h-[max(4rem,min(19rem,calc(100dvh-13rem)))] space-y-2 overflow-auto overscroll-contain border-t border-white/10 px-2.5 py-2 sm:max-h-[max(4rem,min(19rem,calc(100dvh-11rem)))]">
          <p className="text-xs leading-snug text-slate-200">
            The token behind our planned rewards. No purchase required to play.
          </p>
          <div id="mwz-swap" className="min-w-0" />
          {status === "loading" && <p role="status" className="text-xs text-slate-300">Loading Meme War Zone…</p>}
          {status === "error" && <p role="status" className="text-xs text-amber-200">The trading widget is unavailable. You can visit Meme War Zone directly.</p>}
          <a href={TOKEN_URL} target="_blank" rel="noopener noreferrer" className="inline-block text-xs font-semibold text-amber-300 underline underline-offset-2 hover:text-amber-100">
            Open $LSTV on Meme War Zone
          </a>
          <p className="text-[11px] leading-snug text-slate-400">Trading is optional and involves risk.</p>
        </div>
      </details>
      <Script
        id="mwz-swap-script"
        src="https://app.memewar.zone/widget/mwz-swap.js"
        strategy="afterInteractive"
        onReady={() => setScriptReady(true)}
        onError={() => setStatus("error")}
      />
    </section>
  );
}
