// Shared lightweight pedestrian position: only one NPC, no physics engine.
export const pedestrianPose = { x: .65, z: 34, direction: -1, moving: false };
const NORTH = 15.2, SOUTH = 34.8;
const COLLISION_RADIUS = .76, STOP_RADIUS = 1.12;
export function pedestrianTransitionBlocked(x:number,z:number,nx:number,nz:number) {
  const p=pedestrianPose;
  const before=(x-p.x)**2+(z-p.z)**2, after=(nx-p.x)**2+(nz-p.z)**2;
  return after<COLLISION_RADIUS**2 && after<=before+1e-9;
}
export function advancePedestrian(delta:number, active:boolean, playerX:number,playerZ:number) {
  const p=pedestrianPose;
  p.moving=false;
  if(!active)return p;
  const target=p.direction<0?NORTH:SOUTH;
  const step=Math.min(Math.abs(target-p.z),Math.min(delta,.08)*1.25);
  const next=p.z+p.direction*step;
  if(Math.hypot(playerX-p.x,playerZ-p.z)<STOP_RADIUS ||
    Math.hypot(playerX-p.x,playerZ-next)<STOP_RADIUS)return p;
  p.z=next;p.moving=step>0;
  if(Math.abs(p.z-target)<.001)p.direction*=-1;
  return p;
}

// Stable dialogue data: future residents use the same character-keyed table.
export type DialogueCharacter = "larry" | "barry" | "garry";
export const pedestrianDialogues = {
  grandma: {
    larry: "Hey Larry! Rent a car at the rental lot and explore the countryside.",
    barry: "Hey Barry! Head to the airport and rent a gyrocopter.",
    garry: "Hey Garry! Head to the marina and rent a speedboat.",
  },
} satisfies Record<string, Record<DialogueCharacter, string>>;
const TALK_ENTER = 1.24;
const TALK_LEAVE = 1.65;
export function pedestrianConversationActive(wasTalking:boolean,active:boolean,playerX:number,playerZ:number) {
  if(!active)return false;
  const distance=Math.hypot(playerX-pedestrianPose.x,playerZ-pedestrianPose.z);
  return distance <= (wasTalking ? TALK_LEAVE : TALK_ENTER);
}
