// The traffic clock defines positions analytically; there are no hundreds of
// independently ticking AI vehicles. Only the nearest few slots are sampled.
import {WEST_HIGHWAY_START_X,WEST_ROADBLOCK_X,WEST_ROADBLOCK_D,WEST_UNITS_PER_KM,westRoadPose,westRoadCenter,westRoadHit,westTerrainSurface} from "./westHighway";
import {HOSPITAL_X,HOSPITAL_Z} from "./hospitalInterior";
import type {CarPose} from "./carRentals";
import {TRAFFIC_FLEET,TRAFFIC_KINDS,fleetKind,trafficColor,type TrafficKind} from "./trafficFleet";

// Two moving vehicles close the gap at their combined speed. A 10 km
// same-direction gap gives roughly 5 km between oncoming meetings at equal speed.
export const TRAFFIC_SPACING=10*WEST_UNITS_PER_KM;
export const TRAFFIC_LANE=1.05;
export const POLICE_WIDTH=TRAFFIC_FLEET.police.width,POLICE_LENGTH=TRAFFIC_FLEET.police.length;
export const TRAFFIC_SPEED=16,TRAFFIC_RADIUS=850;
export const TRAFFIC_HOSPITAL={x:HOSPITAL_X,z:HOSPITAL_Z+4,yaw:Math.PI};
export const TRAFFIC_CRASH_MESSAGE="Congratulations! You've discovered why the highway has two lanes. Your rental vehicle has been returned, and your hospital bill is in the mail.";
type Direction=1|-1;
export type TrafficPose=CarPose&{id:string;direction:Direction;arc:number;kind:TrafficKind;color:string};
type Sample={d:number;arc:number};
const samples:Sample[]=[{d:0,arc:0}];
for(let d=0,arc=0;d<WEST_ROADBLOCK_D;){
 const n=Math.min(d+8,WEST_ROADBLOCK_D);
 arc+=Math.hypot(n-d,westRoadCenter(n)-westRoadCenter(d));d=n;samples.push({d,arc});
}
function interpolate(value:number,key:"d"|"arc",other:"d"|"arc"){
 let a=0,b=samples.length-1;
 value=Math.max(0,Math.min(samples[b][key],value));
 while(b-a>1){const m=(a+b)>>1;if(samples[m][key]<=value)a=m;else b=m;}
 const lo=samples[a],hi=samples[b];
 return lo[other]+(hi[other]-lo[other])*(value-lo[key])/(hi[key]-lo[key]);
}
export const trafficArcAt=(d:number)=>interpolate(d,"d","arc");
export const trafficDAt=(arc:number)=>interpolate(arc,"arc","d");
const start=trafficArcAt(20),end=trafficArcAt(WEST_ROADBLOCK_D-20),routeLength=end-start;
// Evenly divide the surveyed route so the wrap gap is just like other gaps.
const slots=Math.max(1,Math.round(routeLength/TRAFFIC_SPACING));
export const TRAFFIC_GAP=routeLength/slots;
const mod=(v:number,n:number)=>((v%n)+n)%n;
export function trafficLanePose(arc:number,direction:Direction):CarPose{
 const p=westRoadPose(trafficDAt(arc)),cross=direction*TRAFFIC_LANE;
 return {x:p.x-p.tz*cross,z:p.z+p.tx*cross,yaw:Math.atan2(-p.tx*direction,-p.tz*direction)};
}
// Preview traffic remains stopped until the player presses W. A short test
// spacing allows repeat encounters without waiting for several game kilometres.
export const TRAFFIC_PREVIEW_GAP=500,TRAFFIC_PREVIEW_LEAD=96;
let preview:{arc:number;direction:Direction;time:number;started:boolean;kind:TrafficKind;fleet:boolean}|null=null;
export function prepareTrafficPreview(arc:number,direction:Direction,kind:TrafficKind="police",fleet=false){preview={arc,direction,time:0,started:false,kind,fleet};}
export function advanceTrafficPreview(dt:number,accelerating:boolean){
 if(!preview)return;
 if(!preview.started&&accelerating)preview.started=true;
 if(preview.started)preview.time+=Math.max(0,Math.min(dt,.09));
}
export function nearbyTraffic(x:number,z:number,time:number,radius=TRAFFIC_RADIUS):TrafficPose[]{
 if(x>WEST_HIGHWAY_START_X+radius||x<WEST_ROADBLOCK_X-radius||z<-230-radius||z>28+radius)return [];
 const arc=trafficArcAt(WEST_HIGHWAY_START_X-x),result:TrafficPose[]=[];
 const count=preview?Math.max(1,Math.round(routeLength/TRAFFIC_PREVIEW_GAP)):slots;
 const gap=routeLength/count;
 const distance=(preview?preview.time:time)*TRAFFIC_SPEED;
 if(preview)radius=Math.min(radius,450);
 for(const direction of [1,-1] as const){
  const initial=preview?(direction===preview.direction?preview.arc:preview.arc+preview.direction*TRAFFIC_PREVIEW_LEAD-direction*gap*.5)-start:(direction===1?0:gap*.5);
  const raw=direction*distance+initial,phase=mod(raw,gap),cycle=Math.floor(raw/gap);
  const nearest=Math.round((arc-start-phase)/gap),range=Math.ceil(radius/gap)+1;
  for(let i=nearest-range;i<=nearest+range;i++){
   if(i<0||i>=count)continue;
   const at=start+phase+i*gap,p=trafficLanePose(at,direction);
   if(Math.hypot(p.x-x,p.z-z)>radius)continue;
   const index=i-cycle;
   // QA: the first incoming vehicle is exactly the requested model. Other
   // vehicles cycle through the fleet, with a deterministic identity.
   const kind=preview?(!preview.fleet?preview.kind:direction===preview.direction?TRAFFIC_KINDS[mod(TRAFFIC_KINDS.indexOf(preview.kind)-index*direction,TRAFFIC_KINDS.length)]:fleetKind(index,direction)):fleetKind(index,direction);
   result.push({...p,id:direction+":"+index,direction,arc:at,kind,color:trafficColor(kind,index)});
  }
 }
 return result;
}
// Oriented rectangle overlap, using the same dimensions as the visible cars.
// Correctly separated lanes never collide just because their centres pass.
type ContactVehicle=CarPose&{kind?:TrafficKind};
const dimensions=(b:ContactVehicle)=>TRAFFIC_FLEET[b.kind??"police"];
export function trafficOverlaps(a:CarPose,width:number,length:number,b:ContactVehicle){
 const box=dimensions(b);
 const ax=Math.cos(a.yaw),az=-Math.sin(a.yaw),bx=Math.cos(b.yaw),bz=-Math.sin(b.yaw),dx=b.x-a.x,dz=b.z-a.z;
 const axes=[[ax,az],[-az,ax],[bx,bz],[-bz,bx]];
 for(const [x,z] of axes){
  const ar=Math.abs(x*ax+z*az)*width/2+Math.abs(-x*az+z*ax)*length/2;
  const br=Math.abs(x*bx+z*bz)*box.width/2+Math.abs(-x*bz+z*bx)*box.length/2;
  if(Math.abs(dx*x+dz*z)>=ar+br)return false;
 }
 return true;
}
// Serious impact requires opposing fronts and at least half-width bumper
// overlap. Side/rear/quarter-width contacts are scrapes, not hospital trips.
export function trafficContactKind(p:CarPose,width:number,length:number,b:ContactVehicle):"crash"|"scrape"{
 const box=dimensions(b);
 const bx=Math.cos(b.yaw),bz=-Math.sin(b.yaw),ax=Math.cos(p.yaw),az=-Math.sin(p.yaw);
 const facing=Math.cos(p.yaw-b.yaw);
 const fx=p.x-Math.sin(p.yaw)*length/2-b.x,fz=p.z-Math.cos(p.yaw)*length/2-b.z;
 const lateral=fx*bx+fz*bz,longitudinal=fx*Math.sin(b.yaw)+fz*Math.cos(b.yaw);
 const half=width*.5*Math.abs(ax*bx+az*bz);
 const overlap=Math.max(0,Math.min(box.width/2,lateral+half)-Math.max(-box.width/2,lateral-half));
 return facing<=-.75&&Math.abs(longitudinal+box.length/2)<=.95&&overlap>=box.width*.5?"crash":"scrape";
}
// Minimum lateral separation in the passing vehicle's frame; steer stays
// entirely under player control. The caller validates the road and obstacles.
export function trafficScrapeClearance(p:CarPose,width:number,length:number,b:ContactVehicle):CarPose{
 const box=dimensions(b);
 const bx=Math.cos(b.yaw),bz=-Math.sin(b.yaw),ax=Math.cos(p.yaw),az=-Math.sin(p.yaw);
 const lateral=(p.x-b.x)*bx+(p.z-b.z)*bz;
 const reach=box.width/2+Math.abs(ax*bx+az*bz)*width/2+Math.abs(-ax*bz+az*bx)*length/2+.04;
 const shift=Math.sign(lateral||1)*Math.max(0,reach-Math.abs(lateral));
 return {...p,x:p.x+bx*shift,z:p.z+bz*shift};
}
// A long vehicle can graze the mathematical centreline on a bend. Do not
// punish a driver whose entire car is on the opposite side of that line.
export function safelySeparatedLanes(p:CarPose,width:number,length:number,car:TrafficPose){
 if(Math.cos(p.yaw-car.yaw)>-.55)return false;
 const c=Math.cos(p.yaw),s=Math.sin(p.yaw);
 for(const x of [-width/2,width/2])for(const z of [-length/2,length/2]){
  const hit=westRoadHit(p.x+c*x+s*z,p.z-s*x+c*z);
  if(!hit||hit.cross*car.direction>0)return false;
 }
 return true;
}
export function trafficImpact(p:CarPose,width:number,length:number,traffic:readonly TrafficPose[],secondsBefore=0){
 // Frozen preview cars cannot advance backwards while waiting for W.
 if(preview&&!preview.started)secondsBefore=0;
 let scrape:null|{car:TrafficPose;pose:ContactVehicle;kind:"crash"|"scrape"}=null;
 for(const car of traffic){
  if(Math.hypot(p.x-car.x,p.z-car.z)>length+TRAFFIC_FLEET[car.kind].length+TRAFFIC_SPEED*secondsBefore+2)continue;
  const arc=car.arc-car.direction*TRAFFIC_SPEED*secondsBefore;
  if(arc<start||arc>end)continue;
  const b=secondsBefore===0?car:{...trafficLanePose(arc,car.direction),kind:car.kind};
  if(!trafficOverlaps(p,width,length,b)||safelySeparatedLanes(p,width,length,car))continue;
  const kind=trafficContactKind(p,width,length,b),impact={car,pose:b,kind};
  if(kind==="crash")return impact;
  scrape=impact;
 }
 return scrape;
}
export function trafficPreview(direction:Direction,crash:boolean,bend=false,scrape=false,kind:TrafficKind="police",shoulder=false){
 const arc=trafficArcAt(bend?290:4195),p=trafficLanePose(arc,direction);
 const t=trafficLanePose(arc,direction===1?-1:1);
 // Shift the test car toward the line just enough for a quarter-width overlap.
 const overlapMove=1-(.825+TRAFFIC_FLEET[kind].width*.25)/(2*TRAFFIC_LANE);
 const road=westRoadPose(trafficDAt(arc)),shoulderPose={...p,x:road.x-road.tz*direction*3.4,z:road.z+road.tx*direction*3.4};
 const pose=shoulder?shoulderPose:crash?{...t,yaw:p.yaw}:scrape?{x:p.x+(t.x-p.x)*overlapMove,z:p.z+(t.z-p.z)*overlapMove,yaw:p.yaw}:p;
 return {pose,trafficArc:arc+direction*TRAFFIC_PREVIEW_LEAD,trafficDirection:-direction as Direction};
}

// Pedestrian impacts share the actual fleet's oriented vehicle footprints.
// Sample elapsed movement so a fast vehicle cannot pass through a stationary
// avatar between frames. Reject elevated players and clear shoulder positions.
export function trafficPedestrianContact(x:number,z:number,footY:number,pose:CarPose,kind:TrafficKind){
 const d=TRAFFIC_FLEET[kind],dx=x-pose.x,dz=z-pose.z,c=Math.cos(pose.yaw),s=Math.sin(pose.yaw);
 const side=dx*c-dz*s,along=dx*s+dz*c;
 if(Math.abs(side)>d.width/2+.30||Math.abs(along)>d.length/2+.30)return false;
 const roadY=westTerrainSurface(pose.x,pose.z)+.135;
 return footY<=roadY+d.height&&footY+1.65>=roadY;
}
export function trafficPedestrianImpact(x:number,z:number,footY:number,time:number,delta:number){
 if(x>WEST_HIGHWAY_START_X||x<WEST_ROADBLOCK_X||z<-235||z>33)return false;
 const elapsed=Math.min(Math.max(delta,0),.5),count=Math.max(1,Math.ceil(elapsed*TRAFFIC_SPEED/.35));
 for(const car of nearbyTraffic(x,z,time,25+elapsed*TRAFFIC_SPEED)){
  for(let i=0;i<=count;i++){
   const pose=i===0?car:trafficLanePose(car.arc-car.direction*TRAFFIC_SPEED*elapsed*i/count,car.direction);
   if(trafficPedestrianContact(x,z,footY,pose,car.kind))return true;
  }
 }
 return false;
}
export function preparePedestrianTrafficPreview(kind:TrafficKind){
 const arc=trafficArcAt(4195),p=trafficLanePose(arc,1);
 prepareTrafficPreview(arc-30,1,kind);
 advanceTrafficPreview(0,true);
 return {...p,yaw:p.yaw+Math.PI};
}
