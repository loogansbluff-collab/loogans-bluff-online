import { Box3, Vector3 } from "three";
import type { Vec3 } from "@/data/town";
import { item } from "./mainStreetItems";

export const laundryId = "LB-LAUNDRY-001";
export const stations = Array.from({ length: 6 }, (_, i) => -3.9 + 1.34 * i);
export const machineX = 4.24;
export const tables = [
  [-1.58, -0.87],
  [1.58, 1.07],
];
export const baskets: Vec3[] = [
  [-3.12, 0, 4.64],
  [1.58, 1.01, 1.55],
  [2.32, 0, -4.78],
];
export const laundryItems = [
  item(
    "coinSlide",
    "Dryer #4 coin compartment",
    "A handful of quarters",
    "Q",
    [machineX - 0.663, 1.19, stations[3] + 0.313],
    [0.47, 0.36, 0.15],
    -1,
    false,
  ),
  item(
    "washer",
    "Washing machine #2",
    "A missing drain plug",
    "G",
    [-machineX, 0, stations[1]],
    [1.29, 1.62, 1.31],
    1,
  ),
  item(
    "laundry",
    "Laundry basket #3",
    "The other sock",
    "G",
    baskets[2],
    [1.16, 0.88, 0.8],
  ),
];
function footprint(x: number, z: number, w: number, d: number, h: number) {
  return new Box3().setFromCenterAndSize(
    new Vector3(x, h / 2, z),
    new Vector3(w, h, d),
  );
}
// Furniture blocks both movement and searches through solid objects.
// The searchable washer and last basket use their own hit boxes.
export const fixtures = [
  ...stations.map((z) => footprint(machineX, z, 1.27, 1.29, 1.62)),
  ...stations
    .filter((z) => z !== stations[1])
    .map((z) => footprint(-machineX, z, 1.27, 1.29, 1.62)),
  ...tables.map(([x, z]) => footprint(x, z, 1.18, 2.14, 1.01)),
  ...baskets
    .slice(0, 2)
    .map(([x, y, z]) => footprint(x, z, 1.16, 0.8, 0.88 + y)),
  footprint(-2.83, -5.44, 2.03, 0.76, 2.15),
  footprint(0, -5.32, 2.48, 0.82, 1.15),
  footprint(3.86, 4.98, 0.86, 0.86, 1.02),
  footprint(-1.76, 2.24, 0.53, 0.54, 0.85),
];
export function laundryBlocked(x: number, z: number) {
  return fixtures.some(
    ({ min, max }) =>
      x > min.x - 0.36 &&
      x < max.x + 0.36 &&
      z > min.z - 0.36 &&
      z < max.z + 0.36,
  );
}
