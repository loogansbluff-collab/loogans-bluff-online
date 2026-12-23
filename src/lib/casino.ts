import { casinoEnd, junctionX } from "./resort";
export const casinoX = junctionX + 22.5,
  front = casinoEnd + 13;
export function casinoBlocked(x: number, z: number) {
  const d = Math.abs(x - casinoX),
    t = z - front;
  return (
    (d < 14.4 && t > -0.4 && t < 18.4) ||
    (Math.abs(d - 4.6) < 0.68 && Math.abs(t + 3.5) < 0.68)
  );
}
export function atCasinoDoor(x: number, z: number) {
  return Math.abs(x - casinoX) < 1.65 && z - front >= -1.1 && z < front;
}
