import { CatmullRomCurve3, Vector3 } from "three";
import { RING_EDGE_X } from "./streetDimensions";
import { riverSamples, NORTH_WALK_MIN_Z } from "./westWorld";

export const trailStart = { x: -RING_EDGE_X, z: -193.5 };
export const trailWidth = 2.4;
const knots = [
  [trailStart.x, trailStart.z], [-40, -193.5], [-46, -197],
  [-49, -204], [-59, -209], [-62, -219], [-68, -224],
].map(([x,z]) => new Vector3(x,0,z));

// Follow the east bank, turning northwest with the river beyond the pines.
const bank = riverSamples.filter(p => p.z <= -233 && p.z >= -432).reverse();
for (let i = 0; i < bank.length; i += 3) {
  const p = bank[i], a = bank[Math.max(0,i-1)], b = bank[Math.min(bank.length-1,i+1)];
  const dx = b.x-a.x, dz = b.z-a.z;
  const offset = (p.radius + 6.6 + Math.sin(i * 0.56) * 1.35) / Math.hypot(dx,dz);
  knots.push(new Vector3(p.x - dz * offset, 0, p.z + dx * offset));
}
const curve = new CatmullRomCurve3(knots, false, "catmullrom", 0.5);
export const trail = Array.from({length: (knots.length-1)*12 + 1},
  (_, i) => curve.getPoint(i / ((knots.length-1)*12)));
const end = trail[trail.length-1];
export const trailLimit = end.z - 4;

export function nearTrail(x: number, z: number, radius: number) {
  if (z > trailStart.z + radius + 1 || z < end.z - radius - 1 || x > trailStart.x + radius) return false;
  for (let i = 1; i < trail.length; i++) {
    const a = trail[i-1], b = trail[i];
    if (z < Math.min(a.z,b.z)-radius || z > Math.max(a.z,b.z)+radius) continue;
    const dx = b.x-a.x, dz = b.z-a.z;
    const t = Math.max(0,Math.min(1,((x-a.x)*dx+(z-a.z)*dz)/(dx*dx+dz*dz)));
    if ((x-a.x-t*dx)**2 + (z-a.z-t*dz)**2 <= radius*radius) return true;
  }
  return false;
}

function beside(z: number, distance: number) {
  const i = Math.min(trail.length-2, Math.max(1, trail.findIndex(p => p.z <= z)));
  const dx = trail[i+1].x-trail[i-1].x, dz = trail[i+1].z-trail[i-1].z;
  const angle = Math.atan2(dz, -dx);
  return { x: trail[i].x - Math.sin(angle)*distance,
    z: trail[i].z - Math.cos(angle)*distance, yaw: angle };
}
export const benches = [-216,-249,-295,-337,-384,end.z+4].map(z => beside(z, 2.12));
const board = beside(-354, 3.25);
export const warning = {...board, yaw: board.yaw + Math.PI/2 - 0.36};

const fixtures = [...benches, warning];
export function trailBlocked(x: number,z: number) {
  if (z < NORTH_WALK_MIN_Z && !nearTrail(x,z,3.45)) return true;
  if (z > -190 || x > -33) return false;
  for (const item of fixtures) {
    const dx = x-item.x, dz = z-item.z;
    if (Math.abs(dx)>2 || Math.abs(dz)>2) continue;
    const c = Math.cos(item.yaw), s = Math.sin(item.yaw);
    if (Math.abs(c*dx-s*dz) < (item===warning ? 1.86 : 1.36) &&
        Math.abs(s*dx+c*dz) < (item===warning ? 0.48 : 0.72)) return true;
  }
  return false;
}
