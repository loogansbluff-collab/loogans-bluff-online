"use client";

import { useEffect, useState } from "react";
import type { PointerEvent } from "react";
import { townData } from "@/data/town";
import { isInteriorShopId } from "@/lib/enterInterior";
import { findNearestProperty } from "@/lib/proximity";
import { isSouthTreeLotId } from "@/lib/southDecor";
import { useGameStore } from "@/state/gameStore";

const PROXIMITY_RANGE = 4.5;
const PROPERTIES = [...townData.buildings, ...townData.lots.filter((lot) => !isSouthTreeLotId(lot.id))];
const CHARACTERS = [
  { id: "larry", number: 1, name: "Larry", color: "#a52b32" },
  { id: "barry", number: 2, name: "Barry", color: "#265399" },
  { id: "garry", number: 3, name: "Garry", color: "#28613b" },
] as const;

type MoveCode = "KeyW" | "KeyA" | "KeyS" | "KeyD" | "Space";

function fireKey(code: string, type: "keydown" | "keyup") {
  window.dispatchEvent(new KeyboardEvent(type, { code, bubbles: true }));
}

function holdHandlers(code: MoveCode) {
  return {
    onPointerDown: (event: PointerEvent<HTMLButtonElement>) => {
      event.preventDefault();
      event.currentTarget.setPointerCapture?.(event.pointerId);
      fireKey(code, "keydown");
    },
    onPointerUp: (event: PointerEvent<HTMLButtonElement>) => {
      event.preventDefault();
      fireKey(code, "keyup");
    },
    onPointerCancel: () => fireKey(code, "keyup"),
    onPointerLeave: () => fireKey(code, "keyup"),
  };
}

export default function MobileControls() {
  const mode = useGameStore((state) => state.mode);
  const character = useGameStore((state) => state.testCharacter);
  const setCharacter = useGameStore((state) => state.setTestCharacter);
  const walkingView = useGameStore((state) => state.walkingView);
  const toggleWalkingView = useGameStore((state) => state.toggleWalkingView);
  const [touchCapable, setTouchCapable] = useState(false);
  const [mouseLocked, setMouseLocked] = useState(false);

  useEffect(() => {
    const update = () => {
      setTouchCapable(window.matchMedia("(pointer: coarse)").matches || navigator.maxTouchPoints > 0);
    };
    const updateMouseLock = () => setMouseLocked(Boolean(document.pointerLockElement));
    update();
    updateMouseLock();
    window.addEventListener("resize", update);
    document.addEventListener("pointerlockchange", updateMouseLock);
    return () => {
      window.removeEventListener("resize", update);
      document.removeEventListener("pointerlockchange", updateMouseLock);
    };
  }, []);

  const nearestId = useGameStore((state) => touchCapable && !mouseLocked && state.mode === "street"
    ? findNearestProperty(state.playerPosition, PROPERTIES, PROXIMITY_RANGE)?.id ?? null
    : null);

  if ((mode === "drive" || mode === "boat" || mode === "golfCart") && touchCapable && !mouseLocked) {
    const cls="min-h-12 min-w-12 rounded-lg border border-white/20 bg-slate-950/90 px-3 py-2 text-xs font-bold text-white shadow-lg active:bg-slate-700 touch-none";
    return <div className="pointer-events-none fixed bottom-3 inset-x-2 z-[75] flex items-end justify-between gap-2" aria-label={mode==="boat"?"Boat controls":"Driving controls"}>
      <div className="pointer-events-auto flex gap-2">
        <button type="button" aria-label="Steer left" className={cls} {...holdHandlers("KeyA")}>◀</button>
        <button type="button" aria-label="Steer right" className={cls} {...holdHandlers("KeyD")}>▶</button>
      </div>
      <div className="pointer-events-auto flex flex-col items-end gap-2">
        <button type="button" className={cls} onClick={()=>{fireKey("KeyE","keydown");fireKey("KeyE","keyup");}}>{mode==="boat"?"DOCK":"EXIT"}</button>
        <div className="flex gap-1"><button type="button" className={cls} {...holdHandlers("KeyS")}>REV</button><button type="button" className={cls} {...holdHandlers("Space")}>BRAKE</button><button type="button" className={cls} {...holdHandlers("KeyW")}>GO</button></div>
      </div>
    </div>;
  }
  if (!touchCapable || mouseLocked || (mode !== "street" && mode !== "interior")) return null;

  const canEnter = mode === "street" && nearestId && isInteriorShopId(nearestId);

  const moveButtonClass =
    "h-10 w-10 rounded-md bg-slate-950/80 text-lg font-bold text-white shadow-lg backdrop-blur-sm active:bg-slate-700/90";
  const actionButtonClass =
    "min-w-[3.5rem] rounded-md bg-slate-950/85 px-3 py-2 text-[11px] font-bold text-white shadow-lg backdrop-blur-sm active:bg-slate-700/90";

  return (
    <>
    <div className="pointer-events-auto fixed right-3 top-3 z-[70] flex gap-1 select-none touch-none" role="group" aria-label="Switch character">
      {CHARACTERS.map((item) => (
        <button
          key={item.id}
          type="button"
          aria-label={`Switch to ${item.name}`}
          aria-pressed={character === item.id}
          onPointerDown={(event) => event.stopPropagation()}
          onClick={(event) => {
            event.stopPropagation();
            event.currentTarget.blur();
            setCharacter(item.id);
          }}
          style={{ backgroundColor: item.color }}
          className={`h-10 w-10 rounded-md border-2 text-sm font-bold text-white shadow-lg ${character === item.id ? "border-white" : "border-transparent opacity-80"}`}
        >
          {item.number}
        </button>
      ))}
    </div>
    <div className="pointer-events-none fixed bottom-14 left-2 right-2 z-[70]">
      <div className="flex w-full items-end justify-between gap-2">
        <div className="pointer-events-auto grid shrink-0 grid-cols-3 grid-rows-2 gap-1 select-none touch-none">
          <div />
          <button
            type="button"
            aria-label="Move forward"
            className={moveButtonClass}
            {...holdHandlers("KeyW")}
          >
            ▲
          </button>
          <div />
          <button
            type="button"
            aria-label="Move left"
            className={moveButtonClass}
            {...holdHandlers("KeyA")}
          >
            ◀
          </button>
          <button
            type="button"
            aria-label="Move backward"
            className={moveButtonClass}
            {...holdHandlers("KeyS")}
          >
            ▼
          </button>
          <button
            type="button"
            aria-label="Move right"
            className={moveButtonClass}
            {...holdHandlers("KeyD")}
          >
            ▶
          </button>
        </div>

        <div className="pointer-events-auto flex shrink-0 flex-col items-end gap-1.5">
          <div className="flex gap-1">
            <button type="button" aria-label="Use left tool" className={actionButtonClass} onClick={() => fireKey("KeyQ", "keydown")}>LEFT</button>
            <button type="button" aria-label="Use right tool" className={actionButtonClass} onClick={() => fireKey("KeyG", "keydown")}>RIGHT</button>
          </div>

          {mode === "street" && <button type="button" aria-label="Switch walking camera" className={actionButtonClass} onClick={toggleWalkingView}>{walkingView === "third" ? "1ST PERSON" : "3RD PERSON"}</button>}
          {mode==="street"&&<button type="button" aria-label="Toggle flashlight" className={actionButtonClass} onClick={()=>fireKey("KeyL","keydown")}>LIGHT</button>}
          {canEnter ? (
            <button
              type="button"
              onClick={() => {
                fireKey("KeyF", "keydown");
                fireKey("KeyF", "keyup");
              }}
              className={actionButtonClass}
            >
              ENTER
            </button>
          ) : null}

          {mode === "interior" ? (
            <button
              type="button"
              onClick={() => {
                fireKey("KeyR", "keydown");
                fireKey("KeyR", "keyup");
              }}
              className={actionButtonClass}
            >
              LEAVE
            </button>
          ) : null}
        </div>
      </div>
    </div>
    </>
  );
}


