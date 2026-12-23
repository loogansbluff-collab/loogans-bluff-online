"use client";

import CasinoLobby from "@/components/ui/CasinoLobby";
import dynamic from "next/dynamic";
import { useEffect } from "react";
import { townData } from "@/data/town";
import { enterInterior } from "@/lib/enterInterior";
import { nearestMotelUnit } from "@/lib/automaticDoors";
import { findNearestProperty } from "@/lib/proximity";
import { isSouthTreeLotId } from "@/lib/southDecor";
import { useGameStore } from "@/state/gameStore";
import TopHud from "@/components/ui/TopHud";
import ModeFade from "@/components/ui/ModeFade";
import TitleChrome from "@/components/ui/TitleChrome";
import ControlsLegend from "@/components/ui/ControlsLegend";
import MobileControls from "@/components/ui/MobileControls";
import ProximityPrompt from "@/components/ui/ProximityPrompt";
import TownDirectory from "@/components/ui/TownDirectory";
import LegalLinks from "@/components/ui/LegalLinks";
import EconomyFooter from "@/components/ui/EconomyFooter";

const TownCanvas = dynamic(() => import("@/components/scene/TownCanvas"), {
  ssr: false,
});

const InteriorCanvas = dynamic(() => import("@/components/interior/InteriorCanvas"), {
  ssr: false,
});

const PROXIMITY_RANGE = 4.5;
const PROPERTIES = [...townData.buildings, ...townData.lots.filter((lot) => !isSouthTreeLotId(lot.id))];

export default function HomePage() {
  const mode = useGameStore((state) => state.mode);

  useEffect(() => {
    const preload = () => { void import("@/components/interior/InteriorCanvas").catch(() => {}); };
    if (typeof window.requestIdleCallback === "function") {
      const id = window.requestIdleCallback(preload);
      return () => window.cancelIdleCallback(id);
    }
    const id = window.setTimeout(preload, 2500);
    return () => window.clearTimeout(id);
  }, []);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.code !== "KeyF") return;
      const { mode, playerPosition } = useGameStore.getState();
      if (mode !== "street") return;

      const target = event.target;
      if (
        target instanceof HTMLInputElement ||
        target instanceof HTMLTextAreaElement ||
        target instanceof HTMLSelectElement ||
        (target instanceof HTMLElement && target.isContentEditable)
      ) {
        return;
      }

      const nearest = findNearestProperty(
        playerPosition,
        PROPERTIES,
        PROXIMITY_RANGE,
      );

      if (!nearest) return;

      enterInterior(nearest.id, nearest.id === "LB-HOME-004" ? nearestMotelUnit(playerPosition[0]) : undefined);
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  return (
    <main id="loogans-game-root" className="h-screen w-screen overflow-hidden bg-slate-950">
      {mode === "interior" ? <InteriorCanvas /> : <TownCanvas />}
      <TitleChrome />
      <TopHud />
      {mode === "aerial" ? <TownDirectory /> : null}
      {mode === "aerial" ? <ControlsLegend /> : null}
      <MobileControls />
      <ProximityPrompt />
      <EconomyFooter />
      {mode === "aerial" ? <LegalLinks /> : null}
      <ModeFade />
      {mode==="street" && <CasinoLobby />}
    </main>
  );
}
