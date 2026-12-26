import { rowFacesNorth, MOTEL_DEPTH, MOTEL_UNIT_XS, MAIN_STREET_IDS, standardDoorX } from "@/lib/buildingFacing";
export { rowFacesNorth, MOTEL_DEPTH, MOTEL_UNIT_XS, standardDoorX };
import { bluffTunes, townData, tunesDoorWidth, tunesFront } from "@/data/town";
import { useGameStore } from "@/state/gameStore";
import { enterInterior, exitInterior, isInteriorShopId } from "@/lib/enterInterior";

export type AutomaticDoorSpec = { id: string; x: number; z: number; direction: 1 | -1; width: number; height: number; unit?: number };
const MAIN_STREET = new Set([...MAIN_STREET_IDS].filter(id=>id!=="LB-BARBER-001"));
const STANDARD_BUSINESSES = new Set([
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
  "LB-FISH-001"
]);
export const automaticDoors: AutomaticDoorSpec[] = townData.buildings.filter(b => (MAIN_STREET.has(b.id) || STANDARD_BUSINESSES.has(b.id)) && isInteriorShopId(b.id)).map(b => {
  const main = MAIN_STREET.has(b.id);
  const direction: 1 | -1 = main || !rowFacesNorth(b.position[2]) ? 1 : -1;
  if (b.id === "LB-THEATER-001") {
    return { id: b.id, x: b.position[0], z: b.position[2] + direction * b.size[2] / 2, direction, width: 1.9, height: 2.3 };
  }
  return { id: b.id, x: b.position[0] + (main ? 0 : direction * standardDoorX(b.size[0])), z: b.position[2] + direction * b.size[2] / 2, direction, width: main ? 1.1 : 0.92, height: 2.3 };
});

const motel = townData.buildings.find(b => b.id === "LB-HOME-004");
if (motel) {
  const direction: 1 | -1 = rowFacesNorth(motel.position[2]) ? -1 : 1;
  MOTEL_UNIT_XS.forEach((offset, index) => automaticDoors.push({
    id: motel.id, unit: index + 1, x: motel.position[0] + direction * offset,
    z: motel.position[2] + direction * MOTEL_DEPTH / 2, direction, width: 0.9, height: 2.15,
  }));
}
const aquatics = townData.buildings.find(b => b.id === "LB-COMMUNITY-001");
if (aquatics) automaticDoors.push({
  id: aquatics.id, x: aquatics.position[0], z: aquatics.position[2] + aquatics.size[2] / 2,
  direction: 1, width: 2.4, height: 2.9,
});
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
