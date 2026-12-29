"use client";

import { useEffect, useState } from "react";
import { captureEntryMouse } from "@/lib/gameMouseLock";
import { useGameStore } from "@/state/gameStore";

export default function TopHud() {
  const mode = useGameStore((state) => state.mode);
  const walkingView = useGameStore((state) => state.walkingView);
  const setMode = useGameStore((state) => state.setMode);
  const requestFocus = useGameStore((state) => state.requestFocus);
  const [touchCapable, setTouchCapable] = useState(false);
  const [keyboardActive, setKeyboardActive] = useState(false);

  useEffect(() => {
    const updateInputMode = () => {
      setTouchCapable(window.matchMedia("(pointer: coarse)").matches || navigator.maxTouchPoints > 0);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.isTrusted) setKeyboardActive(true);
    };

    updateInputMode();
    window.addEventListener("resize", updateInputMode);
    window.addEventListener("keydown", onKeyDown);

    return () => {
      window.removeEventListener("resize", updateInputMode);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, []);

  const returnToAerial = () => {
    const { playerPosition } = useGameStore.getState();
    requestFocus([playerPosition[0], 0, playerPosition[2]]);
    if (document.pointerLockElement) document.exitPointerLock();
    setMode("aerial");
  };

  const mobileTouchOnly = touchCapable && !keyboardActive;

  if (mode === "street" && !mobileTouchOnly) return <div className="pointer-events-none fixed bottom-3 left-1/2 z-[65] hidden w-max max-w-[calc(100vw-1.5rem)] -translate-x-1/2 rounded-md bg-slate-950/80 px-3 py-1.5 text-center text-xs font-medium text-white [@media(pointer:fine)]:block">WASD: move · Mouse: look · V: {walkingView === "third" ? "first-person" : "third-person"} view</div>;

  // Touch-only players have no Escape key or mouse wheel; retain their exit control.
  if (mode === "flight" || mode === "drive" || mode === "boat" || mode === "golfCart" || (mode !== "aerial" && !mobileTouchOnly)) return null;

  return (
    <div
      className={
        mode === "aerial"
          ? "pointer-events-none fixed bottom-[54px] left-1/2 z-50 w-[min(27rem,calc(100vw-1.5rem))] -translate-x-1/2 text-center lg:bottom-10"
          : "pointer-events-none fixed bottom-4 left-1/2 z-50 -translate-x-1/2 text-center"
      }
    >
      {mode === "aerial" ? (
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={(event) => {
              event.currentTarget.blur();
              captureEntryMouse(event.nativeEvent);
              setMode("street");
            }}
            className="pointer-events-auto flex h-12 min-w-0 flex-col items-center justify-center gap-0.5 rounded-lg border border-emerald-300/60 bg-emerald-700 px-1 text-white shadow-xl hover:bg-emerald-600 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-200"
          >
            <span className="text-xs font-extrabold leading-tight sm:text-sm">PLAY THE DEMO</span>
            <span className="text-[10px] font-medium leading-tight sm:text-xs">No login required</span>
          </button>
          <button
            type="button"
            disabled
            aria-label="Log in with Google to access the full game (coming soon)"
            className="pointer-events-auto flex h-12 min-w-0 cursor-not-allowed flex-col items-center justify-center gap-0.5 rounded-lg border border-amber-300/50 bg-slate-950/95 px-1 text-white shadow-xl"
          >
            <span className="flex items-center justify-center gap-1.5 text-[11px] font-extrabold leading-tight sm:text-sm">
              <img src="/google-g.png" alt="" aria-hidden="true" width={20} height={20} className="h-5 w-5 shrink-0 rounded-sm bg-white p-0.5" />
              <span>LOG IN WITH GOOGLE</span>
            </span>
            <span className="text-[10px] font-semibold leading-tight text-amber-300 sm:text-xs">(Coming Soon)</span>
          </button>
        </div>
      ) : (
        <div className="space-y-2">
          <button
            type="button"
            onPointerDown={(event) => event.stopPropagation()}
            onClick={returnToAerial}
            className="pointer-events-auto relative z-[60] rounded bg-slate-900/90 px-4 py-2 text-sm font-semibold text-white shadow-lg"
          >
            RETURN TO TOWN VIEW
          </button>
        </div>
      )}
    </div>
  );
}

