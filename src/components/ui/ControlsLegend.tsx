"use client";

import Link from "next/link";
import { useRef } from "react";
import type { KeyboardEvent, PointerEvent } from "react";
import { COMPASS_LABELS, compassPoint, headingDegreesText, headingLabel } from "@/lib/compass";
import { useGameStore } from "@/state/gameStore";

function ViewDial({ onWakeTown }: { onWakeTown?: () => void }) {
  const heading = useGameStore((state) => state.aerialHeading);
  const setHeading = useGameStore((state) => state.setAerialHeading);
  const activePointer = useRef<number | null>(null);
  const startPoint = useRef({ x: 0, y: 0 });
  const lastTap = useRef<{ x: number; y: number; time: number } | null>(null);

  function pointAt(event: PointerEvent<HTMLDivElement>) {
    const rect = event.currentTarget.getBoundingClientRect();
    const dx = event.clientX - (rect.left + rect.width / 2);
    const dy = event.clientY - (rect.top + rect.height / 2);
    if (Math.hypot(dx, dy) > rect.width * 0.12) {
      setHeading(Math.atan2(dx, -dy) * 180 / Math.PI);
    }
  }

  function endDrag(event: PointerEvent<HTMLDivElement>) {
    if (activePointer.current !== event.pointerId) return;
    activePointer.current = null;
    if (event.type === "pointerup" && Math.hypot(event.clientX - startPoint.current.x, event.clientY - startPoint.current.y) < 8) {
      const last = lastTap.current;
      if (last && event.timeStamp - last.time < 350 && Math.hypot(event.clientX - last.x, event.clientY - last.y) < 20) {
        setHeading(0);
        lastTap.current = null;
      } else {
        lastTap.current = { x: event.clientX, y: event.clientY, time: event.timeStamp };
      }
    } else {
      lastTap.current = null;
    }
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
  }

  function keyDown(event: KeyboardEvent<HTMLDivElement>) {
    const increments: Record<string, number> = {
      ArrowRight: 5, ArrowUp: 5, ArrowLeft: -5, ArrowDown: -5,
      PageUp: 45, PageDown: -45,
    };
    if (event.key === "Home" || event.key === "End") {
      event.preventDefault();
      onWakeTown?.();
      setHeading(event.key === "Home" ? 0 : 359);
    } else if (Object.prototype.hasOwnProperty.call(increments, event.key)) {
      event.preventDefault();
      onWakeTown?.();
      setHeading(heading + increments[event.key]);
    }
  }

  return (
    <div className="pointer-events-none fixed left-3 top-[5.5rem] z-40 flex w-[92px] flex-col items-center sm:top-auto sm:bottom-[7rem] sm:w-[108px] lg:bottom-[4.5rem] lg:left-4">
      <div
        role="slider"
        tabIndex={0}
        aria-label="Rotate town view"
        aria-valuemin={0}
        aria-valuemax={359}
        aria-valuenow={Math.floor(heading)}
        aria-valuetext={headingDegreesText(heading) + " " + headingLabel(heading)}
        title="Turn to look around. Double-click or press Home to face north."
        className="pointer-events-auto aspect-square w-full cursor-grab select-none touch-none rounded-full shadow-xl focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-300 active:cursor-grabbing"
        onPointerDown={(event) => {
          if (event.button !== 0 || activePointer.current !== null) return;
          event.preventDefault();
          event.stopPropagation();
          onWakeTown?.();
          event.currentTarget.focus({ preventScroll: true });
          activePointer.current = event.pointerId;
          startPoint.current = { x: event.clientX, y: event.clientY };
          event.currentTarget.setPointerCapture(event.pointerId);
          pointAt(event);
        }}
        onPointerMove={(event) => {
          if (activePointer.current === event.pointerId) pointAt(event);
        }}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        onLostPointerCapture={endDrag}
        onDoubleClick={(event) => { event.preventDefault(); onWakeTown?.(); setHeading(0); }}
        onKeyDown={keyDown}
      >
        <svg aria-hidden="true" viewBox="0 0 120 120" className="block h-full w-full">
          <circle cx="60" cy="60" r="58" fill="#65747e" stroke="#c2cbd0" strokeWidth="1.5" />
          <circle cx="60" cy="60" r="54" fill="#172026" stroke="#313c43" strokeWidth="2" />
          {Array.from({ length: 36 }, (_, i) => {
            const a = i * 10;
            const inner = compassPoint(60, 60, i % 3 === 0 ? 45 : 49, a);
            const outer = compassPoint(60, 60, 53, a);
            return <line key={i} x1={inner.x} y1={inner.y} x2={outer.x} y2={outer.y} stroke="#cbd5df" strokeWidth={i % 3 === 0 ? 1.6 : .8} />;
          })}
          {COMPASS_LABELS.map((label, i) => {
            const point = compassPoint(60, 60, 38, i * 45);
            return <text key={label} x={point.x} y={point.y} textAnchor="middle" dominantBaseline="central" fill={i === 0 ? "#ff7770" : "#e7eef1"} fontSize={i % 2 === 0 ? 13 : 9.5} fontWeight="700" fontFamily="Arial,sans-serif">{label}</text>;
          })}
          <g transform={`rotate(${heading} 60 60)`}>
            <path d="M60 29 L70 64 L60 59 L50 64 Z" fill="#ef4444" stroke="#ffb0aa" strokeWidth=".7" />
            <path d="M60 91 L50 56 L60 61 L70 56 Z" fill="#f1f5f9" stroke="#adb9c2" strokeWidth=".7" />
          </g>
          <circle cx="60" cy="60" r="4.5" fill="#73818b" stroke="#e2e8f0" strokeWidth="1" />
        </svg>
      </div>
      <span className="mt-1 whitespace-nowrap rounded bg-slate-950/85 px-2 py-0.5 text-[10px] font-bold leading-tight text-white shadow-md">
        {headingDegreesText(heading)} {headingLabel(heading)}
      </span>
      <span className="mt-0.5 whitespace-nowrap text-[10px] font-bold text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.9)]">LOOK AROUND</span>
    </div>
  );
}

export default function ControlsLegend({ onWakeTown }: { onWakeTown?: () => void }) {
  return (
    <>
      <ViewDial onWakeTown={onWakeTown} />
      <Link href="/how-to-play" target="_blank" rel="noopener noreferrer" className="fixed bottom-4 left-3 z-20 rounded bg-slate-900/90 px-3 py-2 text-xs font-semibold text-white shadow-lg sm:px-4 sm:text-sm lg:bottom-6 lg:left-4">
        HOW TO PLAY
      </Link>
    </>
  );
}
