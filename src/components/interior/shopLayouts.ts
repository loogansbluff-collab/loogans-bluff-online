import { prepare } from "./business/plan";
import { laundryItems, laundryId } from "./laundryLayout";
import { item, mainStreet } from "./mainStreetItems";
import type { Vec3 } from "@/data/town";

// Model, label, tool key, dimensions, and a non-monetary preview find.
type Definition = [string, string, "Q" | "G", Vec3, string];
export const library = [
  [
    ["crate", "Wooden crate", "Q", [1.35, 1.1, 1.13], "A rusty horseshoe"],
    [
      "barrel",
      "Whiskey barrel",
      "G",
      [1.08, 1.36, 1.08],
      "A cork with a phone number",
    ],
    [
      "case",
      "Locked suitcase",
      "Q",
      [1.14, 0.94, 0.54],
      "One plane ticket to nowhere",
    ],
    ["chest", "Treasure chest", "Q", [1.43, 1.1, 1.05], "A chocolate doubloon"],
    [
      "woodbox",
      "Wooden toolbox",
      "G",
      [1.13, 0.73, 0.62],
      "An invisible tape measure",
    ],
    ["locker", "Metal locker", "Q", [0.86, 1.97, 0.76], "A gym pass from 1983"],
    ["trunk", "Storage trunk", "Q", [1.47, 0.86, 0.87], "Larry’s Sunday plaid"],
    [
      "files",
      "Filing cabinet",
      "Q",
      [0.91, 1.49, 0.84],
      "A classified lunch order",
    ],
    [
      "pallet",
      "Wooden pallet",
      "G",
      [1.6, 0.41, 1.2],
      "An overdue delivery slip",
    ],
    ["vault", "Strongbox", "Q", [1.02, 0.92, 0.87], "An IOU signed by Barry"],
    ["clock", "Antique clock", "G", [0.88, 2.21, 0.59], "An extra minute"],
    ["bench", "Wooden bench", "G", [1.81, 1.12, 0.79], "A lucky penny"],
  ],
  [
    ["till", "Cash register", "Q", [1.04, 1.36, 0.86], "A receipt for nothing"],
    ["ac", "Air conditioner", "G", [1.24, 1.08, 0.88], "A frozen thermostat"],
    ["pc", "Computer tower", "Q", [0.7, 1.29, 0.86], "A floppy disk"],
    ["vend", "Vending machine", "G", [1.32, 2.07, 0.98], "A bag of mostly air"],
    ["tv", "Television", "Q", [1.54, 1.34, 0.57], "A missing remote"],
    ["water", "Water cooler", "G", [0.73, 1.78, 0.71], "A paper cup"],
    [
      "fan",
      "Electric fan",
      "Q",
      [1.04, 1.64, 0.71],
      "A windblown parking ticket",
    ],
    ["radio", "Radio", "Q", [1.32, 0.91, 0.56], "A bootleg cassette"],
    ["vac", "Vacuum cleaner", "G", [0.92, 1.44, 0.84], "An entire dust bunny"],
    [
      "coffee",
      "Coffee machine",
      "G",
      [0.93, 1.52, 0.84],
      "A double-double coupon",
    ],
    ["micro", "Microwave", "Q", [1.17, 1.34, 0.86], "Yesterday’s burrito"],
    ["printer", "Printer", "G", [1.24, 1.21, 0.9], "A paper jam report"],
  ],
  [
    [
      "trash",
      "Garbage bin",
      "Q",
      [0.93, 1.15, 0.93],
      "Larry’s resignation letter",
    ],
    ["flowers", "Flowerpot", "Q", [1.02, 1.29, 0.89], "A four-leaf clover"],
    ["laundry", "Laundry basket", "G", [1.18, 0.94, 0.84], "A lonely sock"],
    [
      "carton",
      "Cardboard box",
      "Q",
      [1.26, 0.9, 0.96],
      "A lifetime supply of packing peanuts",
    ],
    ["tank", "Fish tank", "G", [1.94, 1.68, 0.89], "A sunken toy boat"],
    ["tree", "Potted tree", "Q", [1.31, 1.99, 1.23], "A buried acorn"],
    ["bucket", "Bucket", "G", [0.91, 1.1, 0.91], "A rubber duck"],
    [
      "recycle",
      "Recycling bin",
      "G",
      [0.94, 1.21, 0.95],
      "A returnable soda can",
    ],
    [
      "basket",
      "Shopping basket",
      "G",
      [1.22, 0.91, 0.83],
      "An expired discount card",
    ],
    ["flour", "Flour sack", "Q", [1, 1.05, 1], "A flour-covered recipe"],
    ["soil", "Bag of soil", "Q", [1.06, 1.08, 0.9], "An unusually shiny rock"],
    [
      "paper",
      "Wastepaper basket",
      "G",
      [0.88, 0.93, 0.88],
      "A crumpled love letter",
    ],
  ],
] satisfies Definition[][];

// Coordinates are x, z and quarter turns. Side shelves occupy the rear half.
const slots = {
  left: [-4.11, 1.68, 1],
  right: [4.11, 1.68, -1],
  nearL: [-3.5, 5, 2],
  nearR: [3.5, 5, 2],
  backL: [-2.68, -5, 0],
  backR: [2.68, -5, 0],
  midL: [-2.04, -1.48, 0],
  midR: [2.04, -1.48, 0],
  aisleL: [-1.98, 1.32, 1],
  aisleR: [1.98, 1.32, -1],
} as const;
export const layouts = [
  ["left", "backR", "midL"],
  ["backL", "right", "nearL"],
  ["midL", "backL", "right"],
  ["nearR", "aisleL", "backR"],
  ["left", "right", "backL"],
  ["backL", "backR", "aisleR"],
  ["nearL", "midR", "backL"],
  ["aisleR", "backL", "nearR"],
] as const;
// Freeze assignments by building ID so adding a new shop never reshuffles existing rooms.
// Each row specifies layout, slot offset, Larry, Barry, Garry.
export const plans: Record<string, [number, number, number, number, number]> = {
  "LB-COPSHOP-001": [1, 1, 10, 7, 5],
  "LB-JAIL-001": [6, 0, 3, 8, 6],
  "LB-MEDICAL-001": [7, 2, 9, 11, 9],
  "LB-TOWNHALL-001": [2, 1, 6, 6, 10],
  "LB-HOME-001": [4, 2, 2, 1, 8],
  "LB-HOME-002": [0, 0, 4, 9, 3],
  "LB-DUMPHOUSE-001": [3, 1, 0, 4, 11],
  "LB-BARN-001": [5, 2, 1, 2, 0],
  "LB-BARN-002": [6, 0, 11, 5, 2],
  "LB-HOME-003": [3, 2, 5, 3, 7],
  "LB-GROCERY-001": [4, 1, 8, 0, 1],
  "LB-PHARMACY-001": [1, 2, 3, 9, 4],
  "LB-FIREHALL-001": [7, 1, 5, 10, 10],
  "LB-POST-001": [2, 0, 0, 2, 8],
  "LB-DENTIST-001": [0, 1, 8, 4, 2],
  "LB-VET-001": [4, 0, 2, 7, 6],
  "LB-FUNERAL-001": [7, 2, 10, 1, 9],
  "LB-LAUNDRY-001": [5, 0, 11, 6, 3],
  "LB-BAKERY-001": [0, 1, 9, 8, 1],
  "LB-COFFEE-001": [3, 2, 1, 5, 5],
  "LB-PIZZA-001": [2, 0, 6, 3, 0],
  "LB-BURGER-001": [6, 1, 7, 11, 7],
  "LB-ICECREAM-001": [1, 2, 4, 0, 11],
  "LB-CHINESE-001": [5, 1, 0, 2, 6],
  "LB-BUTCHER-001": [7, 0, 6, 11, 0],
  "LB-CLOTHING-001": [1, 2, 3, 8, 7],
  "LB-SHOE-001": [2, 0, 10, 5, 2],
  "LB-FURNITURE-001": [6, 1, 9, 3, 3],
  "LB-APPLIANCE-001": [3, 2, 7, 1, 8],
  "LB-ELECTRONICS-001": [0, 1, 1, 7, 5],
  "LB-OUTDOOR-001": [4, 0, 8, 10, 10],
  "LB-AUTOPARTS-001": [1, 2, 2, 0, 1],
  "LB-TIRE-001": [2, 0, 5, 9, 4],
  "LB-CARWASH-001": [0, 1, 11, 4, 9],
  "LB-USEDCAR-001": [5, 2, 4, 6, 11],
  "LB-TAXI-001": [3, 0, 1, 11, 4],
  "LB-BUSDEPOT-001": [4, 2, 9, 3, 1],
  "LB-HOTEL-001": [7, 1, 2, 2, 0],
  "LB-INSURANCE-001": [6, 2, 8, 4, 8],
  "LB-ACCOUNTANT-001": [3, 0, 11, 1, 9],
  "LB-LAWYER-001": [2, 1, 0, 0, 10],
  "LB-NEWSPAPER-001": [6, 0, 7, 9, 2],
  "LB-RADIO-001": [7, 2, 6, 8, 5],
  "LB-JEWELRY-001": [0, 1, 3, 10, 3],
  "LB-FLORIST-001": [1, 2, 4, 5, 6],
  "LB-PHOTO-001": [4, 0, 5, 7, 7],
  "LB-PRINT-001": [5, 1, 10, 6, 11],
  "LB-BUILDSUPPLY-001": [3, 0, 2, 2, 10],
  "LB-PLUMBING-001": [6, 2, 0, 7, 7],
  "LB-ELECTRICAL-001": [1, 1, 10, 0, 9],
  "LB-GARDEN-001": [0, 0, 7, 5, 6],
  "LB-PET-001": [7, 1, 6, 4, 5],
  "LB-SMOKE-001": [4, 2, 4, 10, 3],
  "LB-ARCADE-001": [5, 1, 5, 1, 8],
  "LB-BOWLING-001": [2, 2, 1, 9, 1],
  "LB-POOL-001": [4, 0, 8, 8, 2],
  "LB-BINGO-001": [5, 1, 3, 11, 11],
  "LB-GYM-001": [3, 2, 9, 3, 0],
  "LB-TATTOO-001": [1, 0, 11, 6, 4],
  "LB-SPA-001": [7, 2, 3, 9, 3],
  "LB-TRAVEL-001": [2, 1, 1, 4, 2],
  "LB-STORAGE-001": [6, 0, 0, 10, 4],
  "LB-DONUTS-001": [0, 2, 8, 0, 7],
  "LB-CHICKEN-001": [7, 0, 9, 5, 10],
  "LB-FISH-001": [0, 1, 6, 11, 6],
};
export const businesses = prepare(library.flat());
export function shopItems(id: string) {
  const business = businesses.get(id === "LB-HOME-004" ? "LB-HOME-004/6" : id);
  if (business) return business.targets;
  if (id === laundryId) return laundryItems;
  if (mainStreet[id]) return mainStreet[id];
  const [layout, offset, ...indices] = plans[id] ?? [0, 0, 0, 0, 0];
  return indices.map((n, i) => {
    const [model, name, key, size, find] = library[i][n];
    const [x, z, turn] = slots[layouts[layout][(i + offset) % 3]];
    return item(model, name, find, key, [x, 0, z], size, turn);
  });
}

// The visual shelves and their walking boundaries use the same dimensions.
const shelfProfiles = [
  [
    [4, 2],
    [3, 3],
  ],
  [
    [0, 0],
    [5, 2],
  ],
  [
    [3, 3],
    [0, 0],
  ],
  [
    [4, 1],
    [4, 2],
  ],
  [
    [5, 3],
    [5, 3],
  ],
  [
    [3, 2],
    [3, 2],
  ],
  [
    [0, 0],
    [3, 1],
  ],
  [
    [5, 1],
    [0, 0],
  ],
];
export function shelvesFor(id: string) {
  const profile = shelfProfiles[plans[id]?.[0] ?? 0];
  return profile
    .map(([columns, rows], i) => ({
      side: i === 0 ? -1 : 1,
      columns,
      rows,
      width: columns * 0.96,
      height: rows * 0.78 + 0.26,
      z: i === 0 ? -2.75 : -2.4,
    }))
    .filter((s) => s.columns);
}
