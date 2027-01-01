// Shared, non-damaging, directional wildlife contact for adult wildlife.
import type { WildlifeKind } from "./wildlife";
export const wildlifeContactProfile:Record<WildlifeKind,{strength:number}>={
 moose:{strength:1},bear:{strength:1},elk:{strength:.94},deer:{strength:.76},goat:{strength:.55},wolf:{strength:.69},coyote:{strength:.52},fox:{strength:.40},rabbit:{strength:.30}
};
export type Point2={x:number;z:number};
export const CONTACT_IMPACT=.29,CONTACT_END=.57,SHOVE_DURATION=.28,SHAKE_DURATION=.48;
export function facesWildlife(animal:Point2,yaw:number,player:Point2,view:Point2,reach=Infinity){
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
const cooldowns=new Map<symbol,number>();
export const WILDLIFE_BUMP_COOLDOWN_MS=3200;
const available=(owner:symbol,now:number)=>!contact&&!pending&&!recovering&&now>=(cooldowns.get(owner)??0);
export function beginWildlifeContact(owner:symbol,animal:Point2,strength=1,now=performance.now()){
 if(!available(owner,now))return false;
 contact={owner,animal:{...animal,strength},impact:false};return true;
}
export function impactWildlifeContact(owner:symbol,now=performance.now()){
 if(contact?.owner!==owner||contact.impact)return;
 contact.impact=true;pending=contact.animal;cooldowns.set(owner,now+WILDLIFE_BUMP_COOLDOWN_MS);
}
export function endWildlifeContact(owner:symbol){if(contact?.owner===owner)contact=null;}
export function wildlifeBraced(){return contact!==null;}
export function takeWildlifeImpact(){const result=pending;pending=null;if(result)recovering=true;return result;}
export function finishWildlifeImpact(){recovering=false;}
export function clearWildlifeContact(){contact=null;pending=null;recovering=false;}
// Hysteresis: pups run into the den when approached, and only emerge once the visitor leaves.
export function pupShouldHide(distance:number,walking:boolean){return walking&&distance<3.8;}
export function pupCanEmerge(distance:number,walking:boolean){return !walking||distance>8;}


// Capsule around the rendered trunk, legs and muzzle. The old ellipse was
// narrower at the nose and only padded for a point-sized player; the visible
// avatar could intersect it before contact registered.
export type WildlifeBody=Point2&{y:number;yaw:number;kind:WildlifeKind;pup?:boolean;guardian?:Point2};
// World-space model measurements: half-width, forward extent, rear extent, height.
const bodySizes:Record<WildlifeKind,[number,number,number,number]>={
 bear:[.75,1.82,1.28,1.82],wolf:[.35,1.14,.94,1.16],
 deer:[.44,1.40,1.12,2.05],elk:[.57,1.81,1.46,2.65],
 moose:[.68,2.05,1.65,2.95],goat:[.31,1.0,.75,1.5],
 fox:[.24,.80,.78,.85],coyote:[.30,.96,.89,1.02],rabbit:[.18,.49,.38,.55]
};
export const WILDLIFE_PLAYER_RADIUS=.43;
const PLAYER_HEIGHT=1.98;
const bodies=new Map<symbol,WildlifeBody>();
export function setWildlifeBody(owner:symbol,body:WildlifeBody){bodies.set(owner,body);}
export function removeWildlifeBody(owner:symbol){bodies.delete(owner);cooldowns.delete(owner);}
function bodyClearance(body:WildlifeBody,p:Point2,footY:number){
 const [width,front,back,height]=bodySizes[body.kind],scale=body.pup?.46:1;
 if(footY>body.y+height*scale||footY+PLAYER_HEIGHT<body.y)return Infinity;
 const dx=p.x-body.x,dz=p.z-body.z,c=Math.cos(body.yaw),s=Math.sin(body.yaw);
 const localX=dx*c-dz*s,localZ=dx*s+dz*c;
 const radius=width*scale;
 const closestZ=Math.max((-front+width)*scale,Math.min((back-width)*scale,localZ));
 return Math.hypot(localX,localZ-closestZ)-radius-WILDLIFE_PLAYER_RADIUS;
}
// Front-facing animation begins just outside the same capsule that stops walking.
export function wildlifeCanBump(body:WildlifeBody,player:Point2,view:Point2,footY:number){
 return !body.guardian&&!body.pup&&bodyClearance(body,player,footY)<=.20&&facesWildlife(body,body.yaw,player,view);
}
// Body contact from any angle queues a minor shove, not a full attack.
export function queueWildlifeBodyImpact(owner:symbol,body:WildlifeBody,now=performance.now()){
 if(body.guardian||body.pup||!available(owner,now))return false;
 pending={x:body.x,z:body.z,strength:wildlifeContactProfile[body.kind].strength};
 cooldowns.set(owner,now+WILDLIFE_BUMP_COOLDOWN_MS);
 return true;
}
export function bumpWildlifeBody(body:WildlifeBody,now=performance.now()){
 for(const [owner,current] of bodies)if(current===body)return queueWildlifeBodyImpact(owner,body,now);
 return false;
}
export function wildlifeBodyBlocks(body:WildlifeBody,from:Point2,to:Point2,footY:number){
 const before=bodyClearance(body,from,footY),after=bodyClearance(body,to,footY);
 // Existing overlap can only be escaped, never made worse.
 return after<0&&after<before-1e-6;
}
export function wildlifeBodyTouches(body:WildlifeBody,point:Point2,footY:number){
 return bodyClearance(body,point,footY)<0;
}
// A moving/turning model must also respect the same boundary. Allow an
// existing overlap to separate, but never move or rotate farther into it.
export function wildlifeBodyAllowsPose(previous:WildlifeBody,next:WildlifeBody,point:Point2,footY:number){
 const after=bodyClearance(next,point,footY);
 return after>=0||after>bodyClearance(previous,point,footY)+1e-6;
}
export function wildlifeBodyContact(from:Point2,to:Point2,footY:number){
 for(const body of bodies.values()){
  if(Math.abs(to.x-body.x)>4||Math.abs(to.z-body.z)>4)continue;
  if(wildlifeBodyBlocks(body,from,to,footY))return body;
 }
 return null;
}
// Vehicle contact uses the same animal capsule, with the vehicle's physical
// rectangle rather than the smaller walking avatar radius.
export function wildlifeBodyTouchesVehicle(body:WildlifeBody,vehicle:Point2&{yaw:number},width:number,length:number,groundY:number,height:number){
 const [radius,front,back,bodyHeight]=bodySizes[body.kind],scale=body.pup?.46:1;
 if(groundY>body.y+bodyHeight*scale||groundY+height<body.y)return false;
 const sx=Math.sin(body.yaw),sz=Math.cos(body.yaw);
 const a={x:body.x-sx*(front-radius)*scale,z:body.z-sz*(front-radius)*scale};
 const b={x:body.x+sx*(back-radius)*scale,z:body.z+sz*(back-radius)*scale};
 const c=Math.cos(vehicle.yaw),s=Math.sin(vehicle.yaw);
 const distance=(t:number)=>{
  const dx=a.x+(b.x-a.x)*t-vehicle.x,dz=a.z+(b.z-a.z)*t-vehicle.z;
  const x=Math.max(0,Math.abs(dx*c-dz*s)-width/2),z=Math.max(0,Math.abs(dx*s+dz*c)-length/2);
  return x*x+z*z;
 };
 let lo=0,hi=1;
 for(let i=0;i<24;i++){const l=(2*lo+hi)/3,r=(lo+2*hi)/3;if(distance(l)<distance(r))hi=r;else lo=l;}
 return Math.min(distance(0),distance(1),distance((lo+hi)/2))<=(radius*scale)**2;
}
export function wildlifeVehicleContact(vehicle:Point2&{yaw:number},width:number,length:number,ground:()=>number,height:number){
 let y:number|undefined;
 for(const body of bodies.values()){
  if(body.guardian||Math.hypot(vehicle.x-body.x,vehicle.z-body.z)>Math.hypot(width,length)/2+3.2)continue;
  y??=ground();
  if(wildlifeBodyTouchesVehicle(body,vehicle,width,length,y,height))return body;
 }
 return null;
}
// The last cave approach runs north (negative Z). Exit movement never resets,
// regardless of camera view or which way the animal is facing.
export function caveGuardianReset(body:WildlifeBody,moveZ:number){
 return body.guardian&&moveZ<-.001?body.guardian:null;
}
