"use client";

import { townData } from "@/data/town";
import { findNearestProperty } from "@/lib/proximity";
import { isSouthTreeLotId } from "@/lib/southDecor";
import { useGameStore } from "@/state/gameStore";

const PROXIMITY_RANGE = 4.5;
const PROPERTIES = [...townData.buildings, ...townData.lots.filter((lot) => !isSouthTreeLotId(lot.id))];

export default function ProximityPrompt() {
  const nearestId = useGameStore((state) => state.mode === "street"
    ? findNearestProperty(state.playerPosition, PROPERTIES, PROXIMITY_RANGE)?.id ?? null
    : null);
  const nearest = PROPERTIES.find((property) => property.id === nearestId);
  if (!nearest) return null;
  const isLot = nearest.type === "lot";

  return (
    <div className="pointer-events-none fixed bottom-4 left-1/2 z-20 -translate-x-1/2 rounded bg-black/75 px-4 py-2 text-center text-sm text-white shadow-lg backdrop-blur-sm">
      <div className="font-semibold">{nearest.name}</div>
      {isLot ? <div className="text-xs text-slate-300">Coming soon</div> : nearest.id === "LB-HOSPITAL-001" || nearest.id === "LB-SOCKFACTORY-001" ? <div className="text-xs text-slate-300">Under construction · Closed</div> : null}
    </div>
  );
}
