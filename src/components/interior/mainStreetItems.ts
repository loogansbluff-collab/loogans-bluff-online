import { Box3, Vector3 } from "three";
import type { Vec3 } from "@/data/town";

// Local origin is the bottom centre. Size includes small aiming allowances.
export function item(
  model: string,
  name: string,
  find: string,
  key: "Q" | "G",
  position: Vec3,
  size: Vec3,
  turn = 0,
  solid = true,
) {
  const [x, y, z] = position;
  const [w, h, d] = size;
  const swap = Math.abs(turn) % 2 === 1;
  const box = new Box3().setFromCenterAndSize(
    new Vector3(x, y + h / 2, z),
    new Vector3(swap ? d : w, h, swap ? w : d),
  );
  return { model, name, find, key, position, turn, box, solid };
}
export type ShopItem = ReturnType<typeof item>;
// Each row is Larry, Barry, Garry. Quarter turns face the models into the room.
export const mainStreet: Record<
  string,
  readonly [ShopItem, ShopItem, ShopItem]
> = {
  "LB-BARBER-001": [
    item(
      "toolbox",
      "Barber toolbox",
      "A pair of left-handed scissors",
      "Q",
      [-4.44, 0.9, 2.27],
      [1.04, 0.65, 0.61],
      1,
    ),
    item(
      "dryer",
      "Electric hair dryer",
      "A scorched extension cord",
      "Q",
      [3.82, 1.1, 2.15],
      [1, 0.91, 0.58],
      -1,
    ),
    item(
      "hair",
      "Hair clippings",
      "Garry’s last three hairs",
      "Q",
      [-1.86, 0, -1.37],
      [1.1, 0.27, 0.84],
      0,
      false,
    ),
  ],
  "LB-LIQUOR-001": [
    item(
      "barrel",
      "Whiskey barrel",
      "A cork from 1965",
      "G",
      [4.06, 0, 0.37],
      [1.08, 1.36, 1.08],
    ),
    item(
      "cooler",
      "Beer cooler compressor",
      "A frozen bottle cap",
      "G",
      [2.67, 0, 4.99],
      [1.46, 1.26, 0.96],
      2,
    ),
    item(
      "ice",
      "Ice bucket",
      "A chilled set of car keys",
      "G",
      [-3.84, 0, 3.84],
      [0.98, 0.87, 0.98],
    ),
  ],
  "LB-HARDWARE-001": [
    item(
      "crate",
      "Nailed shipping crate",
      "A lifetime supply of bent nails",
      "Q",
      [-3.68, 0, 3.62],
      [1.34, 1.1, 1.03],
      1,
    ),
    item(
      "air",
      "Air compressor",
      "A pressure gauge stuck at zero",
      "G",
      [2.13, 0, -0.94],
      [1.68, 1.29, 0.94],
    ),
    item(
      "sack",
      "Sawdust bag",
      "A carpenter’s pencil",
      "Q",
      [3.93, 0, 3.19],
      [0.96, 1.03, 0.96],
    ),
  ],
  "LB-GAS-001": [
    item(
      "smokes",
      "Locked cigarette cabinet",
      "An expired lottery ticket",
      "Q",
      [-4.66, 0.94, 3.23],
      [1.39, 1.25, 0.46],
      1,
    ),
    item(
      "pump",
      "Fuel pump assembly",
      "A receipt for 39-cent gas",
      "G",
      [3.82, 0, 3.44],
      [1.33, 1.88, 0.86],
      -1,
    ),
    item(
      "grit",
      "Oil absorbent granules",
      "A lost dipstick",
      "Q",
      [-2.33, 0, -2.76],
      [1.21, 0.44, 0.9],
    ),
  ],
  "LB-TAVERN-001": [
    item(
      "dart",
      "Dartboard cabinet",
      "A dart with Larry’s name on it",
      "Q",
      [4.71, 1.02, 3.74],
      [1.45, 1.45, 0.36],
      -1,
    ),
    item(
      "tap",
      "Beer dispensing tap",
      "A brass keg key",
      "G",
      [-4.45, 1.09, -2.55],
      [1.02, 1.13, 0.63],
      1,
    ),
    item(
      "nuts",
      "Peanut bowl",
      "A championship ring",
      "Q",
      [4.43, 1.09, 0.42],
      [0.73, 0.44, 0.73],
    ),
  ],
  "LB-REPAIR-001": [
    item(
      "chest",
      "Antique treasure chest",
      "Grandma’s gold teeth",
      "Q",
      [-2.04, 0, -1.54],
      [1.43, 1.05, 0.94],
    ),
    item(
      "jukebox",
      "Broken jukebox",
      "Barry’s first single",
      "Q",
      [-4.08, 0, 3.61],
      [1.38, 2.05, 0.9],
      1,
    ),
    item(
      "tank",
      "Fish aquarium",
      "A gold-plated fishing lure",
      "G",
      [3.96, 0, 2.91],
      [1.93, 1.66, 0.88],
      -1,
    ),
  ],
};
export function blocksMainStreet(id: string | null, x: number, z: number) {
  return (
    !!id &&
    !!mainStreet[id]?.some(
      ({ solid, box: { min, max } }) =>
        solid &&
        x > min.x - 0.36 &&
        x < max.x + 0.36 &&
        z > min.z - 0.36 &&
        z < max.z + 0.36,
    )
  );
}
