import { serviceAlleys } from "./serviceAlleys";

// Shared lightweight pedestrian routes, with no physics engine or per-frame store writes.
export type DialogueCharacter = "larry" | "barry" | "garry";
export type PedestrianId = "grandma" | "diver" | "pilot";
type Pedestrian = {
  x:number; z:number; direction:number; moving:boolean;
  axis:"x"|"z"; min:number; max:number; speed:number; ground:number;
};
const lane=serviceAlleys.find(a=>a.id==="LB-ALLEY-001-W");
const diverMin=-(lane?.outer??31.9)+2.0;
const diverMax=-(lane?.inner??6.3)-.8;
export const pedestrianResidents:Record<PedestrianId,Pedestrian> = {
  grandma:{x:.65,z:34,direction:-1,moving:false,axis:"z",min:15.2,max:34.8,speed:1.25,ground:.105},
  pilot:{x:-.65,z:6.4,direction:-1,moving:false,axis:"z",min:-15.1,max:7.0,speed:1.08,ground:.105},
  diver:{x:Math.max(diverMin,Math.min(diverMax,-24)),z:lane?.z??25,direction:1,moving:false,axis:"x",min:diverMin,max:diverMax,speed:.88,ground:.04},
};
const residents=Object.values(pedestrianResidents);
const COLLISION_RADIUS=.76, STOP_RADIUS=1.12;
export function pedestrianTransitionBlocked(x:number,z:number,nx:number,nz:number){
  return residents.some(p=>{
    const before=(x-p.x)**2+(z-p.z)**2,after=(nx-p.x)**2+(nz-p.z)**2;
    return after<COLLISION_RADIUS**2 && after<=before+1e-9;
  });
}
export function advancePedestrian(id:PedestrianId,delta:number,active:boolean,playerX:number,playerZ:number){
  const p=pedestrianResidents[id];
  p.moving=false;
  if(!active)return p;
  const target=p.direction<0?p.min:p.max;
  const step=Math.min(Math.abs(target-p[p.axis]),Math.min(delta,.08)*p.speed);
  const next=p[p.axis]+p.direction*step;
  const nx=p.axis==="x"?next:p.x,nz=p.axis==="z"?next:p.z;
  if(Math.hypot(playerX-p.x,playerZ-p.z)<STOP_RADIUS ||
    Math.hypot(playerX-nx,playerZ-nz)<STOP_RADIUS)return p;
  p[p.axis]=next;p.moving=step>0;
  if(Math.abs(next-target)<.001)p.direction*=-1;
  return p;
}
export function pedestrianRouteYaw(id:PedestrianId){
  const p=pedestrianResidents[id];
  return Math.atan2(p.axis==="x"?p.direction:0,p.axis==="z"?p.direction:0);
}
export const pedestrianDialogues = {
  grandma: {
    larry: "Hey Larry! Rent a car at the rental lot and explore the countryside.",
    barry: "Hey Barry! Head to the airport and rent a gyrocopter.",
    garry: "Hey Garry! Head to the marina and rent a speedboat.",
  },
  pilot: {
    larry: "Hey Larry! Low on fuel? Touch down on a public landing pad to refuel.",
    barry: "Hey Barry! Cross the west bridge and follow the highway to the airport.",
    garry: "Hey Garry! Hold S over a marked landing pad to land. Press W to fly again!",
  },
  diver: {
    larry: "Hey Larry! Jump onto a dumpster lid, then drop into the open side.",
    barry: "Hey Barry! Search inside buildings and use your tools on objects.",
    garry: "Hey Garry! Search around buildings with your tools. Just don't eat what you find!",
  },
} satisfies Record<PedestrianId,Record<DialogueCharacter,string>>;
const TALK_ENTER=1.24,TALK_LEAVE=1.65;
export function pedestrianConversationActive(id:PedestrianId,wasTalking:boolean,active:boolean,playerX:number,playerZ:number){
  if(!active)return false;
  const p=pedestrianResidents[id];
  return Math.hypot(playerX-p.x,playerZ-p.z)<=(wasTalking?TALK_LEAVE:TALK_ENTER);
}
