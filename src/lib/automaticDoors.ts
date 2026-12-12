import { townData } from "@/data/town";
import { useGameStore } from "@/state/gameStore";
import { enterInterior, isInteriorShopId } from "@/lib/enterInterior";

export type AutomaticDoorSpec = { id: string; x: number; z: number; direction: 1 | -1; width: number; height: number };
const MAIN_STREET = new Set(["LB-LIQUOR-001", "LB-HARDWARE-001", "LB-GAS-001", "LB-TAVERN-001", "LB-REPAIR-001"]);
export const automaticDoors: AutomaticDoorSpec[] = townData.buildings.filter(b => MAIN_STREET.has(b.id) && isInteriorShopId(b.id)).map(b => ({
  id: b.id, x: b.position[0], z: b.position[2] + b.size[2] / 2, direction: 1, width: 1.1, height: 2.3,
}));
let enteredDoor: AutomaticDoorSpec | null = null;
export function tryAutomaticEntry(x: number, z: number, dx: number, dz: number) {
  for (const door of automaticDoors) {
    const distance = (z - door.z) * door.direction;
    const nextDistance = (z + dz - door.z) * door.direction;
    if (dz * door.direction < -0.001 && distance >= 0.39 && nextDistance <= 0.75 && Math.abs(x + dx - door.x) <= door.width / 2) {
      if (enterInterior(door.id)) { enteredDoor = door; return true; }
    }
  }
  return false;
}
export function tryAutomaticExit(x: number, z: number, dx: number, dz: number, halfDepth: number, radius: number) {
  const state = useGameStore.getState();
  if (dz <= 0 || z + dz < halfDepth - radius - 0.08 || Math.abs(x + dx) > 0.8) return false;
  const door = enteredDoor?.id === state.interiorId ? enteredDoor : automaticDoors.find(d => d.id === state.interiorId);
  if (!door) return false;
  enteredDoor = null;
  state.setSelectedId(null);
  state.setInteriorId(null);
  state.setStreetEntry([door.x, townData.streetSpawn[1], door.z + door.direction * 1.6]);
  state.setStreetEntryYaw(door.direction === 1 ? Math.PI : 0);
  state.setMode("street");
  return true;
}
