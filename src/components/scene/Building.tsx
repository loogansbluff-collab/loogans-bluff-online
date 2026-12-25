"use client";

import type { ThreeEvent } from "@react-three/fiber";
import { useRef } from "react";
import BluffTunes from "./buildings/BluffTunes";
import { bluffTunes, type BuildingData } from "@/data/town";
import { enterStreetInFront } from "@/lib/enterBuildingStreet";
import { useGameStore } from "@/state/gameStore";
import { MAIN_STREET_IDS } from "@/components/scene/DoorWalkway";
import NorthFacilityBuilding from "@/components/scene/buildings/NorthFacilityBuilding";
import AquaticsCentreBuilding from "@/components/scene/buildings/AquaticsCentreBuilding";
import MainStreetBuilding from "@/components/scene/buildings/MainStreetBuilding";
import TownBusinessBuilding from "@/components/scene/buildings/TownBusinessBuilding";


const TOWN_BUSINESS_IDS = new Set([
  "LB-COPSHOP-001",
  "LB-JAIL-001",
  "LB-MEDICAL-001",
  "LB-TOWNHALL-001",
  "LB-HOME-001",
  "LB-HOME-002",
  "LB-DUMPHOUSE-001",
  "LB-BARN-001",
  "LB-BARN-002",
  "LB-HOME-003",
  "LB-HOME-004",
  "LB-GROCERY-001",
  "LB-PHARMACY-001",
  "LB-FIREHALL-001",
  "LB-POST-001",
  "LB-DENTIST-001",
  "LB-VET-001",
  "LB-FUNERAL-001",
  "LB-LAUNDRY-001",
  "LB-BAKERY-001",
  "LB-COFFEE-001",
  "LB-PIZZA-001",
  "LB-BURGER-001",
  "LB-ICECREAM-001",
  "LB-CHINESE-001",
  "LB-BUTCHER-001",
  "LB-CLOTHING-001",
  "LB-SHOE-001",
  "LB-FURNITURE-001",
  "LB-APPLIANCE-001",
  "LB-ELECTRONICS-001",
  "LB-OUTDOOR-001",
  "LB-AUTOPARTS-001",
  "LB-TIRE-001",
  "LB-CARWASH-001",
  "LB-USEDCAR-001",
  "LB-TAXI-001",
  "LB-BUSDEPOT-001",
  "LB-HOTEL-001",
  "LB-INSURANCE-001",
  "LB-ACCOUNTANT-001",
  "LB-LAWYER-001",
  "LB-NEWSPAPER-001",
  "LB-RADIO-001",
  "LB-JEWELRY-001",
  "LB-FLORIST-001",
  "LB-PHOTO-001",
  "LB-PRINT-001",
  "LB-BUILDSUPPLY-001",
  "LB-PLUMBING-001",
  "LB-ELECTRICAL-001",
  "LB-GARDEN-001",
  "LB-PET-001",
  "LB-SMOKE-001",
  "LB-ARCADE-001",
  "LB-BOWLING-001",
  "LB-POOL-001",
  "LB-THEATER-001",
  "LB-BINGO-001",
  "LB-GYM-001",
  "LB-TATTOO-001",
  "LB-SPA-001",
  "LB-TRAVEL-001",
  "LB-STORAGE-001",
  "LB-DONUTS-001",
  "LB-CHICKEN-001",
  "LB-FISH-001",
]);

export default function Building({ building }: { building: BuildingData }) {
  const start = useRef<[number, number] | null>(null);
  const [x, , z] = building.position;
  const [width, height, depth] = building.size;
  const isMainStreet = MAIN_STREET_IDS.has(building.id);
  const isAquaticsCentre = building.id === "LB-COMMUNITY-001";
  const isTownBusiness = TOWN_BUSINESS_IDS.has(building.id);

  const onPointerDown = (event: ThreeEvent<PointerEvent>) => {
    event.stopPropagation();
    start.current = [event.clientX, event.clientY];
  };

  const onPointerUp = (event: ThreeEvent<PointerEvent>) => {
    event.stopPropagation();
    if (!start.current) return;
    const distance = Math.hypot(event.clientX - start.current[0], event.clientY - start.current[1]);
    start.current = null;
    if (distance <= 5 && useGameStore.getState().mode === "aerial") enterStreetInFront(building.id, "directory", event.nativeEvent);
  };

  if (building.id === "LB-HOSPITAL-001" || building.id === "LB-SOCKFACTORY-001") return (
    <NorthFacilityBuilding building={building} onPointerDown={onPointerDown} onPointerUp={onPointerUp} />
  );

  if (building.id === bluffTunes.id) return (
    <group onPointerDown={onPointerDown} onPointerUp={onPointerUp}><BluffTunes /></group>
  );

  return (
    <group>
      <mesh position={[x, 0.075, z]}>
        <boxGeometry args={[width + 0.6, 0.15, depth + 0.6]} />
        <meshStandardMaterial color="#262626" />
      </mesh>

      {isMainStreet ? (
        <MainStreetBuilding building={building} onPointerDown={onPointerDown} onPointerUp={onPointerUp} />
      ) : isAquaticsCentre ? (
        <AquaticsCentreBuilding building={building} onPointerDown={onPointerDown} onPointerUp={onPointerUp} />
      ) : isTownBusiness ? (
        <TownBusinessBuilding building={building} onPointerDown={onPointerDown} onPointerUp={onPointerUp} />
      ) : (
        <mesh position={[x, height / 2, z]} onPointerDown={onPointerDown} onPointerUp={onPointerUp}>
          <boxGeometry args={[width, height, depth]} />
          <meshStandardMaterial color={building.color} />
        </mesh>
      )}
    </group>
  );
}
