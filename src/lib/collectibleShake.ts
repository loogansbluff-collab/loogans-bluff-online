// Visual feedback only. Neither the hit box nor collection eligibility moves.
export const COLLECTIBLE_SHAKE_MS = 3000;

export function collectibleShakeOffset(elapsedMs: number): [number, number, number] {
  if (!Number.isFinite(elapsedMs) || elapsedMs <= 0 || elapsedMs >= COLLECTIBLE_SHAKE_MS) {
    return [0, 0, 0];
  }
  const seconds = elapsedMs / 1000;
  const decay = Math.pow(1 - elapsedMs / COLLECTIBLE_SHAKE_MS, 0.75);
  return [
    0.065 * Math.sin(seconds * Math.PI * 2 * 8) * decay,
    0,
    0.027 * Math.sin(seconds * Math.PI * 2 * 5.5) * decay,
  ];
}
