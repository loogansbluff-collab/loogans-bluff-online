// Rendering-only camera settings: the established player/aim camera never moves.
export const WALK_BOOM = 5.4;
export const MIN_WALK_BOOM = 2.6;
export const WALK_BOOM_STEP = .45;
export const RECOVER_WALK_BOOM = 3.05;
export const thirdPersonVisual = {fallback: false};

// Probe actual 3D obstacles independently of pedestrian permissions. The
// camera can overhang sidewalks, walking boundaries, and water. Movement rules
// still constrain the original player position, not the rendering camera.
// A squeezed camera uses the normal eye view rather than clipping the player.
export function clearWalkBoom(x: number, z: number, yaw: number, blocked: (x: number, z: number, distance: number) => boolean) {
  const bx = Math.sin(yaw), bz = Math.cos(yaw);
  let distance = 0;
  const samples = Math.ceil(WALK_BOOM / WALK_BOOM_STEP);
  for (let i = 1; i <= samples; i++) {
    const step = Math.min(WALK_BOOM, i * WALK_BOOM / samples);
    if (blocked(x + bx * step, z + bz * step, step)) break;
    distance = step;
  }
  return distance;
}

// Separate enter/exit thresholds prevent camera flicker near tight passages.
export function needsEyeView(distance: number, wasEye: boolean) {
  return distance < (wasEye ? RECOVER_WALK_BOOM : MIN_WALK_BOOM);
}
