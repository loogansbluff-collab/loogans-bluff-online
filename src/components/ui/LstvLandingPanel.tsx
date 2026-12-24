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
      className="fixed bottom-40 left-1/2 z-30 w-[min(20rem,calc(100vw-1.5rem))] -translate-x-1/2 lg:bottom-32"
    >
      <details
        open
        className="rounded-xl border border-white/20 bg-slate-950/95 text-white shadow-2xl backdrop-blur-sm"
      >
        <summary className="cursor-pointer select-none rounded-t-xl px-3 py-2 text-xs font-bold sm:text-sm text-amber-300 focus-visible:outline focus-visible:outline-2 focus-visible:outline-amber-300">
          Powered by $LSTV
          <span className="float-right text-[10px] font-normal text-slate-400">Trading involves risk</span>
        </summary>
        <div className="max-h-[max(2rem,calc(100dvh-12.25rem))] space-y-2 overflow-auto overscroll-contain border-t border-white/10 p-2 lg:max-h-[max(2rem,calc(100dvh-10.5rem))]">
          <div id="mwz-swap" className="min-w-0" />
          {status === "loading" && <p role="status" className="text-xs text-slate-300">Loading Meme War Zone…</p>}
          {status === "error" && <p role="status" className="text-xs text-amber-200">The trading widget is unavailable. You can visit Meme War Zone directly.</p>}
          {status !== "ready" && (
            <a href={TOKEN_URL} target="_blank" rel="noopener noreferrer" className="inline-block text-xs font-semibold text-amber-300 underline underline-offset-2 hover:text-amber-100">
              Open $LSTV on Meme War Zone
            </a>
          )}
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
