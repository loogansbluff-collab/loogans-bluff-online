"use client";
import { venues, venueBlocked } from "./business/venues";

import MotelNotice from "./business/MotelNotice";
import TownHumour from "./business/TownHumour";
import ShopSearch from "./ShopSearch";
import TunesMenu from "./TunesMenu";
import SportsTV from "./SportsTV";
import { useRef, useState } from "react";
import { ScreenTrigger, TheatreMenu } from "./TheatreMenu";
import { TunesStage } from "../scene/buildings/BluffTunes";
import { NewInteriorControls } from "./NewShopInterior";
import TheatreInterior from "./TheatreInterior";
import FirstPersonHands from "@/components/scene/FirstPersonHands";
import { Canvas } from "@react-three/fiber";
import AquaticsInterior from "@/components/interior/AquaticsInterior";
import GasDress from "@/components/interior/GasDress";
import InteriorFixtures from "@/components/interior/InteriorFixtures";
import InteriorLights from "@/components/interior/InteriorLights";
import InteriorTouchLook from "@/components/interior/InteriorTouchLook";
import NewShopInterior from "@/components/interior/NewShopInterior";
import ShopInterior from "@/components/interior/ShopInterior";
import TavernDress from "@/components/interior/TavernDress";
import { isProtectedInteriorId } from "@/data/interiorLighting";
import { useGameStore } from "@/state/gameStore";
import FuelShopInterior from "./FuelShopInterior";
import {fuelShopStation,FUEL_SHOP_ROOM} from "@/lib/fuelStationDoors";
import ResidentialInterior from "./ResidentialInterior";
import { residentialPilot } from "@/data/residentialPreview";

const INTERIOR_CAMERA: [number, number, number] = [0, 1.7, 3.5];

export default function InteriorCanvas() {
  const interiorId = useGameStore((state) => state.interiorId);
  const home=residentialPilot(interiorId);
  const station=fuelShopStation(interiorId);
  const [watching, setWatching] = useState(false);
  const isProtected = isProtectedInteriorId(interiorId);
  const isAquatics = interiorId === "LB-COMMUNITY-001";
  const screen = useRef<HTMLDivElement>(null);
  const isTavern = interiorId === "LB-TAVERN-001";
  const isGas = interiorId === "LB-GAS-001";

  return (
    <>
    <Canvas
      camera={{ position: INTERIOR_CAMERA, fov: 70, near: 0.1, far: 100 }}
      style={{ width: "100%", height: "100%" }}
    >
      <color attach="background" args={[isProtected ? "#111827" : "#202938"]} />
      {station ? <><FuelShopInterior key={station.id} station={station}/><InteriorTouchLook spawnZ={FUEL_SHOP_ROOM.spawnZ} backZ={-FUEL_SHOP_ROOM.halfDepth}/></> : home ? <><ResidentialInterior key={home.lot} pilot={home}/><InteriorTouchLook/></> : interiorId === "LB-TUNES-001" ? (
        <>
          <NewInteriorControls blocked={(x, z) => venueBlocked("LB-TUNES-001",x,z) || z < -4.15 || (z < -3.4 && Math.abs(x) > 3.7)} />
          <InteriorTouchLook />
          <TunesStage />
          <ScreenTrigger watching={watching} setWatching={setWatching} />
        </>
      ) : interiorId === "LB-THEATER-001" ? (
        <>
          <TheatreInterior />
          <ScreenTrigger watching={watching} setWatching={setWatching} />
          <InteriorTouchLook />
        </>
      ) : isProtected ? (
        <>
          <ShopInterior />
          <InteriorTouchLook />
          {isTavern ? <TavernDress screen={screen} /> : null}
          {isGas ? <GasDress /> : null}
        </>
      ) : isAquatics ? (
        <>
          <AquaticsInterior />
          <InteriorTouchLook />
        </>
      ) : (
        <>
          <NewShopInterior />
          <InteriorTouchLook />
          <InteriorLights />
          <InteriorFixtures />
        </>
      )}
      {!home&&!station&&(interiorId === "LB-HOME-004" ? <MotelNotice /> : interiorId && <TownHumour id={interiorId} />)}
      {interiorId && venues[interiorId] && <ShopSearch key={interiorId} id={interiorId} paused={watching} />}
      {!watching && <FirstPersonHands />}
    </Canvas>
    {isTavern && <SportsTV screen={screen} />}
    {watching && (interiorId === "LB-TUNES-001"
      ? <TunesMenu close={() => setWatching(false)} />
      : <TheatreMenu close={() => setWatching(false)} />)}
    </>
  );
}
