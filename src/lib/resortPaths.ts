import {
  EAST_BRIDGE_EAST_X as start,
  EAST_BRIDGE_Z as center,
} from "./eastLake";
import { junctionX as mid, casinoEnd, GOLF_ROAD_END_Z } from "./resort";
import { casinoX, front } from "./casino";
import { course } from "./golf";
import { onGolfCartPath } from "./golfCartPaths";

export const forecourtWidth = 13;
export const warnings: [number, number, number, string, string][] = [
  [171.7, -82, -0.69, "STAY OFF THE GRASS", "Or we’ll mow you down."],
  [171.7, -52, -2.45, "STAY ON THE PATH", "You’ll lose enough inside."],
  [
    170,
    -158,
    Math.PI / 2,
    "BEWARE OF BEARS",
    "You only have to outrun your friends.",
  ],
  [205, -343, 0, "COUGAR COUNTRY", "Some even have four legs."],
  [
    338,
    -343,
    0,
    "WARNING • WILDLIFE",
    "Hear growling? It’s probably too late.",
  ],
  [
    388,
    -239,
    -Math.PI / 2,
    "BEARS IN AREA",
    "Don’t feed them. They like the chase.",
  ],
  [
    388,
    -126,
    -Math.PI / 2,
    "ENTER AT YOUR OWN RISK",
    "Our search and rescue team is still missing.",
  ],
];

// Match the widening bridge road and quadratic shoulders in ResortEntrance.
function bridgeApproach(x: number, z: number) {
  const offset = Math.abs(z - center);
  const turn = mid - 7;
  if (x <= turn) return offset <= 2.05 + (0.7 * (x - start)) / (turn - start);
  if (x >= mid - 3) return false;
  const t = 1 - Math.sqrt((mid - 3 - x) / 4);
  return offset <= 2.75 + 0.5 * t + 3.75 * t * t;
}

export function offResortPath(x: number, z: number) {
  if (x < start) return false;
  if (x <= mid + 3 && x >= mid - 3 && z >= GOLF_ROAD_END_Z && z <= center)
    return false;
  if (x < mid - 3 && z <= center && bridgeApproach(x, z)) return false;
  if (x>=175&&onGolfCartPath(x,z)) return false;
  // Only the clubhouse drive crosses the strip between the road and open grounds.
  if (x >= mid + 3 && x <= 179 && z >= -94 && z <= -89) return false;
  if (
    x >= course.west - 5 &&
    x <= course.east + 6 &&
    z >= course.north - 6 &&
    z <= -78 &&
    (x >= 179 || z <= course.south)
  ) {
    return warnings.some(
      ([sx, sz]) => Math.abs(sx - x) < 0.4 && Math.abs(sz - z) < 0.4,
    );
  }
  // The new front footpath is handled by onResortRoadWalk. Do not preserve
  // the former wide asphalt corridor as a hidden off-road shortcut.
  return !(
    Math.abs(x - casinoX) <= forecourtWidth / 2 &&
    z >= casinoEnd + 6 &&
    z <= front
  );
}
