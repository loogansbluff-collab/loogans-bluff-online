import { item, type ShopItem } from "../mainStreetItems";
import { design } from "./catalogue";

function prop(
  code: string,
  x: number,
  z: number,
  turn: number,
  find = "",
  key: "Q" | "G" = "Q",
  y = 0,
) {
  const { size, name } = design(code);
  return item("shop/" + code, name, find, key, [x, y, z], size, turn);
}

type Venue = { targets: [ShopItem, ShopItem, ShopItem]; decor: ShopItem[] };
// Search order is Larry, Barry, Garry. Keep screen triggers and exit lanes clear.
export const venues: Record<string, Venue> = {
  "LB-THEATER-001": {
    targets: [
      prop("stubs", 2.18, 5.37, 2, "A torn premiere ticket"),
      prop("projector", 4.24, 3.85, -1, "A spare projector bulb", "G"),
      prop("sweets", -3.46, 5.16, 0, "A gold-wrapped caramel", "G", 1.08),
    ],
    decor: [
      prop("film", -4.22, -3.86, 1),
      prop("film", 4.22, -3.86, -1),
      prop("velvet", 3.67, 5.43, 2),
      prop("velvet", -2.94, -4.44, 0),
      prop("velvet", 2.94, -4.44, 0),
    ],
  },
  "LB-TUNES-001": {
    targets: [
      prop("flight", -3.59, 5.26, 2, "An all-access pass"),
      prop("console", 4.08, 0.04, -1, "A gold audio adapter", "G"),
      prop("vinyl", -4.09, -1.85, 1, "A signed first pressing", "G"),
    ],
    decor: [
      prop("keysStage", -4.06, 0.34, 1),
      prop("guitar", -4.07, 2.22, 1),
      prop("drums", 4.03, 2.72, -1),
      prop("guitar", 4.04, -2.07, -1),
      prop("speakers", -2.02, 5.31, 2),
    ],
  },
  "LB-COMMUNITY-001": {
    targets: [
      prop("lockers", -11.14, 10.6, 1, "A brass locker tag"),
      prop("filterPump", 10.99, -11.8, -1, "A pressure gauge", "G"),
      prop("floatCart", 7.85, 11.75, 0, "A rubber duck", "G"),
    ],
    decor: [
      prop("lockers", -11.14, 12.39, 1),
      prop("lockers", -11.14, 14.18, 1),
      prop("rescue", -8.58, -3, 1),
      prop("rescue", 8.68, 4.65, -1),
      prop("kickboards", -11.05, -10.9, 1),
      prop("kickboards", 11.06, 10.65, -1),
      prop("towels", 5.12, 16.97, 2),
      prop("towels", -5.12, 16.97, 2),
      prop("floatCart", -7.88, -12.44, 0),
      ...[-1, 1].flatMap((s) =>
        [-12, 12].map((z) =>
          item(
            "bench",
            "Poolside bench",
            "",
            "Q",
            [s * 4.62, 0, z],
            [1.81, 1.12, 0.79],
            z > 0 ? 2 : 0,
          ),
        ),
      ),
    ],
  },
};
export function venueBlocked(id: string, x: number, z: number) {
  const room = venues[id];
  const r = id === "LB-COMMUNITY-001" ? 0.45 : 0.35;
  const inside = ({ box: { min, max } }: ShopItem) =>
    x > min.x - r && x < max.x + r && z > min.z - r && z < max.z + r;
  return room.targets.some(inside) || room.decor.some(inside);
}
