import { venueModel } from "./venueModels";
import { motel } from "./motel";
import { kit, type Part } from "./kit";
import { care } from "./care";
import { office } from "./office";
import { retail } from "./retail";
import { food } from "./food";
import { trade } from "./trade";
import type { Vec3 } from "@/data/town";

// Recess backing faces where a later detail would otherwise occupy the
// same depth. Only change the touching face, keeping the opposite end fixed.
function separateFaces(parts: Part[]) {
  const flat = (part: Part, axis: number) =>
    (part.shape === "box" && (!part.angle || axis === 2)) ||
    (part.shape === "tube" && axis === 1 && !part.angle) ||
    (part.shape === "disc" && axis === 2);

  const gap = 0.0015;
  for (let i = parts.length - 2; i >= 0; i--) {
    const base = parts[i];
    for (let axis = 0; axis < 3; axis++) {
      if (!flat(base, axis)) continue;
      for (const side of [-1, 1]) {
        const face = base.p[axis] + side * base.s[axis] / 2;
        const depths: number[] = [];
        for (let j = i + 1; j < parts.length; j++) {
          const detail = parts[j];
          if (detail.color === base.color || !flat(detail, axis)) continue;
          const depth = side * (face - detail.p[axis]) - detail.s[axis] / 2;
          if (depth < -gap || depth > base.s[axis] / 2) continue;
          if (base.p.every((v, d) => d === axis ||
            Math.abs(v - detail.p[d]) < (base.s[d] + detail.s[d]) / 2 - 1e-6))
            depths.push(depth);
        }
        let inset = 0;
        for (const depth of depths.sort((a, b) => a - b)) {
          if (depth >= inset + gap) break;
          inset = Math.max(inset, depth + gap);
        }
        if (inset > 0 && inset < base.s[axis] / 2) {
          base.p[axis] -= side * inset / 2;
          base.s[axis] -= inset;
        }
      }
    }
  }
}

function assemble(key: string) {
  const k = kit();
  const name =
    venueModel(k, key) ??
    motel(k, key) ??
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
  separateFaces(k.parts);
  return { name, size, parts: k.parts };
}
const cache = new Map<string, { name: string; size: Vec3; parts: Part[] }>();
export function design(key: string) {
  if (!cache.has(key)) cache.set(key, assemble(key));
  return cache.get(key)!;
}
