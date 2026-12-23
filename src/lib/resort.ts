import { EAST_BRIDGE_Z } from "./eastLake";

// The north plot can spread around the head of the lake. Keep the compact
// southeast corner free for the casino forecourt and parking.
// Planning envelopes only, without fences or invisible travel restrictions.
// Both include their access roads. Leave the junction clear between them.
export const resortPlots = {
  golf: { minX: 165, maxX: 196, minZ: -194, maxZ: -74 },
  casino: { minX: 161, maxX: 196, minZ: -60, maxZ: -25 },
} as const;

export const junctionX = 167.5;
export const golfEnd = EAST_BRIDGE_Z - 35;
export const casinoEnd = EAST_BRIDGE_Z + 24;
export const islandX = junctionX + 6;
export const islandRadius = [2.25, 6.2] as const;
export const trees = [
  golfEnd + 4,
  golfEnd + 13,
  golfEnd + 22,
  casinoEnd - 12,
  casinoEnd - 4,
];

export function inResortPlanting(x: number, z: number) {
  if (x < junctionX + 3) return false;
  const [rx, rz] = islandRadius;
  if (
    ((x - islandX) / (rx + 0.3)) ** 2 +
      ((z - EAST_BRIDGE_Z) / (rz + 0.3)) ** 2 <=
    1
  )
    return true;
  return (
    Math.abs(x - islandX) < 0.55 &&
    trees.some((t) => (x - islandX) ** 2 + (z - t) ** 2 < 0.55 ** 2)
  );
}
