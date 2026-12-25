"use client";

import { captureEntryMouse } from "@/lib/gameMouseLock";
import { bluffTunes, townData, tunesFront } from "@/data/town";
import { isSouthTreeLotId } from "@/lib/southDecor";
import { useGameStore } from "@/state/gameStore";

const FRONT_CLEARANCE = 3.2;
const PLAYER_RADIUS = 0.4;

function isBlocked(x: number, z: number) {
  return townData.buildings.some((building) => {
    const [buildingX, , buildingZ] = building.position;
    const [width, , depth] = building.size;
    return Math.abs(x - buildingX) < width / 2 + PLAYER_RADIUS && Math.abs(z - buildingZ) < depth / 2 + PLAYER_RADIUS;
  });
}

function rowFacesNorth(z: number) {
  if (z < 0) {
    const phase = ((-z - 12) % 32 + 32) % 32;
    return phase < 8 || phase > 24;
  }
  const rowIndex = Math.round((32 - z) / 16);
  return Math.abs(rowIndex) % 2 === 1;
}

export function enterStreetInFront(propertyId: string, source: "directory" | "exit" = "directory", event?: MouseEvent) {
  if (isSouthTreeLotId(propertyId)) return false;

  const building = townData.buildings.find((item) => item.id === propertyId);
  const property = building ?? townData.lots.find((item) => item.id === propertyId);

  if (!property) return false;

  const [x, , z] = property.position;
  const [, , depth] = property.size;
  const remote = propertyId === "LB-HOSPITAL-001" || propertyId === "LB-SOCKFACTORY-001";
  const mapLimit = remote ? 355 : townData.groundSize / 2 - 1;
  // The aquatics centre faces south regardless of the surrounding row.
  const exiting = source === "exit";
  const pool = exiting && propertyId === "LB-COMMUNITY-001";
  const motel = exiting && propertyId === "LB-HOME-004";
  const closedFacility = propertyId === "LB-HOSPITAL-001" || propertyId === "LB-SOCKFACTORY-001";
  const faceNorth = !!building && !pool && !closedFacility && rowFacesNorth(z);
  const clearance = !exiting ? (closedFacility ? 1.3 : FRONT_CLEARANCE) : pool ? 9 : motel ? 7 : 5.5;
  const halfDepth = motel ? 2.4 : depth / 2;
  const direction = faceNorth ? -1 : 1;
  let spawnZ = Math.max(
    -mapLimit,
    Math.min(mapLimit, z + direction * (halfDepth + clearance)),
  );

  while (spawnZ > -mapLimit && spawnZ < mapLimit && isBlocked(x, spawnZ)) {
    spawnZ = Math.max(-mapLimit, Math.min(mapLimit, spawnZ + direction));
  }

  if (typeof document !== "undefined" && document.pointerLockElement && document.pointerLockElement.id !== "loogans-game-root") {
    document.exitPointerLock();
  }

  const state = useGameStore.getState();
  const tunes = propertyId === bluffTunes.id;
  const entry: [number, number, number] = tunes
    ? [tunesFront - 8.5, townData.streetSpawn[1], z]
    : [x, townData.streetSpawn[1], spawnZ];
  state.setSelectedId(null);
  state.setStreetEntry(entry);
  state.setStreetEntryYaw(tunes ? -Math.PI / 2 : faceNorth ? Math.PI : 0);
  if (event) captureEntryMouse(event);
  state.setMode("street");
  return true;
}
