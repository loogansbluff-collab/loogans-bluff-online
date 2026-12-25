import { townData } from "@/data/town";
import { MOTEL_UNIT_XS, MOTEL_DEPTH, rowFacesNorth, standardDoorX } from "@/lib/automaticDoors";
import { STREET_WIDTH } from "@/lib/streetDimensions";
import { crossStreets, sidewalkReach } from "@/lib/streetLayout";

export const MAIN_STREET_IDS = new Set([
  "LB-BARBER-001",
  "LB-LIQUOR-001",
  "LB-HARDWARE-001",
  "LB-GAS-001",
  "LB-TAVERN-001",
  "LB-REPAIR-001",
]);

// The west-facing music hall, aquatics parking aisle and remote hospital and factory have custom paving.
export function doorWalkways() {
  return townData.buildings.flatMap(b => {
    if (b.id === "LB-TUNES-001" || b.id === "LB-COMMUNITY-001" || b.id === "LB-SOCKFACTORY-001" || b.id === "LB-HOSPITAL-001") return [];
    const [x, , z] = b.position;
    const main = MAIN_STREET_IDS.has(b.id);
    const motel = b.id === "LB-HOME-004";
    const theatre = b.id === "LB-THEATER-001";
    const dir = main || !rowFacesNorth(z) ? 1 : -1;
    const depth = motel ? MOTEL_DEPTH : b.size[2];
    const start = z + dir * (depth / 2 + (motel ? 0.65 : 0.3));
    const distance = Math.min(...crossStreets.map(road => dir * (road - start)).filter(d => d > 0));
    const length = distance - STREET_WIDTH / 2 - sidewalkReach;
    if (!Number.isFinite(length) || length <= 0) return [];
    const offsets = motel ? MOTEL_UNIT_XS : [main || theatre ? 0 : standardDoorX(b.size[0])];
    return offsets.map(offset => ({
      id: b.id, x: x + dir * offset, z: start + dir * length / 2,
      width: theatre ? 1.95 : 1.2, length,
    }));
  });
}
