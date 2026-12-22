import { roomRows } from "./rooms";
import { design } from "./catalogue";
import { item, type ShopItem } from "../mainStreetItems";
import type { Vec3 } from "@/data/town";

const positions = [
  [-2.38, -5.09, 0],
  [2.38, -5.09, 0],
  [-4.11, -2.74, 1],
  [-4.11, 0.06, 1],
  [-4.11, 2.89, 1],
  [4.11, -2.74, -1],
  [4.11, 0.06, -1],
  [4.11, 2.89, -1],
  [-1.65, -1.25, 1],
  [1.65, 1.1, -1],
];
export const locations = [
  "Back left",
  "Back right",
  "Left wall, far",
  "Left wall, middle",
  "Left wall, near",
  "Right wall, far",
  "Right wall, middle",
  "Right wall, near",
  "Left island",
  "Right island",
  "Front left",
  "Front right",
];
export const businessId = (code: string) =>
  "LB-" + code + (code.includes("-") ? "" : "-001");
const finds = [
  [
    "Larry’s spare key",
    "A bent Canadian quarter",
    "A pawn ticket",
    "A brass padlock",
    "A wooden nickel",
    "A winning raffle stub",
    "A dented badge",
    "An old pocket watch",
  ],
  [
    "A spare fuse",
    "Barry’s missing socket",
    "A roll of electrical tape",
    "A warranty that expired yesterday",
    "A loose screw",
    "A tiny circuit board",
    "A maintenance tag",
    "A copper connector",
  ],
  [
    "Garry’s lucky penny",
    "A rare bottle cap",
    "A golf ball",
    "A friendship bracelet",
    "A silver button",
    "A bus token",
    "A souvenir pin",
    "A coupon for one donut",
  ],
];
type Legacy = [string, string, "Q" | "G", Vec3, string];
export function prepare(library: Legacy[]) {
  const reusable = new Map(library.map((def) => [def[0], def]));
  return new Map(
    roomRows.map(([code, theme, left, right, list], index) => {
      const id = businessId(code);
      const pieces: ShopItem[] = [],
        targets: ShopItem[] = [],
        decor: ShopItem[] = [],
        at: string[] = [];
      const arrangement = (index * 7 + 3) % 12;
      list.split(" ").forEach((token, n) => {
        const role = "LBG".indexOf(token[0]),
          key = role < 0 ? token : token.slice(1);
        const old = reusable.get(key);
        const spec = old ? { name: old[1], size: old[3] } : design(key);
        // Keep the first two displays at the back. Alternate side, order and floor stations.
        let slot = n;
        if (!code.startsWith("HOME-004/") && n >= 2 && n < 8) {
          const side = Math.floor((n - 2) / 3),
            rank = (n - 2) % 3;
          slot =
            2 +
            3 * ((side + arrangement) % 2) +
            ((rank + Math.floor(arrangement / 2) + side) % 3);
        }
        let [x, z, turn] = positions[slot];
        if (code.startsWith("HOME-004/")) {
          if (key.startsWith("nightstand")) {
            if (n < 2) x = n === 0 ? 0.72 : -0.72;
            else z += n === 6 && code.endsWith("/5") ? 1.15 : -1.15;
          }
          if (key === "reception") {
            x = 0;
            z = -2.35;
            turn = 0;
          }
          if (code === "HOME-004/6" && n === 9) {
            x = 2.72;
            z = 4.92;
            turn = 2;
          }
        } else if (n >= 8) {
          const side = n === 8 ? -1 : 1;
          if ((arrangement + n) % 4 === 0) {
            x = side * 2.67;
            z = 5.09;
            turn = 2;
            slot = n + 2;
          } else z = side * ((arrangement % 3) - 1) * 1.16;
        }
        const hotkey =
          old?.[2] ?? (["Q", "G", "Q"] as const)[Math.max(0, role)];
        const obj = item(
          old ? key : "shop/" + key,
          spec.name,
          role < 0 ? "" : finds[role][(index + n) % 8],
          hotkey,
          [x, 0, z],
          spec.size,
          turn,
        );
        pieces.push(obj);
        if (role < 0) decor.push(obj);
        else {
          targets[role] = obj;
          at[role] = locations[slot];
        }
      });
      return [
        id,
        { theme, left, right, targets, decor, pieces, at, index },
      ] as const;
    }),
  );
}
