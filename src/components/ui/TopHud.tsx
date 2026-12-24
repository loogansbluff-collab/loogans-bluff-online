"use client";

import { useEffect, useState } from "react";
import { captureEntryMouse } from "@/lib/gameMouseLock";
import { useGameStore } from "@/state/gameStore";

export default function TopHud() {
  const mode = useGameStore((state) => state.mode);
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

  // Touch-only players have no Escape key or mouse wheel; retain their exit control.
  if (mode === "flight" || (mode !== "aerial" && !mobileTouchOnly)) return null;

  return (
    <div
      className={
        mode === "aerial" && mobileTouchOnly
          ? "pointer-events-none fixed bottom-4 left-3 z-50 text-center"
          : "pointer-events-none fixed bottom-4 left-1/2 z-50 -translate-x-1/2 text-center"
      }
    >
      {mode === "aerial" ? (
        <button
          type="button"
          onClick={(event) => {
            event.currentTarget.blur();
            captureEntryMouse(event.nativeEvent);
            setMode("street");
          }}
          className="pointer-events-auto rounded-lg border border-emerald-300/60 bg-emerald-700 px-5 py-2.5 text-sm font-extrabold tracking-wide text-white shadow-xl hover:bg-emerald-600 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-200 sm:px-8 sm:py-3 sm:text-base"
        >
          PLAY NOW
        </button>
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
