// Highway residents are deterministic, independent of town residents.
// Only the cells around the player are sampled; there are no global NPC ticks.
import {WEST_HIGHWAY_START_X,WEST_ROADBLOCK_X,WEST_ROADBLOCK_D,WEST_HIGHWAY_SURFACE_WIDTH,WEST_UNITS_PER_KM,westRoadPose,westRoadHit,westTerrainSurface,westLotSurface,westFuelSurface,westFuelStations} from "./westHighway";
import {STREET_WIDTH} from "./streetDimensions";
import {trafficArcAt,trafficDAt,TRAFFIC_GAP} from "./westTraffic";
import type {CarPose} from "./carRentals";

export const HIGHWAY_PERSON_KINDS=["cyclist","jogger","walker","hitchhiker"] as const;
export type HighwayPersonKind=typeof HIGHWAY_PERSON_KINDS[number];
type Side=1|-1;
export const HIGHWAY_PERSON_SPECS={
 cyclist:{speed:3.2,width:.50,length:1.75,offset:3.30,shirt:"#298be0"},
 jogger:{speed:2.8,width:.47,length:.46,offset:4.10,shirt:"#f39c25"},
 walker:{speed:1.35,width:.46,length:.40,offset:4.20,shirt:"#2d9474"},
 hitchhiker:{speed:1.1,width:.68,length:.43,offset:2.65,shirt:"#8854b0"},
} as const;
const start=trafficArcAt(22),end=trafficArcAt(WEST_ROADBLOCK_D-22);
const count=Math.max(1,Math.round((end-start)/TRAFFIC_GAP));
export const HIGHWAY_PERSON_GAP=(end-start)/count;
export const HIGHWAY_PERSON_COUNT=count*2;
export const HIGHWAY_PERSON_RADIUS=240;
export const HIGHWAY_PERSON_MAX_SPEED=3.2;
const mod=(a:number,m:number)=>((a%m)+m)%m;
const palette=["#ef7929","#2d9ad5","#ae4b78","#49a572","#b59d36","#7652c5","#bd4943","#258a86"];
const hitchhikerShirts=["#8854b0","#e44335","#297bdb","#339d52","#f0cf39","#eb822a","#dc76b5","#16a9ac","#eeeeee","#785033"] as const;
// The route stays inside a surveyed cell to prevent different-speed users
// catching one another or teleporting across the map. Both shoulders are used.
type Track={id:string;kind:HighwayPersonKind;side:Side;st:number;en:number;phase:number;shirt:string};
export type HighwayPerson=CarPose&{id:string;kind:HighwayPersonKind;side:Side;direction:Side;arc:number;shirt:string;track:Track};
let preview:{tracks:Track[];time:number;started:boolean;signs:HitchWarningSign[]}|null=null;
export const highwayPersonKind=(value:string|null):HighwayPersonKind=>HIGHWAY_PERSON_KINDS.find(k=>k===value)??"cyclist";
function trackAt(index:number,side:Side):Track{
 const kind=HIGHWAY_PERSON_KINDS[mod(index+(side===1?0:2),4)];
 const cell=start+(index+(side===1?.26:.74))*HIGHWAY_PERSON_GAP;
 // Hitchhikers keep moving with traffic on the right shoulder. Their
 // continuous one-way route wraps only at the highway endpoints.
 if(kind==="hitchhiker")return {id:side+":"+index,kind,side,st:start,en:end,phase:cell-start,shirt:hitchhikerShirts[mod(Math.floor(index/4)+(side===1?0:5),hitchhikerShirts.length)]};
 const span=HIGHWAY_PERSON_GAP*.22;
 const st=Math.max(start,cell-span),en=Math.min(end,cell+span);
 return {id:side+":"+index,kind,side,st,en,phase:(en-st)*(side===1?.65:1.35),shirt:palette[mod(index*3+(side===1?1:4),palette.length)]};
}
function at(track:Track,time:number):HighwayPerson{
 const spec=HIGHWAY_PERSON_SPECS[track.kind],span=track.en-track.st;
 const hitch=track.kind==="hitchhiker";
 const progress=hitch?mod(track.phase+track.side*time*spec.speed,span):mod(track.phase+time*spec.speed,span*2);
 const direction:Side=hitch?track.side:progress<span?1:-1;
 const facing=hitch?-direction:direction;
 const arc=track.st+(hitch?progress:direction===1?progress:span*2-progress),p=westRoadPose(trafficDAt(arc));
 const cross=track.side*spec.offset;
 // The existing character/bicycle model faces positive local Z.
 return {id:track.id,kind:track.kind,side:track.side,direction,arc,shirt:track.shirt,track,
  x:p.x-p.tz*cross,z:p.z+p.tx*cross,yaw:Math.atan2(p.tx*facing,p.tz*facing)};
}
export const highwayPersonGround=(person:HighwayPerson)=>westTerrainSurface(person.x,person.z)+.055;
export function nearbyHighwayPeople(x:number,z:number,time:number,radius=HIGHWAY_PERSON_RADIUS):HighwayPerson[]{
 if(x>WEST_HIGHWAY_START_X+radius||x<WEST_ROADBLOCK_X-radius||z<-230-radius||z>28+radius)return [];
 const arc=trafficArcAt(WEST_HIGHWAY_START_X-x),out:HighwayPerson[]=[];
 const test=(track:Track)=>{
  const person=at(track,preview?preview.time:time);
  if(Math.hypot(person.x-x,person.z-z)<=radius)out.push(person);
 };
 if(preview){for(const track of preview.tracks)test(track);}
 else for(const side of [1,-1] as const){
  const nearest=Math.floor((arc-start)/HIGHWAY_PERSON_GAP),n=Math.ceil(radius/HIGHWAY_PERSON_GAP)+1;
  for(let i=Math.max(0,nearest-n);i<=Math.min(count-1,nearest+n);i++){
   const track=trackAt(i,side);if(track.kind!=="hitchhiker")test(track);
  }
  // Invert the shared movement clock to find only the nearby hitchhiker
  // origins, rather than evaluating every hitchhiker along the highway.
  const origin=mod(arc-start-side*time*HIGHWAY_PERSON_SPECS.hitchhiker.speed,end-start);
  const first=Math.floor(origin/HIGHWAY_PERSON_GAP),visited=new Set<number>();
  for(let i=first-n;i<=first+n;i++){
   const index=mod(i,count);if(visited.has(index))continue;visited.add(index);
   const track=trackAt(index,side);if(track.kind==="hitchhiker")test(track);
  }
 }
 return out.sort((a,b)=>Math.hypot(a.x-x,a.z-z)-Math.hypot(b.x-x,b.z-z));
}
// Exact oriented footprint intersection, not a loose distance-to-centre trigger.
function overlaps(car:CarPose,width:number,length:number,person:HighwayPerson){
 const spec=HIGHWAY_PERSON_SPECS[person.kind];
 const ax=Math.cos(car.yaw),az=-Math.sin(car.yaw),bx=Math.cos(person.yaw),bz=-Math.sin(person.yaw),dx=person.x-car.x,dz=person.z-car.z;
 for(const [x,z] of [[ax,az],[-az,ax],[bx,bz],[-bz,bx]]){
  const a=Math.abs(x*ax+z*az)*width/2+Math.abs(-x*az+z*ax)*length/2;
  const b=Math.abs(x*bx+z*bz)*spec.width/2+Math.abs(-x*bz+z*bx)*spec.length/2;
  if(Math.abs(dx*x+dz*z)>=a+b)return false;
 }
 return true;
}
export function highwayPersonImpact(car:CarPose,width:number,length:number,people:readonly HighwayPerson[],time:number,secondsBefore=0){
 for(const person of people){
  if(Math.hypot(car.x-person.x,car.z-person.z)>length+2+HIGHWAY_PERSON_MAX_SPEED*secondsBefore)continue;
  const current=secondsBefore>0?at(person.track,preview?Math.max(0,preview.time-secondsBefore):time-secondsBefore):person;
  if(overlaps(car,width,length,current))return current;
 }
 return null;
}
export function highwayPersonTransitionBlocked(x:number,z:number,nx:number,nz:number,time:number){
 if(x>WEST_HIGHWAY_START_X+2||x<WEST_ROADBLOCK_X)return false;
 for(const p of nearbyHighwayPeople(x,z,time,4)){
  const spec=HIGHWAY_PERSON_SPECS[p.kind],c=Math.cos(p.yaw),s=Math.sin(p.yaw);
  const d=(a:number,b:number)=>{const dx=a-p.x,dz=b-p.z;return ((dx*c-dz*s)/(spec.width/2+.36))**2+((dx*s+dz*c)/(spec.length/2+.36))**2;};
  if(d(nx,nz)<1&&d(nx,nz)<=d(x,z))return true;
 }
 return false;
}
export const HIGHWAY_ARREST_ROOM="LB-COPSHOP-001";
export function highwayArrestMessage(kind:HighwayPersonKind){
 const name=kind==="walker"?"pedestrian":kind;
 return "You've been arrested for hitting a "+name+". Your rental has been returned. Watch the shoulders next time!";
}

export const HITCH_PICKUP_MESSAGE="Congratulations! Your act of kindness has earned you a complimentary stay at the town jail. Picking up hitchhikers is illegal. Your rental has been returned.";
// A stopped car alongside a hitchhiker, from either the adjacent lane or
// shoulder. Use the dashboard zero-speed tolerance and a car-length pickup zone.
export const HITCH_STOP_SPEED=.13;
export function stoppedBesideHitchhiker(car:CarPose,length:number,speed:number,people:readonly HighwayPerson[]){
 if(Math.abs(speed)>HITCH_STOP_SPEED)return null;
 const hit=westRoadHit(car.x,car.z);
 if(!hit||Math.abs(hit.cross)<.3||Math.abs(hit.cross)>WEST_HIGHWAY_SURFACE_WIDTH/2)return null;
 for(const p of people){
  if(p.kind!=="hitchhiker"||hit.cross*p.side<=0)continue;
  const road=westRoadPose(trafficDAt(p.arc)),dx=car.x-p.x,dz=car.z-p.z;
  if(Math.abs(dx*road.tx+dz*road.tz)<=length/2+3.25&&Math.abs(-dx*road.tz+dz*road.tx)<=2.85)return p;
 }
 return null;
}
export type HitchWarningSign=CarPose&{id:string;arc:number;side:Side};
// Stationary warning signs repeat on both approaches throughout the open
// highway. Hitchhikers move independently; signs must never move with them.
export const HITCH_SIGN_GAP=WEST_UNITS_PER_KM;
const HITCH_SIGN_OFFSET=7.15;
function hitchWarningAt(arc:number,side:Side,id:string):HitchWarningSign{
 const p=westRoadPose(trafficDAt(arc)),cross=side*HITCH_SIGN_OFFSET;
 return {id,arc,side,x:p.x-p.tz*cross,z:p.z+p.tx*cross,yaw:Math.atan2(-p.tx*side,-p.tz*side)};
}
function safeWarning(arc:number,side:Side,id:string){
 // Keep supports and board clear of property entrances and fuel forecourts.
 for(const delta of [0,15,-15,30,-30,45,-45,60,-60]){
  const a=arc+delta;if(a<8||a>end+8)continue;
  const sign=hitchWarningAt(a,side,id);
  const road=westRoadPose(trafficDAt(a));
  if(westFuelStations.some(station=>Math.abs(station.d-road.d)<24))continue;
  if([-5,0,5].every(delta=>!westLotSurface(sign.x+road.tx*delta,sign.z+road.tz*delta)&&!westFuelSurface(sign.x+road.tx*delta,sign.z+road.tz*delta)))return sign;
 }
 return null;
}
const warningCount=Math.max(1,Math.ceil((end-start)/HITCH_SIGN_GAP));
export function nearbyHitchWarnings(x:number,radius=360):HitchWarningSign[]{
 if(preview)return preview.signs.filter(s=>Math.abs(s.x-x)<=radius);
 if(x>WEST_HIGHWAY_START_X+radius||x<WEST_ROADBLOCK_X-radius)return [];
 const arc=trafficArcAt(WEST_HIGHWAY_START_X-x),i=Math.floor((arc-start)/HITCH_SIGN_GAP),n=Math.ceil(radius/HITCH_SIGN_GAP)+2,out:HitchWarningSign[]=[];
 for(let j=Math.max(0,i-n);j<=Math.min(warningCount,i+n);j++)for(const side of [1,-1] as const){
  const a=Math.min(end-8,Math.max(start, start+j*HITCH_SIGN_GAP+(side===1?0:HITCH_SIGN_GAP*.5)));
  const sign=safeWarning(a,side,side+":"+j);
  if(sign&&Math.abs(sign.x-x)<=radius&&!out.some(s=>s.side===side&&Math.abs(s.arc-sign.arc)<2))out.push(sign);
 }
 return out;
}

// Compact QA only: freeze until W, with a predictable target and three
// additional moving residents. Production has no artificial spawn layout.
export function prepareHighwayPeoplePreview(kind:HighwayPersonKind,collision:boolean,direction:Side=1,pickup=false){
 const arc=trafficArcAt(4195),p=westRoadPose(trafficDAt(arc)),tracks:Track[]=[];
 for(let i=0;i<4;i++){
  const type=HIGHWAY_PERSON_KINDS[mod(HIGHWAY_PERSON_KINDS.indexOf(kind)+i,4)];
  const center=arc+direction*((pickup&&kind==="hitchhiker"?30:36)+i*67),side:Side=type==="hitchhiker"||i%2===0?direction:direction===1?-1:1;
  const span=100,st=center-span,en=center+span;
  // Initial motion toward the test driver.
  tracks.push({id:"preview-"+i,kind:type,side,st,en,phase:type==="hitchhiker"?span:direction===1?3*span:span,shirt:HIGHWAY_PERSON_SPECS[type].shirt});
 }
 preview={tracks,time:0,started:false,signs:[hitchWarningAt(arc+direction*15,direction,"preview-warning")]};
 const cross=direction*(collision?HIGHWAY_PERSON_SPECS[kind].offset:1.05);
 return {x:p.x-p.tz*cross,z:p.z+p.tx*cross,yaw:Math.atan2(-p.tx*direction,-p.tz*direction)};
}
export function advanceHighwayPeoplePreview(dt:number,accelerating:boolean){
 if(!preview)return;
 if(accelerating)preview.started=true;
 if(preview.started)preview.time+=Math.max(0,Math.min(dt,.09));
}
export function highwayPeoplePreviewMoving(){return !preview||preview.started;}
// Used by regression tests and keeps all model footprints on the shoulder.
export function highwayPersonOnShoulder(p:HighwayPerson){
 const hit=westRoadHit(p.x,p.z),spec=HIGHWAY_PERSON_SPECS[p.kind];
 return !!hit&&Math.abs(hit.cross)-spec.width/2>STREET_WIDTH/2&&Math.abs(hit.cross)+spec.width/2<WEST_HIGHWAY_SURFACE_WIDTH/2;
}
