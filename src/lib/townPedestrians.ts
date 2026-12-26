import { serviceAlleys } from "./serviceAlleys";

// Shared lightweight pedestrian routes, with no physics engine or per-frame store writes.
export type DialogueCharacter = "larry" | "barry" | "garry";
export type BackgroundId = "jogger" | "drunk" | "dogWalker" | "cyclist" | "businessman" | "pensioner" | "shopper";
export type PedestrianId = "grandma" | "diver" | "pilot" | BackgroundId;
export const backgroundNames:Record<BackgroundId,string> = {
  jogger:"Miles O'Breath",drunk:"Jack Daniels Jr.",dogWalker:"Anita Leash",cyclist:"Lance Flatmire",
  businessman:"Bill Overdue",pensioner:"Walter Grumble",shopper:"Penny Less",
};
export const backgroundIds=Object.keys(backgroundNames) as BackgroundId[];
export function isBackgroundResident(id:PedestrianId):id is BackgroundId {return id in backgroundNames;}
type Pedestrian = {
  x:number; z:number; direction:number; moving:boolean;
  axis:"x"|"z"; min:number; max:number; speed:number; ground:number; radius?:number; longRadius?:number;
};
const lane=serviceAlleys.find(a=>a.id==="LB-ALLEY-001-W");
const diverMin=-(lane?.outer??31.9)+2.0;
const diverMax=-(lane?.inner??6.3)-.8;
export const pedestrianResidents:Record<PedestrianId,Pedestrian> = {
  grandma:{x:.65,z:34,direction:-1,moving:false,axis:"z",min:15.2,max:34.8,speed:1.25,ground:.105},
  pilot:{x:-.65,z:6.4,direction:-1,moving:false,axis:"z",min:-15.1,max:7.0,speed:1.08,ground:.105},
  // Stagger the non-clue residents across independent, traffic-free paths.
  jogger:{x:-37.05,z:22,direction:-1,moving:false,axis:"z",min:-42,max:34,speed:2.8,ground:.117},
  drunk:{x:-17,z:36.35,direction:1,moving:false,axis:"x",min:-26,max:-7,speed:.68,ground:.11},
  dogWalker:{x:.15,z:-28,direction:-1,moving:false,axis:"z",min:-47,max:-23,speed:1.1,ground:.105,radius:1.03},
  cyclist:{x:37.02,z:-90,direction:-1,moving:false,axis:"z",min:-142,max:-77,speed:3.2,ground:.117,radius:.71,longRadius:1.22},
  businessman:{x:-.55,z:-60,direction:-1,moving:false,axis:"z",min:-79,max:-55,speed:1.65,ground:.105},
  pensioner:{x:.65,z:-97,direction:1,moving:false,axis:"z",min:-111,max:-87,speed:.67,ground:.105},
  shopper:{x:-.55,z:-131,direction:-1,moving:false,axis:"z",min:-143,max:-119,speed:1.02,ground:.105},
  diver:{x:Math.max(diverMin,Math.min(diverMax,-24)),z:lane?.z??25,direction:1,moving:false,axis:"x",min:diverMin,max:diverMax,speed:.88,ground:.04},
};
const residents=Object.values(pedestrianResidents);
const COLLISION_RADIUS=.76, STOP_RADIUS=1.12;
export function pedestrianTransitionBlocked(x:number,z:number,nx:number,nz:number){
  return residents.some(p=>{
    const radius=p.radius??COLLISION_RADIUS;
    const rx=p.axis==="x"?(p.longRadius??radius):radius;
    const rz=p.axis==="z"?(p.longRadius??radius):radius;
    const before=((x-p.x)/rx)**2+((z-p.z)/rz)**2,after=((nx-p.x)/rx)**2+((nz-p.z)/rz)**2;
    return after<1 && after<=before+1e-9;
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
  const stop=Math.max(STOP_RADIUS,(p.longRadius??p.radius??COLLISION_RADIUS)+.27);
  if(Math.hypot(playerX-p.x,playerZ-p.z)<stop ||
    Math.hypot(playerX-nx,playerZ-nz)<stop)return p;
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
  jogger:{
    larry:"Watch where you're going, Larry! I'm running from my responsibilities!",
    barry:"Out of the way, Barry! I'm training for absolutely nothing!",
    garry:"Move, Garry! I know nothing, saw nothing and I'm saying nothing!",
  },
  drunk:{
    larry:"Morning, Larry! Or is it tomorrow already?",
    barry:"Watch it, Barry! The sidewalk is moving enough as it is.",
    garry:"Garry, I'm not lost. The town is!",
  },
  dogWalker:{
    larry:"Watch your step, Larry! My dog has no clues either.",
    barry:"Barry, that's a leash, not a fishing line!",
    garry:"No treats for you, Garry. They're for the dog!",
  },
  cyclist:{
    larry:"Watch out, Larry! My brakes cost more than my bike.",
    barry:"Barry, I'd give you a clue, but I'm two-tired.",
    garry:"Garry! The pedals go round, not my patience!",
  },
  businessman:{
    larry:"Larry, I'm late for a meeting about another meeting.",
    barry:"Barry, I've got nothing useful. That's company policy!",
    garry:"Garry, I'd invoice you for this conversation, but you look broke.",
  },
  pensioner:{
    larry:"Watch it, Larry! I'm not old, I'm historically significant.",
    barry:"Barry, I know plenty. I'm just not telling!",
    garry:"Garry, get off my imaginary lawn!",
  },
  shopper:{
    larry:"Larry, I'm window shopping. Windows are all I can afford!",
    barry:"Barry, no clues here. Not even a good sale.",
    garry:"Garry, this bag is empty. Just like my wallet!",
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
  const extra=Math.max(0,(p.longRadius??p.radius??COLLISION_RADIUS)-COLLISION_RADIUS);
  return Math.hypot(playerX-p.x,playerZ-p.z)<=(wasTalking?TALK_LEAVE:TALK_ENTER)+extra;
}
