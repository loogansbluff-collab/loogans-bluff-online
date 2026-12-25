"use client";

import { townData } from "@/data/town";
import { captureEntryMouse } from "@/lib/gameMouseLock";
import { gyros } from "@/lib/gyroBoarding";
import { isStreetBlocked } from "@/lib/streetCollision";
import { getWestAirportAircraftPose, overWestAirportApron, westAirport } from "@/lib/westWorld";
import { useGameStore } from "@/state/gameStore";

// Temporary developer shortcut. Deliberately not enabled on the public
// domain or Vercel production domains, even if this code is later merged.
const testHost="loogans-bluff-online-git-test-gyro-ref-c258be-loogansbluff-1886.vercel.app";
export function airportTestSpawnEnabled(hostname=typeof window!=="undefined"?window.location.hostname:""){
  return hostname===testHost || (process.env.NEXT_PUBLIC_AIRPORT_TEST_BUILD==="1"&&hostname.endsWith(".vercel.app")) || (process.env.NODE_ENV==="development"&&(hostname==="localhost"||hostname==="127.0.0.1"));
}

export function findAirportTestSpawn(){
  for(const original of gyros){
    const craft=getWestAirportAircraftPose(original);
    if(!overWestAirportApron(craft.x,craft.z))continue;
    const c=Math.cos(craft.yaw),s=Math.sin(craft.yaw);
    for(const side of [-1,1]){
      // Stand just outside the cabin, at its door instead of in its nose,
      // facing inward so W walks through the automatic boarding threshold.
      const x=craft.x+side*3.1*c+.47*s;
      const z=craft.z-side*3.1*s+.47*c;
      if(!overWestAirportApron(x,z)||isStreetBlocked(x,z))continue;
      const yaw=Math.atan2(side*c,-side*s);
      return {x,z,yaw};
    }
  }
  // If all aircraft are parked elsewhere, retain a safe apron spawn.
  const x=(westAirport.minX+westAirport.maxX)/2;
  const z=(westAirport.minZ+westAirport.maxZ)/2;
  for(const offset of [0,5,-5,10,-10]){
    if(!isStreetBlocked(x+offset,z))return {x:x+offset,z,yaw:0};
  }
  return null;
}

export function enterAirportTestSpawn(event?:MouseEvent){
  if(!airportTestSpawnEnabled()||useGameStore.getState().mode!=="aerial")return false;
  const spawn=findAirportTestSpawn();
  if(!spawn)return false;
  if(typeof document!=="undefined"&&document.pointerLockElement&&document.pointerLockElement.id!=="loogans-game-root")document.exitPointerLock();
  const state=useGameStore.getState();
  state.setSelectedId(null);
  state.setStreetEntry([spawn.x,townData.streetSpawn[1],spawn.z]);
  state.setStreetEntryYaw(spawn.yaw);
  if(event)captureEntryMouse(event);
  state.setMode("street");
  return true;
}
