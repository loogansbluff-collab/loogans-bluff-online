// Rendering-only camera settings: the established player/aim camera never moves.
export const WALK_BOOM = 5.4;
export const MIN_WALK_BOOM = 2.6;
export const WALK_BOOM_STEP = .45;
export const RECOVER_WALK_BOOM = 3.05;
export const thirdPersonVisual = {fallback: false, renderCamera: null as import("three").Camera | null};

// Probe actual 3D obstacles independently of pedestrian permissions. The
// camera can overhang sidewalks, walking boundaries, and water. Movement rules
// still constrain the original player position, not the rendering camera.
// A squeezed camera uses the normal eye view rather than clipping the player.
export function clearWalkBoom(x: number, z: number, yaw: number, blocked: (x: number, z: number, distance: number) => boolean, maxBoom=WALK_BOOM) {
  const bx = Math.sin(yaw), bz = Math.cos(yaw);
  let distance = 0;
  const samples = Math.ceil(maxBoom / WALK_BOOM_STEP);
  for (let i = 1; i <= samples; i++) {
    const step = Math.min(maxBoom, i * maxBoom / samples);
    if (blocked(x + bx * step, z + bz * step, step)) break;
    distance = step;
  }
  return distance;
}

// Separate enter/exit thresholds prevent camera flicker near tight passages.
export function needsEyeView(distance: number, wasEye: boolean) {
  return distance < (wasEye ? RECOVER_WALK_BOOM : MIN_WALK_BOOM);
}


// Compact building camera template. Prefer the normal rear view, shortening
// the boom and choosing a side angle only when real walls obstruct it.
export type WalkCameraProfile = {maxBoom:number; lift:number; minBoom:number; recoverBoom:number};
export const HOSPITAL_WALK_PROFILE:WalkCameraProfile = {maxBoom:3.6,lift:.72,minBoom:1.35,recoverBoom:1.6};
export const HOSPITAL_APPROACH_PROFILE:WalkCameraProfile = {maxBoom:5.4,lift:1.45,minBoom:1.35,recoverBoom:1.6};
export const HOSPITAL_ROOF_PROFILE:WalkCameraProfile = {maxBoom:5.4,lift:1.45,minBoom:1.35,recoverBoom:1.6};
export const OUTDOOR_WALK_PROFILE:WalkCameraProfile = {maxBoom:WALK_BOOM,lift:1.45,minBoom:MIN_WALK_BOOM,recoverBoom:RECOVER_WALK_BOOM};
export function compactWalkPose(x:number,z:number,yaw:number,previousOffset:number,profile:WalkCameraProfile,blocked:(x:number,z:number,d:number)=>boolean){
  const probe=(offset:number)=>clearWalkBoom(x,z,yaw+offset,blocked,profile.maxBoom);
  const rear=probe(0);
  // Stay on a clear alternative until the normal trailing angle has enough room.
  if(rear>=Math.min(2.7,profile.maxBoom)||(!previousOffset&&rear>=profile.recoverBoom))return {offset:0,distance:rear};
  if(previousOffset){const distance=probe(previousOffset);if(distance>=profile.recoverBoom)return {offset:previousOffset,distance};}
  let best={offset:0,distance:rear};
  for(const offset of [Math.PI/4,-Math.PI/4,Math.PI/2,-Math.PI/2,3*Math.PI/4,-3*Math.PI/4,Math.PI]){
    const distance=probe(offset);
    if(distance>best.distance+.1)best={offset,distance};
    if(distance>=Math.min(2.7,profile.maxBoom))break;
  }
  return best;
}
