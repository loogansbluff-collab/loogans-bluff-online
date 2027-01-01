// Shared, non-damaging, directional wildlife contact for adult wildlife.
import type { WildlifeKind } from "./wildlife";
export const wildlifeContactProfile:Record<WildlifeKind,{reach:number;strength:number}>={
 moose:{reach:3.4,strength:1},bear:{reach:2.35,strength:1},elk:{reach:2.45,strength:.94},deer:{reach:1.9,strength:.76},goat:{reach:1.42,strength:.55},wolf:{reach:1.55,strength:.69},coyote:{reach:1.4,strength:.52},fox:{reach:1.19,strength:.40},rabbit:{reach:.85,strength:.30}
};
export type Point2={x:number;z:number};
export const CONTACT_IMPACT=.29,CONTACT_END=.57,SHOVE_DURATION=.28,SHAKE_DURATION=.48;
export function facesWildlife(animal:Point2,yaw:number,player:Point2,view:Point2,reach=3.4){
 const dx=player.x-animal.x,dz=player.z-animal.z,d=Math.hypot(dx,dz),v=Math.hypot(view.x,view.z);
 return d>.35&&d<=reach&&v>.1&&(-Math.sin(yaw)*dx-Math.cos(yaw)*dz)/d>.68&&(-view.x*dx-view.z*dz)/(d*v)>.70;
}
const smooth=(v:number)=>{const t=Math.max(0,Math.min(1,v));return t*t*(3-2*t)};
export function contactPose(t:number){
 const lower=smooth(t/.16)*(1-smooth((t-.34)/.23));
 const lunge=smooth((t-.15)/.14)*(1-smooth((t-.29)/.28));
 return {lower,lunge};
}
export function shoveProgress(t:number){return 1-(1-Math.max(0,Math.min(1,t/SHOVE_DURATION)))**2;}
export function cameraShudder(t:number){
 const envelope=Math.max(0,1-t/SHAKE_DURATION)**1.7;
 return {x:envelope*(Math.cos(t*74)*.034+Math.sin(t*137)*.012),y:envelope*(Math.sin(t*89)*.042+Math.cos(t*116)*.009)};
}
// Pick the longer unobstructed side. Every intermediate point is tested.
export function chooseWildlifeShove(player:Point2,animal:Point2,clear:(x:number,z:number)=>boolean,preferred=1,strength=1){
 const dx=player.x-animal.x,dz=player.z-animal.z,d=Math.hypot(dx,dz);
 if(d<.001)return {x:0,z:0};
 const nx=dx/d,nz=dz/d;
 let best={x:0,z:0},length=0;
 for(const side of [preferred,-preferred]){
  for(const lateral of [1.65,1.35,1.0,.65,.35].map(x=>x*strength)){
   const x=nz*side*lateral+nx*.32*strength,z=-nx*side*lateral+nz*.32*strength;
   const steps=Math.ceil(Math.hypot(x,z)/.09);
   let valid=true;
   for(let i=1;i<=steps;i++){if(!clear(player.x+x*i/steps,player.z+z*i/steps)){valid=false;break;}}
   if(valid){if(lateral>length){best={x,z};length=lateral;}break;}
  }
 }
 // If both sides are blocked, a small backwards recoil is preferable to clipping.
 if(length===0)for(const back of [.5,.3,.12].map(x=>x*strength)){if([.25,.5,.75,1].every(p=>clear(player.x+nx*back*p,player.z+nz*back*p)))return {x:nx*back,z:nz*back};}
 return best;
}
export type WildlifeImpact=Point2&{strength:number};
type Contact={owner:symbol;animal:WildlifeImpact;impact:boolean};
let contact:Contact|null=null;
let pending:WildlifeImpact|null=null;
let recovering=false;
export function beginWildlifeContact(owner:symbol,animal:Point2,strength=1){
 if(contact||pending||recovering)return false;
 contact={owner,animal:{...animal,strength},impact:false};return true;
}
export function impactWildlifeContact(owner:symbol){
 if(contact?.owner!==owner||contact.impact)return;
 contact.impact=true;pending=contact.animal;
}
export function endWildlifeContact(owner:symbol){if(contact?.owner===owner)contact=null;}
export function wildlifeBraced(){return contact!==null;}
export function takeWildlifeImpact(){const result=pending;pending=null;if(result)recovering=true;return result;}
export function finishWildlifeImpact(){recovering=false;}
export function clearWildlifeContact(){contact=null;pending=null;recovering=false;}
// Hysteresis: pups run into the den when approached, and only emerge once the visitor leaves.
export function pupShouldHide(distance:number,walking:boolean){return walking&&distance<3.8;}
export function pupCanEmerge(distance:number,walking:boolean){return !walking||distance>8;}


// A body footprint independent of eye direction and the recoil cooldown.
// Models face local -Z. The ellipses include the trunk, neck and head.
export type WildlifeBody=Point2&{y:number;yaw:number;kind:WildlifeKind;pup?:boolean;guardian?:Point2};
const bodySizes:Record<WildlifeKind,[number,number,number]>={bear:[.74,1.29,1.55],wolf:[.33,.88,1.05],deer:[.44,1.04,1.8],elk:[.57,1.38,2.3],moose:[.68,1.62,2.8],goat:[.31,.74,1.35],fox:[.24,.60,.73],coyote:[.30,.74,.89],rabbit:[.17,.32,.45]};
const bodies=new Map<symbol,WildlifeBody>();
export function setWildlifeBody(owner:symbol,body:WildlifeBody){bodies.set(owner,body);}
export function removeWildlifeBody(owner:symbol){bodies.delete(owner);}
function bodyDistance(body:WildlifeBody,p:Point2){
 const [width,length]=bodySizes[body.kind],scale=body.pup?.46:1,dx=p.x-body.x,dz=p.z-body.z;
 const c=Math.cos(body.yaw),s=Math.sin(body.yaw);
 return Math.hypot((dx*c-dz*s)/(width*scale+.25),(dx*s+dz*c+.12*scale)/(length*scale+.25));
}
export function wildlifeBodyBlocks(body:WildlifeBody,from:Point2,to:Point2,footY:number){
 const height=bodySizes[body.kind][2]*(body.pup?.46:1);
 if(footY>body.y+height||footY+1.65<body.y)return false;
 const before=bodyDistance(body,from),after=bodyDistance(body,to);
 // Allow escaping any overlap, including when a streamed animal first appears.
 return after<1&&after<before-1e-6;
}
export function wildlifeBodyTouches(body:WildlifeBody,point:Point2,footY:number){
 const height=bodySizes[body.kind][2]*(body.pup?.46:1);
 return footY<=body.y+height&&footY+1.65>=body.y&&bodyDistance(body,point)<1;
}
export function wildlifeBodyContact(from:Point2,to:Point2,footY:number){
 for(const body of bodies.values()){
  if(Math.abs(to.x-body.x)>3.5||Math.abs(to.z-body.z)>3.5)continue;
  if(wildlifeBodyBlocks(body,from,to,footY))return body;
 }
 return null;
}
// The last cave approach runs north (negative Z). Exit movement never resets,
// regardless of camera view or which way the animal is facing.
export function caveGuardianReset(body:WildlifeBody,moveZ:number){
 return body.guardian&&moveZ<-.001?body.guardian:null;
}
