"use client";

import { useEffect, useState } from "react";
import { townData } from "@/data/town";
import { gyros, gyroExitPoint } from "@/lib/gyroBoarding";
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
          : "pointer-events-none fixed bottom-6 left-1/2 z-50 -translate-x-1/2 text-center"
      }
    >
      {mode === "aerial" ? (
        <button
          type="button"
          onClick={(event) => {
            event.currentTarget.blur();
            captureEntryMouse(event.nativeEvent);
            const craft=gyros[1]??gyros[0];
            const entry=gyroExitPoint(craft);
            useGameStore.setState({mode:"street",streetEntry:[entry.x,townData.streetSpawn[1],entry.z],streetEntryYaw:entry.yaw+Math.PI,selectedId:null});
          }}
          className="pointer-events-auto rounded bg-slate-900/90 px-3 py-2 text-xs font-semibold text-white shadow-lg sm:px-4 sm:text-sm"
        >
          TEST GYROCOPTER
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
