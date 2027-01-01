"use client";

import { enterStreetInFront } from "@/lib/enterBuildingStreet";
import { useGameStore } from "@/state/gameStore";
import { residentialPilot,residentialPilotEnabled } from "@/data/residentialPreview";
import { residentialExitPose } from "@/lib/residentialDoors";
import { isStreetBlocked } from "@/lib/streetCollision";
import { fuelShopStation,fuelStationExitPose } from "@/lib/fuelStationDoors";
import { townData } from "@/data/town";

export const INTERIOR_SHOP_IDS = new Set<string>([
  "LB-TUNES-001",
  "LB-BARBER-001",
  "LB-LIQUOR-001",
  "LB-HARDWARE-001",
  "LB-GAS-001",
  "LB-TAVERN-001",
  "LB-REPAIR-001",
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
  "LB-COMMUNITY-001",
]);

export function isInteriorShopId(id: string) {
  return !!fuelShopStation(id)||INTERIOR_SHOP_IDS.has(id)||(residentialPilotEnabled()&&!!residentialPilot(id));
}

export function enterInterior(id: string, unit?: number, exitYaw?: number|null) {
  const state = useGameStore.getState();
  if (state.mode !== "street" || Date.now()<state.businessEntryLockUntil || !isInteriorShopId(id)) return false;

  if (residentialPilot(id)&&(!state.residentialTestEnabled||state.inventoryStatus!=="ready"))return false;

  if (typeof document !== "undefined" && document.pointerLockElement && document.pointerLockElement.id !== "loogans-game-root") {
    document.exitPointerLock();
  }

  state.setSelectedId(null);
  state.setInteriorId(id, unit, exitYaw);
  state.setMode("interior");
  return true;
}

export function exitInterior() {
  const state = useGameStore.getState();
  const interiorId = state.interiorId;
  if (state.mode !== "interior" || !interiorId || !isInteriorShopId(interiorId)) return false;

  const station=fuelShopStation(interiorId);
  if(station){
    const pose=fuelStationExitPose(station,isStreetBlocked);if(!pose)return false;
    const entry:[number,number,number]=[pose.x,townData.streetSpawn[1],pose.z];
    useGameStore.setState({interiorId:null,interiorUnit:undefined,interiorExitYaw:null,selectedId:null,streetEntry:entry,streetEntryYaw:pose.yaw,walkingView:"third",businessEntryLockUntil:Date.now()+1200,playerPosition:[pose.x,entry[1]+pose.y,pose.z],mode:"street"});
    return true;
  }
  const home=residentialPilot(interiorId);
  if(home){
    const pose=residentialExitPose(home.lot);if(!pose)return false;
    const entry:[number,number,number]=[pose.x,townData.streetSpawn[1],pose.z];
    useGameStore.setState({interiorId:null,interiorUnit:undefined,interiorExitYaw:null,selectedId:null,streetEntry:entry,streetEntryYaw:pose.yaw,walkingView:"third",businessEntryLockUntil:Date.now()+1200,playerPosition:[pose.x,entry[1]+pose.y,pose.z],mode:"street"});
    return true;
  }
  const unit=state.interiorUnit;
  if(!enterStreetInFront(interiorId,"exit",undefined,unit,state.interiorExitYaw))return false;
  state.setInteriorId(null);
  return true;
}
