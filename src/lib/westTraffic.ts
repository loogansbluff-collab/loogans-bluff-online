// The traffic clock defines positions analytically; there are no hundreds of
// independently ticking AI vehicles. Only the nearest few slots are sampled.
import {WEST_HIGHWAY_START_X,WEST_ROADBLOCK_X,WEST_ROADBLOCK_D,WEST_UNITS_PER_KM,westRoadPose,westRoadCenter} from "./westHighway";
import {HOSPITAL_X,HOSPITAL_Z} from "./hospitalInterior";
import type {CarPose} from "./carRentals";

// Two moving vehicles close the gap at their combined speed. A 10 km
// same-direction gap gives roughly 5 km between oncoming meetings at equal speed.
export const TRAFFIC_SPACING=10*WEST_UNITS_PER_KM;
export const TRAFFIC_LANE=1.05;
export const POLICE_WIDTH=1.68,POLICE_LENGTH=3.95;
export const TRAFFIC_SPEED=16,TRAFFIC_RADIUS=850;
export const TRAFFIC_HOSPITAL={x:HOSPITAL_X,z:HOSPITAL_Z+4,yaw:Math.PI};
export const TRAFFIC_CRASH_MESSAGE="Congratulations! You've discovered why the highway has two lanes. Your rental vehicle has been returned, and your hospital bill is in the mail.";
type Direction=1|-1;
export type TrafficPose=CarPose&{id:string;direction:Direction;arc:number};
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
let clockOffset=0,previewStart:{arc:number;direction:Direction}|null=null;
// Preview-only setup; the first actual scene tick starts the clock, not page load.
export function prepareTrafficPreview(arc:number,direction:Direction){previewStart={arc,direction};}
function offset(direction:Direction,time:number){
 if(previewStart){const p=previewStart;previewStart=null;clockOffset=(p.arc-start-(p.direction===1?0:TRAFFIC_GAP*.5))/p.direction-TRAFFIC_SPEED*time;}
 return mod(direction*(time*TRAFFIC_SPEED+clockOffset)+(direction===1?0:TRAFFIC_GAP*.5),TRAFFIC_GAP);
}
export function nearbyTraffic(x:number,z:number,time:number,radius=TRAFFIC_RADIUS):TrafficPose[]{
 if(x>WEST_HIGHWAY_START_X+radius||x<WEST_ROADBLOCK_X-radius||z<-230-radius||z>28+radius)return [];
 const arc=trafficArcAt(WEST_HIGHWAY_START_X-x),result:TrafficPose[]=[];
 for(const direction of [1,-1] as const){
  const phase=offset(direction,time),nearest=Math.round((arc-start-phase)/TRAFFIC_GAP);
  const range=Math.ceil(radius/TRAFFIC_GAP)+1;
  for(let i=nearest-range;i<=nearest+range;i++){
   if(i<0||i>=slots)continue;
   const at=start+phase+i*TRAFFIC_GAP,p=trafficLanePose(at,direction);
   if(Math.hypot(p.x-x,p.z-z)>radius)continue;
   result.push({...p,id:direction+":"+i,direction,arc:at});
  }
 }
 return result;
}
// Oriented rectangle overlap, using the same dimensions as the visible cars.
// Correctly separated lanes never collide just because their centres pass.
export function trafficOverlaps(a:CarPose,width:number,length:number,b:CarPose){
 const ax=Math.cos(a.yaw),az=-Math.sin(a.yaw),bx=Math.cos(b.yaw),bz=-Math.sin(b.yaw),dx=b.x-a.x,dz=b.z-a.z;
 const axes=[[ax,az],[-az,ax],[bx,bz],[-bz,bx]];
 for(const [x,z] of axes){
  const ar=Math.abs(x*ax+z*az)*width/2+Math.abs(-x*az+z*ax)*length/2;
  const br=Math.abs(x*bx+z*bz)*POLICE_WIDTH/2+Math.abs(-x*bz+z*bx)*POLICE_LENGTH/2;
  if(Math.abs(dx*x+dz*z)>=ar+br)return false;
 }
 return true;
}
export function trafficImpact(p:CarPose,width:number,length:number,traffic:readonly TrafficPose[],secondsBefore=0){
 for(const car of traffic){
  if(Math.hypot(p.x-car.x,p.z-car.z)>length+POLICE_LENGTH+TRAFFIC_SPEED*secondsBefore+2)continue;
  const arc=car.arc-car.direction*TRAFFIC_SPEED*secondsBefore;
  if(arc<start||arc>end)continue;
  const b=secondsBefore===0?car:trafficLanePose(arc,car.direction);
  if(trafficOverlaps(p,width,length,b))return car;
 }
 return null;
}
export function trafficPreview(direction:Direction,crash:boolean,bend=false){
 const arc=trafficArcAt(bend?290:650),p=trafficLanePose(arc,direction);
 const t=trafficLanePose(arc,direction===1?-1:1);
 const pose=crash?{...t,yaw:p.yaw}:p;
 return {pose,trafficArc:arc+direction*54,trafficDirection:-direction as Direction};
}
