import { townData } from "@/data/town";
import { isSouthTreeLotId } from "@/lib/southDecor";
import { WEST_EXIT_Z } from "@/lib/westWorld";
import { PERIMETER_BENCH_X, northBenchX } from "./perimeterSidewalks";

const SIDE_Z = [30, 8, -14, -36, -58, -80, -102, -124, -146, -168];
const NORTH_X = [-30, -18, 18, 30];
const WEST_GATE_CLEARANCE = 9;

export type TreeSpec = {
  key: string;
  position: [number, number, number];
  variant: number;
};

export type BenchSpec = {
  key: string;
  position: [number, number, number];
  rotationY: number;
};

const WEST_SIDE_Z = SIDE_Z.filter((z) => Math.abs(z - WEST_EXIT_Z) > WEST_GATE_CLEARANCE);
// Fill the gaps in the existing boulevard without changing the bench layout.
const BETWEEN_Z = SIDE_Z.slice(1).map((z,i)=>(z+SIDE_Z[i])/2);
const WEST_EXTRA_Z = BETWEEN_Z.filter(z=>Math.abs(z-WEST_EXIT_Z)>WEST_GATE_CLEARANCE+2);
const EAST_EXTRA_Z = BETWEEN_Z.filter(z=>Math.abs(z+67)>8 && Math.abs(z+157)>11);

export const TREES: TreeSpec[] = [
  ...WEST_SIDE_Z.map((z, index) => ({ key: `west-${index}`, position: [-39.5, 0, z] as [number, number, number], variant: index })),
  ...SIDE_Z.map((z, index) => ({ key: `east-${index}`, position: [39.5, 0, z] as [number, number, number], variant: index + 10 })),
  ...WEST_EXTRA_Z.map((z,index)=>({key:`west-extra-${index}`,position:[-39.5,0,z] as [number,number,number],variant:index+31})),
  ...EAST_EXTRA_Z.map((z,index)=>({key:`east-extra-${index}`,position:[39.5,0,z] as [number,number,number],variant:index+45})),
  ...NORTH_X.map((x, index) => ({ key: `north-${index}`, position: [x, 0, -190.5] as [number, number, number], variant: index + 20 })),
];

export const BENCHES: BenchSpec[] = [
  ...WEST_SIDE_Z.filter((_, index) => index % 2 === 0).map((z, index) => ({
    key: `west-bench-${index}`,
    position: [-PERIMETER_BENCH_X, 0.10, z] as [number, number, number],
    rotationY: -Math.PI / 2,
  })),
  ...SIDE_Z.filter((_, index) => index % 2 === 0).map((z, index) => ({
    key: `east-bench-${index}`,
    position: [PERIMETER_BENCH_X, 0.10, z] as [number, number, number],
    rotationY: Math.PI / 2,
  })),
  { key: "north-bench-west", position: [-30, 0, -188.4], rotationY: Math.PI },
  { key: "north-bench-east", position: [18, 0, -188.4], rotationY: Math.PI },
  ...northBenchX.map((x,index)=>({key:`north-perimeter-bench-${index}`,position:[x,.10,-199.3] as [number,number,number],rotationY:Math.PI})),
];

export const treeLots = townData.lots.filter((lot) => isSouthTreeLotId(lot.id));
const sortedTreeLots = [...treeLots].sort((a, b) => a.position[0] - b.position[0]);
export const benchPositions: [number, number, number][] = [];

for (let index = 0; index < sortedTreeLots.length - 1; index += 1) {
  const [leftX, , leftZ] = sortedTreeLots[index].position;
  const [rightX, , rightZ] = sortedTreeLots[index + 1].position;
  const gap = rightX - leftX;
  const benchX = (leftX + rightX) / 2;
  const benchZ = (leftZ + rightZ) / 2;

  if (gap < 3 || Math.abs(benchX) < 1.5) continue;
  benchPositions.push([benchX, 0, benchZ]);
}

// Match the resort's circular stop distance. StreetControls slides along the free axis.
const treePositions = [
  ...TREES.map(({ position }) => position),
  ...treeLots.map(({ position }) => position),
];

// Clear a jumping camera (1.70 + 1.14), including near plane and wind sway.
export function treeDimensions(height: number, broadleaf: boolean) {
  const crownY = broadleaf ? 4.15 : 3.2 + height / 2;
  return { crownY, trunkHeight: broadleaf ? 4.25 : 3.55 };
}

// Include the backrest, which extends a little behind each seat.
const seats = [
  ...BENCHES.map(({ position: [x, , z], rotationY }) => {
    const sideways = Math.abs(rotationY) === Math.PI / 2;
    return {
      x: x + Math.sin(rotationY) * 0.045,
      z: z + Math.cos(rotationY) * 0.045,
      halfX: sideways ? 0.255 : 0.725,
      halfZ: sideways ? 0.725 : 0.255,
    };
  }),
  ...benchPositions.map(([x, , z]) => ({ x, z: z + 0.02, halfX: 0.75, halfZ: 0.23 })),
];

export function townDecorBlocked(x: number, z: number, playerRadius: number) {
  for (const position of treePositions) {
    const dx = x - position[0];
    const dz = z - position[2];
    if (dx * dx + dz * dz < 0.55 ** 2) return true;
  }
  for (const seat of seats) {
    const dx = Math.max(0, Math.abs(x - seat.x) - seat.halfX);
    const dz = Math.max(0, Math.abs(z - seat.z) - seat.halfZ);
    if (dx * dx + dz * dz < playerRadius * playerRadius) return true;
  }
  return false;
}
