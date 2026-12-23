// World coordinates. Two circuits each turn across the north end and
// return south, so the player can finish either nine near the practice area.
export const course = { west: 171, east: 387, north: -342, south: -109 };
export const holes = [0, 1].flatMap((loop) => {
  const west = 196 + loop * 106,
    east = west + 53;
  const rows = [-119, -166, -219, -268, -313];
  return Array.from({ length: 9 }, (_, i) => {
    const n = loop * 9 + i + 1,
      bend = (n % 2 ? 1 : -1) * (4 + (n % 5));
    if (i === 4)
      return { n, tx: west + 6, tz: -326, x: east - 6, z: -326, bend };
    const out = i < 4,
      j = out ? i : 9 - i,
      lane = out ? west : east;
    return {
      n,
      tx: lane + 3 * Math.sin(n),
      tz: rows[j] + (out ? 0 : -2),
      x: lane + 4 * Math.cos(n),
      z: rows[j + (out ? 1 : -1)] + (out ? 10 : -11),
      bend,
    };
  });
});
export const ponds = [
  [221, -191, 9, 14],
  [275, -247, 7, 18],
  [327, -143, 10, 13],
  [328, -288, 9, 15],
  [221, -281, 8, 10],
];
export const carts = [
  [181, -97],
  [185, -97],
  [189, -97],
  [202, -97],
  [206, -97],
  [210, -97],
];
export const groves: number[][] = [];
for (const x of [175, 220, 275, 328, 379])
  for (let j = 0; j < 20; j++) {
    const z = -123 - j * 10 + 2 * Math.sin(x + j);
    if (
      !ponds.some(
        ([a, b, w, d]) => Math.abs(a - x) < w + 4 && Math.abs(b - z) < d + 4,
      ) &&
      z > -314
    )
      groves.push([x + Math.sin(j * 27 + x) * 2, z]);
  }
export function golfBlocked(x: number, z: number) {
  if (x < 171 || z > -74) return false;
  if (Math.hypot(x - 241, z + 104.7) < 0.5) return true;
  if (
    Math.abs((x - 175) * 0.69 - (z + 96.37) * 0.724) < 0.46 &&
    Math.abs((x - 175) * 0.724 + (z + 96.37) * 0.69) < 2.82
  )
    return true;
  if (Math.abs(x - 195.5) < 9.3 && Math.abs(z + 103) < 5.1) return true;
  if (carts.some(([a, b]) => Math.abs(x - a) < 1.38 && Math.abs(z - b) < 1.88))
    return true;
  if (
    ponds.some(
      ([a, b, w, d]) => ((x - a) / w) ** 2 + ((z - b) / d) ** 2 <= 1.04,
    )
  )
    return true;
  return groves.some(
    ([a, b]) => Math.abs(x - a) < 0.7 && (x - a) ** 2 + (z - b) ** 2 < 0.49,
  );
}
const clamp = (v: number) => Math.max(0, Math.min(1, v));
export function golfHeight(x: number, z: number) {
  const { west, east, north, south } = course;
  const edge = clamp(Math.min(x - west, east - x, z - north, south - z) / 6);
  if (!edge) return 0;
  const mounds =
    0.55 * Math.sin(x * 0.17 + z * 0.08) +
    0.34 * Math.cos(z * 0.21 - x * 0.09) +
    0.18 * Math.sin(x * 0.32 - z * 0.31);
  let scale = 1;
  for (const h of holes) {
    if (Math.abs(x - h.x) < 11)
      scale = Math.min(scale, clamp((Math.hypot(x - h.x, z - h.z) - 5) / 5));
    if (Math.abs(x - h.tx) < 8)
      scale = Math.min(scale, clamp((Math.hypot(x - h.tx, z - h.tz) - 3) / 5));
  }
  for (const [a, b, w, d] of ponds)
    scale = Math.min(
      scale,
      clamp((Math.hypot((x - a) / w, (z - b) / d) - 1.04) * 3),
    );
  return edge * (0.22 + (1.25 + mounds) * scale);
}
