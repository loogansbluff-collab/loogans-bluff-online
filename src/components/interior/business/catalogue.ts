import { kit, type Part } from "./kit";
import { care } from "./care";
import { office } from "./office";
import { retail } from "./retail";
import { food } from "./food";
import { trade } from "./trade";
import type { Vec3 } from "@/data/town";

function assemble(key: string) {
  const k = kit();
  const name =
    care(k, key) ??
    food(k, key) ??
    office(k, key) ??
    retail(k, key) ??
    trade(k, key);
  if (!name || !k.parts.length) throw Error("No model for " + key);
  const lo = [Infinity, Infinity, Infinity],
    hi = [-Infinity, -Infinity, -Infinity];
  for (const { p, s, angle } of k.parts) {
    const c = Math.abs(Math.cos(angle)),
      a = Math.abs(Math.sin(angle));
    const extent = [c * s[0] + a * s[1], a * s[0] + c * s[1], s[2]];
    for (let i = 0; i < 3; i++) {
      lo[i] = Math.min(lo[i], p[i] - extent[i] / 2);
      hi[i] = Math.max(hi[i], p[i] + extent[i] / 2);
    }
  }
  const size: Vec3 = [hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]];
  const scale = Math.min(1, 2.14 / size[0], 2.34 / size[1], 1.29 / size[2]);
  for (const { p, s } of k.parts)
    for (let i = 0; i < 3; i++) {
      p[i] = (p[i] - lo[i] - (i === 1 ? 0 : size[i] / 2)) * scale;
      s[i] *= scale;
    }
  for (let i = 0; i < 3; i++) size[i] *= scale;
  return { name, size, parts: k.parts };
}
const cache = new Map<string, { name: string; size: Vec3; parts: Part[] }>();
export function design(key: string) {
  if (!cache.has(key)) cache.set(key, assemble(key));
  return cache.get(key)!;
}
