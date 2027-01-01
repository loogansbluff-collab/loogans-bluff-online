import { bluffTunes, tunesDoorWidth, tunesFront } from "@/data/town";
import { automaticDoors, openBusinessDoorAt,barberDoorFocus } from "./businessDoorSpecs";
export { automaticDoors, type AutomaticDoorSpec } from "./businessDoorSpecs";
export { rowFacesNorth, MOTEL_DEPTH, MOTEL_UNIT_XS, standardDoorX } from "@/lib/buildingFacing";
import { useGameStore } from "@/state/gameStore";
import { enterInterior, exitInterior } from "@/lib/enterInterior";

export function tryOpenBusinessDoorEntry(x:number,z:number){
  const state=useGameStore.getState();
  if(state.mode!=="street"||Date.now()<state.businessEntryLockUntil)return false;
  const door=openBusinessDoorAt(x,z);
  return !!door&&(door.id!=="LB-BARBER-001"||barberDoorFocus.active)&&enterInterior(door.id,door.unit);
}
export function tryAutomaticEntry(x: number, z: number, dx: number, dz: number, lastWalkX=0,lastWalkZ=0) {
  // The lakeside venue faces west, unlike the north/south storefronts.
  if (dx > 0 && x <= tunesFront - 0.39 && x + dx >= tunesFront - 0.75 &&
      Math.abs(z + dz - bluffTunes.position[2]) <= tunesDoorWidth / 2) {
    return enterInterior(bluffTunes.id,undefined,lastWalkZ===0?null:lastWalkZ>0?Math.PI:0);
  }
  for (const door of automaticDoors) {
    const distance = (z - door.z) * door.direction;
    const nextDistance = (z + dz - door.z) * door.direction;
    if (dz * door.direction < -0.001 && distance >= 0.39 && nextDistance <= 0.75 && Math.abs(x + dx - door.x) <= door.width / 2) {
      const exitYaw=lastWalkX===0?null:lastWalkX>0?-Math.PI/2:Math.PI/2;
      if (enterInterior(door.id, door.unit,exitYaw)) return true;
    }
  }
  return false;
}
export function tryAutomaticExit(x: number, z: number, dx: number, dz: number, halfDepth: number, radius: number) {
  if (dz <= 0 || z + dz < halfDepth - radius - 0.08 || Math.abs(x + dx) > 0.8) return false;
  return exitInterior();
}
export { exitInterior as exitThroughAutomaticDoor };

export function nearestMotelUnit(x: number) {
  let distance = Infinity;
  let unit: number | undefined;
  for (const door of automaticDoors) {
    if (door.id !== "LB-HOME-004" || Math.abs(door.x - x) >= distance) continue;
    distance = Math.abs(door.x - x);
    unit = door.unit;
  }
  return unit;
}
