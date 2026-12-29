// Rendering-only camera settings: the established player/aim camera never moves.
export const WALK_BOOM = 5.4;
export const MIN_WALK_BOOM = 2.6;
export const WALK_BOOM_STEP = .45;
export const thirdPersonVisual = {fallback: false};

// Walk backwards from the player's eye, stopping before a known solid or
// pedestrian boundary. Existing movement rules remain authoritative.
// A squeezed camera uses the normal eye view rather than clipping the player.
export function clearWalkBoom(x: number, z: number, yaw: number, blocked: (x: number, z: number) => boolean) {
  const bx = Math.sin(yaw), bz = Math.cos(yaw);
  let distance = 0;
  const samples = Math.ceil(WALK_BOOM / WALK_BOOM_STEP);
  for (let i = 1; i <= samples; i++) {
    const step = i * WALK_BOOM / samples;
    if (blocked(x + bx * step, z + bz * step)) break;
    distance = step;
  }
  return distance;
}
