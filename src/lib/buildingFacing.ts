export function rowFacesNorth(z: number) {
  if (z < 0) {
    const phase = (((-z - 12) % 32) + 32) % 32;
    return phase < 8 || phase > 24;
  }
  return Math.abs(Math.round((32 - z) / 16)) % 2 === 1;
}
export const MOTEL_DEPTH = 4.8;
