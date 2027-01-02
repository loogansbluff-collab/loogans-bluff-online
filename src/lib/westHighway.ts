// Independent, deterministic survey. The original airport approach is not
// extended in place: its distance-based junctions keep their exact positions.
import { mainlandSurfaceHeight } from "./mainlandTerrain";
import { STREET_WIDTH } from "./streetDimensions";
import { westPropertyNames } from "../data/westPropertyNames";
import { ruralHomeSpec,ruralHomeSolid,builtRuralLot } from "./westRuralHomes";

export const WEST_HIGHWAY_START_X=-540;
// Match the existing rendered shoulder strip; do not widen the road.
export const WEST_HIGHWAY_SURFACE_WIDTH=10.4;
export const WEST_TERRAIN_START_X=-648;
export const WEST_TERRAIN_NORTH=-542;
export const WEST_TERRAIN_SOUTH=198;
export const WEST_CHUNK_LENGTH=480;
export const WEST_TERRAIN_STEP=10;
export const WEST_LOT_COUNT=632;
// Existing 2.5 km airport sign: (671.236182 - 90.5) / 2.5.
export const WEST_UNITS_PER_KM=232.294473;
const clamp=(v:number,a=0,b=1)=>Math.max(a,Math.min(b,v));
const ease=(v:number)=>{const t=clamp(v);return t*t*(3-2*t);};
const mix=(a:number,b:number,t:number)=>a+(b-a)*t;
export function westRandom(n:number){let s=(n+0x6d2b79f5)|0;s=Math.imul(s^(s>>>15),s|1);s^=s+Math.imul(s^(s>>>7),s|61);return ((s^(s>>>14))>>>0)/4294967296;}
export function westRoadCenter(d:number){
  // Keep the joining stub straight until clear of the airport precinct.
  const u=Math.max(0,d-108);
  return -15-ease(u/280)*(83+49*Math.sin(u/392)+35*Math.sin(u/137)+13*Math.sin(u/71));
}
export function westRoadGrade(d:number){
  const u=Math.max(0,d-108);
  const rolling=ease(u/330)*(15+11*Math.sin(u/620)+5*Math.sin(u/233)+3*Math.cos(u/91));
  const base=mix(rolling,8,westFarmWeight(d));
  // Three deliberately surveyed crests, each with a long climb and steep
  // west-facing descent. Fade the smaller rolling grades during the pass.
  for(const crest of westMountainCrests){
    const t=d-crest;
    if(t>=-1100&&t<=1450){
      const profile= t<0?ease((t+1100)/1100):1-ease(t/850);
      const blend=ease((t+1100)/250)*(1-ease((t-1000)/450));
      return mix(base,8+88*profile,blend);
    }
  }
  return base;
}
type RoadPose={x:number;z:number;tx:number;tz:number;d:number};
export function westRoadPose(d:number):RoadPose{
  const slope=(westRoadCenter(d+.25)-westRoadCenter(d-.25))/.5,len=Math.hypot(1,slope);
  return {x:WEST_HIGHWAY_START_X-d,z:westRoadCenter(d),tx:-1/len,tz:slope/len,d};
}
export type WestLot={id:number;label:string;name:string;km:number;d:number;x:number;z:number;roadX:number;roadZ:number;tx:number;tz:number;nx:number;nz:number;side:number;markerX:number;markerZ:number;chunk:number};
const lotList:WestLot[]=[];
let lastD=0,lastArc=0,nextTarget=0;
for(let i=1;i<=WEST_LOT_COUNT;i++){
  const gap=1+westRandom(84011+i*197)*.5;
  nextTarget+=gap*WEST_UNITS_PER_KM;
  // Survey actual centreline arc length rather than the x-axis distance.
  while(lastArc<nextTarget){
    const d=lastD+4,segment=Math.hypot(4,westRoadCenter(d)-westRoadCenter(lastD));
    if(lastArc+segment>=nextTarget){lastD+=4*(nextTarget-lastArc)/segment;lastArc=nextTarget;break;}
    lastD=d;lastArc+=segment;
  }
  const p=westRoadPose(lastD),side=westRandom(6601+i*253)<.5?-1:1,nx=-p.tz*side,nz=p.tx*side;
  const offset=24+westRandom(7717+i*541)*4;
  const x=p.x+nx*offset,z=p.z+nz*offset;
  lotList.push({id:i,label:String(i).padStart(3,"0"),name:westPropertyNames[i-1],km:nextTarget/WEST_UNITS_PER_KM,d:lastD,x,z,roadX:p.x,roadZ:p.z,
    tx:p.tx,tz:p.tz,nx,nz,side,markerX:p.x+nx*6.4,markerZ:p.z+nz*6.4,chunk:Math.floor((WEST_TERRAIN_START_X-p.x)/WEST_CHUNK_LENGTH)});
}
export const westLots:readonly WestLot[]=lotList;
export const westMountainCrests=[105,210,420].map(id=>westLots[id-1].d);
export const WEST_FARM_CENTER=westMountainCrests[1]+1520;
export function westFarmWeight(d:number){return 1-ease((Math.abs(d-WEST_FARM_CENTER)-720)/420);}
export const WEST_OPEN_LOTS=612;
export const WEST_ROADBLOCK_D=westLots[WEST_OPEN_LOTS-1].d+38;
export const WEST_ROADBLOCK_X=WEST_HIGHWAY_START_X-WEST_ROADBLOCK_D;
export const WEST_ROADBLOCK_CHUNK=Math.floor((WEST_TERRAIN_START_X-WEST_ROADBLOCK_X)/WEST_CHUNK_LENGTH);
export const WEST_HIGHWAY_LENGTH=lastD+55;
export const WEST_HIGHWAY_END_X=WEST_HIGHWAY_START_X-WEST_HIGHWAY_LENGTH;
export const WEST_LAST_CHUNK=Math.floor((WEST_TERRAIN_START_X-WEST_HIGHWAY_END_X)/WEST_CHUNK_LENGTH);
const lotsByChunk=new Map<number,WestLot[]>();
for(const lot of westLots){const a=lotsByChunk.get(lot.chunk)??[];a.push(lot);lotsByChunk.set(lot.chunk,a);}
export function westLotsInChunk(chunk:number){return lotsByChunk.get(chunk)??[];}
export function westLotById(id:number){return Number.isInteger(id)&&id>=1&&id<=WEST_LOT_COUNT?westLots[id-1]:undefined;}
function nearbyLots(x:number){
  const c=Math.floor((WEST_TERRAIN_START_X-x)/WEST_CHUNK_LENGTH);
  return [...westLotsInChunk(c-1),...westLotsInChunk(c),...westLotsInChunk(c+1)];
}
export function westRoadHit(x:number,z:number){
  if(x>WEST_HIGHWAY_START_X+.7||x<WEST_HIGHWAY_END_X-4||z< -230||z>28)return null;
  let d=clamp(WEST_HIGHWAY_START_X-x,0,WEST_HIGHWAY_LENGTH);
  // Project onto a gently curved, strictly westward centreline.
  for(let i=0;i<3;i++){
    const p=westRoadPose(d),dot=(x-p.x)*p.tx+(z-p.z)*p.tz;
    d=clamp(d+dot*Math.max(.85,-p.tx),0,WEST_HIGHWAY_LENGTH);
  }
  const p=westRoadPose(d),dx=x-p.x,dz=z-p.z;
  return {...p,distance:Math.hypot(dx,dz),cross:-p.tz*dx+p.tx*dz};
}
export function nearWestHighway(x:number,z:number,pad=0){
  const p=westRoadHit(x,z);return !!p&&p.distance<=STREET_WIDTH/2+pad&&x>=WEST_HIGHWAY_END_X;
}
export function westLotDriveEnd(lot:WestLot){const len=Math.hypot(lot.x-lot.roadX,lot.z-lot.roadZ);return lot.id===1?len-6.7:builtRuralLot(lot.id)?len-5.4:len+2;}
export function westLotStakePositions(lot:WestLot){
  if(builtRuralLot(lot.id))return [];
  // Use local survey axes, not world X/Z corners; the driving corridor is ±2.3.
  return [-1,1].flatMap(a=>[-1,1].map(b=>({x:lot.x+a*lot.tx*9.5+b*lot.nx*9.5,z:lot.z+a*lot.tz*9.5+b*lot.nz*9.5})));
}
function lotLocal(lot:WestLot,x:number,z:number){
  const dx=x-lot.roadX,dz=z-lot.roadZ;
  return {along:dx*lot.tx+dz*lot.tz,offset:dx*lot.nx+dz*lot.nz};
}
export function westLotSurface(x:number,z:number,vehicle=false){
  if(x>WEST_HIGHWAY_START_X||x<WEST_HIGHWAY_END_X||z< -240||z>36)return false;
  for(const lot of nearbyLots(x)){
    const p=lotLocal(lot,x,z),center=Math.hypot(x-lot.roadX,z-lot.roadZ);
    if(center>44)continue;
    if(p.offset>=1.25&&p.offset<=Math.hypot(lot.x-lot.roadX,lot.z-lot.roadZ)+2&&Math.abs(p.along)<(vehicle?2.1:2.5))return true;
    if(Math.abs(x-lot.x)<(vehicle?7.8:10)&&Math.abs(z-lot.z)<(vehicle?7.8:10))return true;
  }
  return false;
}
export function westHighwayDrive(x:number,z:number){return x>=WEST_ROADBLOCK_X+2.4&&(nearWestHighway(x,z,(WEST_HIGHWAY_SURFACE_WIDTH-STREET_WIDTH)/2)||westLotSurface(x,z,true)||westFuelSurface(x,z,true));}
// Only apply full-footprint edge checks on the highway itself. Existing
// property entrances and fuel forecourts remain connected.
export function westHighwayVehicleFootprint(pose:{x:number;z:number;yaw:number},width:number,length:number){
  const hit=westRoadHit(pose.x,pose.z);
  if(!hit||hit.d<6||hit.distance>WEST_HIGHWAY_SURFACE_WIDTH/2||hit.distance<STREET_WIDTH/2)return true;
  const c=Math.cos(pose.yaw),s=Math.sin(pose.yaw);
  for(const x of [-width/2,width/2])for(const z of [-length/2,length/2]){
    if(!westHighwayDrive(pose.x+c*x+s*z,pose.z-s*x+c*z))return false;
  }
  return true;
}
export function westHighwayWalk(x:number,z:number){return x>=WEST_ROADBLOCK_X+.65&&(nearWestHighway(x,z,3.15)||westLotSurface(x,z)||westFuelSurface(x,z));}
// Local front (+z) faces the driveway and highway. Keep the visual model and street obstacles on the same surveyed lot.
export function firstFarmhouseYaw(lot:WestLot){return Math.atan2(-lot.nx,-lot.nz);}
export function firstFarmhouseBlocked(x:number,z:number){
  const lot=westLots[0],dx=x-lot.x,dz=z-lot.z;
  if(Math.hypot(dx,dz)>13)return false;
  const yaw=firstFarmhouseYaw(lot),c=Math.cos(yaw),s=Math.sin(yaw),lx=c*dx-s*dz,lz=s*dx+c*dz;
  const inside=(a:number,b:number,minX:number,maxX:number,minZ:number,maxZ:number)=>a>=minX-.22&&a<=maxX+.22&&b>=minZ-.22&&b<=maxZ+.22;
  return inside(lx,lz,-5.95,2.85,-5.1,1.99)||inside(lx,lz,2.7,7.0,-5.35,2.19)||inside(lx,lz,-4.6,1.5,3.43,3.65)&&!(lx>-2.55&&lx<-.55)||inside(lx,lz,-7.5,-4.4,7.52,7.68)||inside(lx,lz,7.7,7.9,7.52,7.68);
}
export function westHighwaySignBlocked(x:number,z:number){
  if(westFuelSolid(x,z,.18))return true;
  if(firstFarmhouseBlocked(x,z))return true;
  for(const lot of nearbyLots(x)){
    const spec=ruralHomeSpec(lot.id);if(!spec||Math.hypot(x-lot.x,z-lot.z)>14)continue;
    const yaw=firstFarmhouseYaw(lot),c=Math.cos(yaw),s=Math.sin(yaw),dx=x-lot.x,dz=z-lot.z;
    if(ruralHomeSolid(spec,c*dx-s*dz,s*dx+c*dz))return true;
  }
  if(x>WEST_HIGHWAY_START_X||x<WEST_HIGHWAY_END_X)return false;
  return nearbyLots(x).some(l=>Math.hypot(x-l.markerX+l.tx*2.5,z-l.markerZ+l.tz*2.5)<.48);
}
export function westHighwayExit(x:number,z:number){
  const p=westRoadHit(x,z);
  if(!p||p.distance>3.1)return null;
  const side=p.cross>=0?1:-1;
  return {x:p.x-p.tz*side*4.1,z:p.z+p.tx*side*4.1};
}
export function westHighwayLaneAssist(x:number,z:number,dx:number,dz:number,dt:number){
  const hit=westRoadHit(x,z);if(!hit||hit.distance>2.65)return null;
  const speed=Math.hypot(dx,dz);if(speed<1e-7)return null;
  const heading=(dx*hit.tx+dz*hit.tz)/speed;if(Math.abs(heading)<.55)return null;
  const error=Math.sign(heading)*.97-hit.cross,correction=clamp(error*2*dt,-2.6*dt,2.6*dt);
  return {x:-hit.tz*correction,z:hit.tx*correction};
}
// Alternating lakes with varied shore profiles, lengths and island clusters.
export const WEST_LAKE_PERIOD=2500;
type WestIsland={x:number;z:number;rx:number;rz:number;height:number};
export type WestLake={n:number;d:number;x:number;z:number;rx:number;rz:number;level:number;side:number;shape:number;islands:WestIsland[];color:string};
const lakeByIndex=new Map<number,WestLake>();
export const westLakes:WestLake[]=[];
for(let n=0;;n++){
  const d=1120+n*WEST_LAKE_PERIOD+(westRandom(n+2231)-.5)*420;
  if(d>WEST_ROADBLOCK_D-130)break;
  const rx=110+westRandom(n+930)*210;
  if(Math.abs(d-WEST_FARM_CENTER)<1140+rx*1.6)continue;
  const side=westLakes.length%2===0?-1:1;
  const rz=side<0?58+westRandom(n+991)*44:40+westRandom(n+991)*32;
  const z=side<0?-365-westRandom(n+637)*18:91+westRandom(n+637)*13;
  const x=WEST_HIGHWAY_START_X-d;
  const lake:WestLake={n,d,x,z,rx,rz,level:westRoadGrade(d)+1.8,side,shape:westRandom(n+4323)*6.28,islands:[],color:["#276a86","#237a87","#356e91","#337b91"][n%4]};
  // Wide islands, some forested; varied placement away from the shoreline.
  if(n%3===0||n%7===4){
    lake.islands.push({x:x+rx*(westRandom(n+525)-.5)*.48,z:z+rz*(westRandom(n+842)-.5)*.32,rx:Math.min(rx*.30,40+westRandom(n+42)*32),rz:Math.min(rz*.39,19+westRandom(n+821)*10),height:3+westRandom(n+562)*4});
    if(n%7===4&&rx>180)lake.islands.push({x:x-rx*.54,z:z+rz*.13,rx:rx*.13,rz:rz*.23,height:4});
  }
  lakeByIndex.set(n,lake);westLakes.push(lake);
}
export function westLakeAt(d:number){return lakeByIndex.get(Math.round((d-1120)/WEST_LAKE_PERIOD));}
export function westLakeRadius(lake:WestLake,a:number){
  // Alternating sheltered bays, lobes and narrow inlets; same function
  // feeds both terrain and rendered water. No repeated oval sticker.
  return 1+.105*Math.sin(a*3+lake.shape)+.075*Math.cos(a*5-lake.shape)+.035*Math.sin(a*8+lake.n);
}
export function westLakeField(x:number,z:number){
  const lake=westLakeAt(WEST_HIGHWAY_START_X-x);
  if(!lake)return {lake,field:Infinity};
  const dx=(x-lake.x)/lake.rx,dz=(z-lake.z)/lake.rz;
  const a=Math.atan2(dz,dx);
  return {lake,field:Math.hypot(dx,dz)/westLakeRadius(lake,a)};
}
export function westHighwayWater(x:number,z:number){
  const {lake,field}=westLakeField(x,z);
  return !!lake&&field<1.07&&westTerrainSurface(x,z)<lake.level+.16;
}
export function inWestTerrain(x:number,z:number){
  return x<=WEST_TERRAIN_START_X&&x>=WEST_TERRAIN_START_X-(WEST_LAST_CHUNK+1)*WEST_CHUNK_LENGTH&&z>=WEST_TERRAIN_NORTH&&z<=WEST_TERRAIN_SOUTH;
}
export function westTerrainHeight(x:number,z:number){
  if(x>WEST_TERRAIN_START_X)return 0;
  const d=WEST_HIGHWAY_START_X-x,center=westRoadCenter(d),grade=westRoadGrade(d);
  const off=Math.abs(z-center);
  const ridge=ease((off-40)/100);
  const wave=.5+.5*Math.sin(d/540+Math.sin(z*.012)*1.7);
  const rocky=ease((Math.sin(d/440-1)+.30)/1.15);
  const folds=.5+.5*Math.sin(d*.041+z*.059+Math.sin(z*.07)*1.5);
  const peaks=(20+88*rocky)*(.32+.68*wave)*(.7+.3*folds);
  let y=grade+ridge*(peaks+7*Math.sin(z*.054+d*.015));
  const farm=westFarmWeight(d);
  // Prairie basin on both sides of the road, fading to mountains at its edges.
  y=mix(y,grade+1.2*Math.sin(z*.024+d*.009),farm);
  // Grade every drive and future building pad to a common, gently sloped surface.
  const {lake,field}=westLakeField(x,z);
  if(lake&&field<1.32){
    const basin=lake.level-5.2+7.0*ease((field-.56)/.53);
    // Prevent even the blended shore from altering numbered lots or the road.
    const shoreBlend=(1-ease((field-1.03)/.29))*ease((off-54)/22);
    y=mix(y,basin,shoreBlend);
    for(const island of lake.islands){
      const q=Math.hypot((x-island.x)/island.rx,(z-island.z)/island.rz);
      if(q<1.2&&field<.87)y=Math.max(y,lake.level-5.2+(5.2+island.height)*(1-ease((q-.47)/.73)));
    }
  }
  const existing=x>=-6200?mainlandSurfaceHeight(x,z):mainlandSurfaceHeight(-6200,z)*(1-ease((-6200-x)/220));
  const edge=Math.min(z-WEST_TERRAIN_NORTH,WEST_TERRAIN_SOUTH-z);
  const seam=ease((WEST_TERRAIN_START_X-x)/130)*ease(edge/60);
  // Match the old mainland perimeter precisely; beyond it, terrain extends
  // uninterrupted, with the seam fading into low grass along the outer edge.
  let result=mix(existing,y,seam);
  if(off<51)for(const lot of nearbyLots(x)){
    const r=Math.hypot(x-lot.x,z-lot.z);
    if(r<21)result=mix(result,westRoadGrade(lot.d),1-ease((r-12)/9));
  }
  return result;
}
// Same triangle interpolation used by each streamed terrain chunk. All road,
// driveway, tree, ground and flight heights agree with the actual mesh.
const surfaceSamples=new Map<number,number>();
function westGridHeight(i:number,j:number){
  const key=i*128+j;
  const cached=surfaceSamples.get(key);
  if(cached!==undefined)return cached;
  const h=westTerrainHeight(WEST_TERRAIN_START_X-i*WEST_TERRAIN_STEP,WEST_TERRAIN_NORTH+j*WEST_TERRAIN_STEP);
  if(surfaceSamples.size>=24000)surfaceSamples.clear();
  surfaceSamples.set(key,h);
  return h;
}
export function westTerrainSurface(x:number,z:number){
  if(!inWestTerrain(x,z))return 0;
  const i=Math.floor((WEST_TERRAIN_START_X-x)/WEST_TERRAIN_STEP),j=Math.min(73,Math.floor((z-WEST_TERRAIN_NORTH)/WEST_TERRAIN_STEP));
  const x0=WEST_TERRAIN_START_X-i*WEST_TERRAIN_STEP,x1=x0-WEST_TERRAIN_STEP;
  const z0=WEST_TERRAIN_NORTH+j*WEST_TERRAIN_STEP,z1=z0+WEST_TERRAIN_STEP;
  const u=clamp((x0-x)/WEST_TERRAIN_STEP),v=clamp((z-z0)/WEST_TERRAIN_STEP);
  const a=westGridHeight(i,j),b=westGridHeight(i+1,j),c=westGridHeight(i,j+1),e=westGridHeight(i+1,j+1);
  return u+v<=1?a+(b-a)*u+(c-a)*v:e+(c-e)*(1-u)+(b-e)*(1-v);
}
export function westGroundHeight(x:number,z:number){return inWestTerrain(x,z)?westTerrainSurface(x,z):0;}
export function westHighwayTreeClear(x:number,z:number){
  if(westFuelClearTrees(x,z)||westMedicalRefuelTreeClear(x,z))return false;
  const d=WEST_HIGHWAY_START_X-x;
  if(d<0||westFarmWeight(d)>.15)return false;
  if(Math.abs(z-westRoadCenter(d))<9)return false;
  for(const lot of nearbyLots(x)){
    if(Math.hypot(x-lot.x,z-lot.z)<16)return false;
    const p=lotLocal(lot,x,z);if(Math.abs(p.along)<5.5&&p.offset>0&&p.offset<35)return false;
  }
  return !westHighwayWater(x,z);
}
// Scenic wings extend past the old mainland without increasing the old global
// mainland mesh or building a giant terrain grid. They are visual wilderness.
export function westWingHeight(x:number,z:number){
  const edge=z<WEST_TERRAIN_NORTH?WEST_TERRAIN_NORTH:WEST_TERRAIN_SOUTH;
  const d=WEST_HIGHWAY_START_X-x,r=Math.abs(z-edge);
  const near=westTerrainHeight(x,edge);
  if(r<.01)return near;
  const mountains=20+115*(.5+.5*Math.sin(d*.0028+z*.005+Math.sin(d*.0017)))**1.7;
  const hills=mountains*(.65+.35*Math.sin(z*.012-d*.003)**2);
  const newY=mix(near,hills,ease(r/145));
  return mix(mainlandSurfaceHeight(-6200,z),newY,ease((-6200-x)/220));
}
// Geographical weather, not camera-relative storm objects. Each 35 km
// region fades in/out over several km; alternating regions are sunny.
export function westWeather(x:number){
  const d=WEST_HIGHWAY_START_X-x;
  const west=ease((d-180)/800);
  const km=Math.max(0,d/WEST_UNITS_PER_KM);
  const band=Math.floor(km/35),local=km-band*35;
  const envelope=ease(local/5)*(1-ease((local-30)/5));
  const overcast=band%2===1?envelope:band%4===2?.32*envelope:0;
  const rain=band%4===3?ease((local-7)/5)*(1-ease((local-22)/5))*.55:0;
  return {west,overcast:overcast*west,rain:rain*west,storm:rain>0?Math.floor(band/4):-1,stormProgress:clamp((local-7)/20)};
}

// Highway fuel pilot. More stations are activated as their forecourts are
// completed; numbered residential lots and highway width are never moved.
export type WestFuelStation={id:string;name:string;color:string;accent:string;km:number;d:number;x:number;z:number;tx:number;tz:number;nx:number;nz:number;side:number;chunk:number};
export const FUEL_STATION_LAYOUT={pad:[-19,19,7,33] as const,driveways:[[-18,-10,1.45,11],[10,18,1.45,11]] as const,pumps:[-4,4] as const,pumpOffset:16.5,building:[-9,9,25,32] as const,signOffset:-7.8};
// Approved recovery bay, entirely inside each existing forecourt.
export const FUEL_GARAGE_LAYOUT={
 floor:[9.7,18.5,25,32.7] as const,
 walls:[[9.7,10.05,25,32.7],[18.15,18.5,25,32.7],[10.05,18.15,32.35,32.7]] as const,
 equipment:[[10.18,11.12,26.2,28.35],[10.18,11.12,28.7,30.4],[10.18,11.12,30.7,32.1]] as const,
 bayCenter:14.1,spawnDepth:28.55,approachDepth:20.8
};
const fuelGarageSigns:Readonly<Record<string,readonly [string,string]>>={
 "FUEL-01":["SAMMY'S COLLISION & RECOVERY","HIT A DEER? WE'LL SEE YOU HERE!"],
 "FUEL-02":["LINDA'S COLLISION & RECOVERY","WE WASH CARS, NOT YOUR DRIVING RECORD."],
 "FUEL-03":["JOHNNY'S COLLISION & RECOVERY","FAST FUEL. SLOW DOWN FOR THE WILDLIFE."],
 "FUEL-04":["MABEL'S COLLISION & RECOVERY","THE MOOSE HAS RIGHT OF WAY. TRUST US."],
 "FUEL-05":["EDDIE'S COLLISION & RECOVERY","A PIT STOP, NOT A PITFALL. WATCH FOR WILDLIFE!"],
 "FUEL-06":["PURPLE MOOSE COLLISION & RECOVERY","OUR MOOSE IS PURPLE. YOUR BUMPER SHOULDN'T BE."]
};
export const westFuelGarageEnabled=(s:WestFuelStation)=>Object.prototype.hasOwnProperty.call(fuelGarageSigns,s.id);
export function westFuelGarageSign(s:WestFuelStation){return fuelGarageSigns[s.id];}
export function westFuelGaragePose(s:WestFuelStation){
 return {...westFuelPoint(s,FUEL_GARAGE_LAYOUT.bayCenter,FUEL_GARAGE_LAYOUT.spawnDepth),yaw:Math.atan2(s.nx,s.nz)};
}
export function westFuelPoint(s:WestFuelStation,a:number,b:number){return {x:s.x+s.tx*a+s.nx*b,z:s.z+s.tz*a+s.nz*b};}
export function westFuelLocal(s:WestFuelStation,x:number,z:number){const dx=x-s.x,dz=z-s.z;return {a:dx*s.tx+dz*s.tz,b:dx*s.nx+dz*s.nz};}
function arcKmAt(d:number){
 let prior:WestLot|undefined;for(const l of westLots){if(l.d>d)break;prior=l;}const from=prior?.d??0;let arc=(prior?.km??0)*WEST_UNITS_PER_KM;
 for(let v=from;v<d;){const n=Math.min(d,v+4);arc+=Math.hypot(n-v,westRoadCenter(n)-westRoadCenter(v));v=n;}
 return arc/WEST_UNITS_PER_KM;
}
// Surveyed against the actual curved centreline, dry terrain and existing lots.
// All six surveyed sites use the approved Sammy’s template.
const surveyedFuelSites=[
 ["FUEL-01","SAMMY'S GAS & GO","#f0c631","#262c2f",24949.572034651992,-1],
 ["FUEL-02","LINDA'S FUEL & WASH","#176343","#e8eee6",53002.31881928698,-1],
 ["FUEL-03","JOHNNY'S FAST FUEL","#c92c32","#eee2c4",81008.01880533883,-1],
 ["FUEL-04","MABEL'S MOTOR MART","#2268bd","#e5e7e8",109041.36530535384,-1],
 ["FUEL-05","EDDIE'S PIT STOP","#e38a27","#313238",137071.5501874939,-1],
 ["FUEL-06","PURPLE MOOSE FUEL","#812bc3","#e8e3ea",165110.49452209857,-1],
] as const;
export const westPlannedFuelStations:readonly WestFuelStation[]=surveyedFuelSites.map(([id,name,color,accent,d,side])=>{
 const p=westRoadPose(d);
 return {id,name,color,accent,km:arcKmAt(d),d,x:p.x,z:p.z,tx:p.tx*side,tz:p.tz*side,nx:-p.tz*side,nz:p.tx*side,side,chunk:Math.floor((WEST_TERRAIN_START_X-p.x)/WEST_CHUNK_LENGTH)};
});
export const westFuelStations:readonly WestFuelStation[]=westPlannedFuelStations;
export const WEST_FUEL_OPEN_END_KM=arcKmAt(WEST_ROADBLOCK_D);
export const WEST_FUEL_FINAL_END_KM=arcKmAt(WEST_HIGHWAY_LENGTH);
// Recovery follows travelled highway distance, not the straight-line shortcut.
export function westHighwayKilometre(x:number,z:number){
 const d=westRoadHit(x,z)?.d??clamp(WEST_HIGHWAY_START_X-x,0,WEST_ROADBLOCK_D);
 return arcKmAt(d);
}
export function westRecoveryStations(x:number,z:number){
 const km=westHighwayKilometre(x,z);
 return westFuelStations.filter(westFuelGarageEnabled).sort((a,b)=>Math.abs(a.km-km)-Math.abs(b.km-km)||a.km-b.km);
}
export function westFuelStationsInChunk(chunk:number){return westFuelStations.filter(s=>s.chunk===chunk);}
function fuelStationNear(x:number,z:number){return westFuelStations.find(s=>Math.abs(x-s.x)<50&&Math.abs(z-s.z)<50);}
function fuelRect(a:number,b:number,r:readonly [number,number,number,number],pad=0){return a>=r[0]-pad&&a<=r[1]+pad&&b>=r[2]-pad&&b<=r[3]+pad;}
export function westFuelSurface(x:number,z:number,vehicle=false){
 const s=fuelStationNear(x,z);if(!s)return false;const {a,b}=westFuelLocal(s,x,z),pad=vehicle?0:1;
 return fuelRect(a,b,FUEL_STATION_LAYOUT.pad,pad)||FUEL_STATION_LAYOUT.driveways.some(r=>fuelRect(a,b,r,pad));
}
export function westFuelSolid(x:number,z:number,margin=0){
 const s=fuelStationNear(x,z);if(!s)return false;const {a,b}=westFuelLocal(s,x,z);
 return (westFuelGarageEnabled(s)&&[...FUEL_GARAGE_LAYOUT.walls,...FUEL_GARAGE_LAYOUT.equipment].some(r=>fuelRect(a,b,r,margin)))||
 fuelRect(a,b,FUEL_STATION_LAYOUT.building,.3+margin)||
 FUEL_STATION_LAYOUT.pumps.some(p=>Math.abs(a-p)<.52+margin&&Math.abs(b-FUEL_STATION_LAYOUT.pumpOffset)<.44+margin)||
 [-10,10].some(p=>Math.abs(a-p)<.30+margin&&Math.abs(b-FUEL_STATION_LAYOUT.pumpOffset)<.30+margin)||
 Math.abs(a)<.30+margin&&Math.abs(b-FUEL_STATION_LAYOUT.signOffset)<.30+margin;
}
export function westFuelPumpNearby(x:number,z:number){
 const s=fuelStationNear(x,z);if(!s)return undefined;const {a,b}=westFuelLocal(s,x,z);
 return FUEL_STATION_LAYOUT.pumps.some(p=>Math.abs(a-p)<=2.5&&Math.abs(b-FUEL_STATION_LAYOUT.pumpOffset)>=1.3&&Math.abs(b-FUEL_STATION_LAYOUT.pumpOffset)<=3.8)?s:undefined;
}
export function westFuelClearTrees(x:number,z:number){
 const s=fuelStationNear(x,z);if(!s)return false;const {a,b}=westFuelLocal(s,x,z);
 return fuelRect(a,b,[-24,24,-11,38]);
}
export function westFuelSignLines(s:WestFuelStation,headingWest:boolean){
 const ordered=westPlannedFuelStations.filter(q=>headingWest?q.km>s.km:q.km<s.km).sort((a,b)=>headingWest?a.km-b.km:b.km-a.km);
 if(ordered.length){
  const next=ordered[0],open=westFuelStations.some(q=>q.id===next.id);
  return ["CHECK YOUR FUEL",open?"NEXT FUEL STATION":"NEXT STATION (PLANNED)",Math.round(Math.abs(next.km-s.km))+" KM"];
 }
 return headingWest?["CHECK YOUR FUEL","LAST FUEL STATION","TURN BACK WITH RESERVE"]:["CHECK YOUR FUEL","HIGHWAY START / TOWN",Math.round(s.km)+" KM"];
}

// Dedicated medical aviation facility, separate from fuel shops and properties.
// Survey the gaps between permanent lot markers near the midpoint, choosing
// dry, gently sloping terrain without modifying the road or any lot.
export const MEDICAL_REFUEL_APRON=[-11,25,-11,11] as const;
export const MEDICAL_REFUEL_RADIUS=6.5;
function surveyMedicalRefuel(){
 const midpoint=WEST_ROADBLOCK_D/2;
 const gaps=westLots.slice(0,WEST_OPEN_LOTS-1).map((lot,i)=>(lot.d+westLots[i+1].d)/2)
   .sort((a,b)=>Math.abs(a-midpoint)-Math.abs(b-midpoint)).slice(0,12);
 let best:{x:number;z:number;d:number;km:number;tx:number;tz:number;nx:number;nz:number;y:number;baseY:number;yaw:number;rotation:number;chunk:number;score:number}|undefined;
 for(const d of gaps)for(const side of [1,-1]){
  const p=westRoadPose(d),tx=p.tx*side,tz=p.tz*side,nx=-tz,nz=tx;
  const x=p.x+nx*27,z=p.z+nz*27,points:{x:number;z:number}[]=[];
  for(let a=-11;a<=25;a+=3)for(let b=-11;b<=11;b+=2)
   points.push({x:x+tx*a+nx*b,z:z+tz*a+nz*b});
  if(points.some(q=>!inWestTerrain(q.x,q.z)||westHighwayWater(q.x,q.z)||nearWestHighway(q.x,q.z,5)))continue;
  const heights=points.map(q=>westTerrainSurface(q.x,q.z));
  const top=Math.max(...heights),bottom=Math.min(...heights);
  const score=(top-bottom)*1000+Math.abs(d-midpoint)*.05;
  if(!best||score<best.score)best={x,z,d,km:arcKmAt(d),tx,tz,nx,nz,y:top+.16,baseY:bottom-.10,yaw:Math.atan2(tx,tz),rotation:Math.atan2(-tz,tx),chunk:Math.floor((WEST_TERRAIN_START_X-x)/WEST_CHUNK_LENGTH),score};
 }
 if(!best)throw new Error("No dry medical refuel site near the highway midpoint");
 return best;
}
export const westMedicalRefuelSite=surveyMedicalRefuel();
export function westMedicalRefuelLocal(x:number,z:number){
 const s=westMedicalRefuelSite,dx=x-s.x,dz=z-s.z;
 return {a:dx*s.tx+dz*s.tz,b:dx*s.nx+dz*s.nz};
}
export function westMedicalRefuelSurfaceHeight(x:number,z:number){
 const {a,b}=westMedicalRefuelLocal(x,z);
 return fuelRect(a,b,MEDICAL_REFUEL_APRON)?westMedicalRefuelSite.y:null;
}
export function westMedicalRefuelPadAt(x:number,z:number){
 const s=westMedicalRefuelSite;
 return Math.hypot(x-s.x,z-s.z)<=MEDICAL_REFUEL_RADIUS?s:null;
}
export function westMedicalRefuelTreeClear(x:number,z:number){
 const {a,b}=westMedicalRefuelLocal(x,z);
 return fuelRect(a,b,[-24,37,-21,21]);
}
