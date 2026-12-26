export function rowFacesNorth(z: number) {
  if (z < 0) {
    const phase = (((-z - 12) % 32) + 32) % 32;
    return phase < 8 || phase > 24;
  }
  return Math.abs(Math.round((32 - z) / 16)) % 2 === 1;
}
export const MOTEL_DEPTH = 4.8;

export const MAIN_STREET_IDS = new Set([
  "LB-BARBER-001","LB-LIQUOR-001","LB-HARDWARE-001","LB-GAS-001","LB-TAVERN-001","LB-REPAIR-001",
]);
export const MOTEL_UNIT_XS = [-4.66,-2.66,-0.66,1.34,3.34,5.34] as const;
export function standardDoorX(width:number){return width>4.5?width*.28:width*.25;}
