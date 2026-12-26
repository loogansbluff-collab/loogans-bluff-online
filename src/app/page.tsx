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
  const fuelOutNotice = useGameStore((state) => state.fuelOutNotice);
  // Temporary preview shortcut for inspecting the new north gorge.
  useEffect(()=>{
    const spawn=new URLSearchParams(window.location.search).get("spawn");
    if(window.location.hostname!=="loogans-bluff-online-git-test-gyro-ref-c258be-loogansbluff-1886.vercel.app"||
      (spawn!=="falls"&&spawn!=="ridge-end"))return;
    let active=true;
    void import("@/lib/riverTrail").then(({trail,ridgeTrail,ridgeEndBarrier})=>{
      if(!active||useGameStore.getState().mode!=="aerial")return;
      const route=spawn==="ridge-end"?ridgeTrail:trail;
      let index=trail.reduce((best,p,i)=>Math.hypot(p.x+581,p.z+643)<Math.hypot(trail[best].x+581,trail[best].z+643)?i:best,0);
      if(spawn==="ridge-end"){
        index=route.length-2;
        while(index>1&&Math.hypot(route[index].x-ridgeEndBarrier.x,route[index].z-ridgeEndBarrier.z)<8)index--;
      }
      const p=route[index],ahead=route[Math.min(index+6,route.length-1)];
      const yaw=Math.atan2(-(ahead.x-p.x),-(ahead.z-p.z));
      useGameStore.setState({testCharacter:"larry",streetEntry:[p.x,townData.streetSpawn[1],p.z],streetEntryYaw:yaw,mode:"street"});
    });
    return()=>{active=false;};
  },[]);

  useEffect(() => {
    if (!fuelOutNotice) return;
    if (mode !== "street") { useGameStore.setState({fuelOutNotice:false}); return; }
    const timeout=window.setTimeout(()=>useGameStore.setState({fuelOutNotice:false}),18000);
    return ()=>window.clearTimeout(timeout);
  }, [fuelOutNotice,mode]);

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
      {mode === "drive" && (
        <div className="pointer-events-none fixed bottom-3 left-1/2 z-[65] hidden w-max max-w-[calc(100vw-1.5rem)] -translate-x-1/2 rounded-md bg-slate-950/80 px-3 py-1.5 text-center text-xs font-medium text-white shadow-md [@media(pointer:fine)]:block">
          Mouse: steer · Hold W: accelerate · Release W: slow · S: brake/reverse · Space: hard brake · E: exit stopped
        </div>
      )}
      {mode === "boat" && (
        <div className="pointer-events-none fixed bottom-3 left-1/2 z-[65] hidden w-max max-w-[calc(100vw-1.5rem)] -translate-x-1/2 rounded-md bg-slate-950/80 px-3 py-1.5 text-center text-xs font-medium text-white shadow-md [@media(pointer:fine)]:block">
          Mouse: steer · Hold W: throttle · Release W: coast · S: brake/reverse · Space: stop · E: dock at your berth
        </div>
      )}
      <ProximityPrompt />
      <EconomyFooter />
      {mode === "aerial" ? <LegalLinks /> : null}
      <ModeFade />
      {mode==="street" && fuelOutNotice && (
        <div role="status" className="pointer-events-none fixed inset-x-0 top-16 z-[80] flex justify-center px-4">
          <div className="w-full max-w-lg rounded-lg border-2 border-amber-400 bg-slate-950/95 px-5 py-4 text-center text-white shadow-xl">
            <p className="text-xl font-bold text-amber-300">Congratulations, genius.</p>
            <p className="mt-1 text-base font-semibold">You ran out of fuel. Your flying instructor is deeply disappointed.</p>
            <p className="mt-2 text-sm text-amber-200">Hop back in, let&apos;s try again.</p>
          </div>
        </div>
      )}
      {mode==="street" && <CasinoLobby />}
    </main>
  );
}

