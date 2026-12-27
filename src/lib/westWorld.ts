import { hospitalJunction } from "./northFacilities";
import { RING_EDGE_X, STREET_WIDTH } from "./streetDimensions";
import { bridgeWalkOffset } from "./bridgeWalkDimensions";
import { CatmullRomCurve3, Vector3 } from "three";
import { OCEAN_NORTH_SHORE } from "./ocean";
import { WEST_HIGHWAY_END_X,WEST_ROADBLOCK_X,nearWestHighway,westRoadHit,westHighwayHeading,westHighwayLaneAssist,westHighwayWalk } from "./westHighway";

export const WEST_GROUND_MIN_X = -260;
export const WEST_GROUND_MAX_X = -198;
export const WEST_AERIAL_MIN_X = -610;
export const EAST_AERIAL_MAX_X = 394;
export const WEST_WALK_MIN_X = WEST_HIGHWAY_END_X;
export const EAST_WALK_MAX_X = 399;
export const NORTH_WALK_MIN_Z = -355;
export const SOUTH_WALK_MAX_Z = 197;

export const WEST_EXIT_Z = -51;
export const WEST_APPROACH_START_X = -RING_EDGE_X;
export const WEST_APPROACH_END_X = -58.5;
export const WEST_APPROACH_WIDTH = STREET_WIDTH;

export const WEST_BRIDGE_EAST_X = WEST_APPROACH_END_X;
export const WEST_BRIDGE_WEST_X = WEST_BRIDGE_EAST_X - 42;
export const WEST_BRIDGE_WIDTH = STREET_WIDTH;
const WEST_BRIDGE_WALK_HALF_WIDTH = WEST_BRIDGE_WIDTH / 2 - 0.55;
const span = WEST_BRIDGE_EAST_X - WEST_BRIDGE_WEST_X;
const rise = 6.5;

// Match the lake crossing's sin² profile, meeting both trails flush with zero slope.
export function westBridgeRise(x: number) {
  if (x <= WEST_BRIDGE_WEST_X || x >= WEST_BRIDGE_EAST_X) return 0;
  return rise * Math.sin(Math.PI * (x - WEST_BRIDGE_WEST_X) / span) ** 2;
}

export function westBridgePitch(x: number, facingX: number) {
  if (x <= WEST_BRIDGE_WEST_X || x >= WEST_BRIDGE_EAST_X) return 0;
  const slope = rise * Math.PI / span * Math.sin(2 * Math.PI * (x - WEST_BRIDGE_WEST_X) / span);
  return 0.65 * Math.atan(slope * facingX);
}

export const WEST_FAR_TRAIL_START_X = WEST_BRIDGE_WEST_X;
export const WEST_FAR_TRAIL_END_X = -116;
export const WEST_FAR_TRAIL_WIDTH = STREET_WIDTH;

export const COUNTRY_WEST_ROAD_POINTS = [
  [-116, -51], [-126, -51], [-138, -46], [-149, -39],
  [-159, -29], [-168, -18], [-179, -2], [-191, 7],
  [-207, 5], [-220, -14], [-230, -43], [-245, -56],
  [-263, -53], [-281, -31], [-287, -1], [-302, 20],
  [-322, 21], [-338, 6], [-348, -24], [-365, -43],
  [-383, -39], [-397, -17], [-401, 10], [-413, 34],
  [-436, 39], [-454, 23], [-465, -9], [-481, -31],
  [-502, -32], [-523, -15], [-540, -15],
] as const;
export const COUNTRY_WEST_ROAD_WIDTH = STREET_WIDTH;
export const COUNTRY_WEST_ROAD_SAMPLE_COUNT = 720;
export const COUNTRY_WEST_CLEARING_CENTER: [number, number] = [-182, 8];
export const COUNTRY_WEST_CLEARING_RADIUS = 11;

export const COUNTRY_WEST_HOUSE_CENTER: [number, number] = [-183, 7];
export const COUNTRY_WEST_HOUSE_SIZE: [number, number] = [7, 5.5];
export const COUNTRY_WEST_DRIVEWAY_START: [number, number] = [-168, -18];
export const COUNTRY_WEST_DRIVEWAY_END: [number, number] = [-181.2, 3.8];
export const COUNTRY_WEST_DRIVEWAY_WIDTH = 1.45;
const COUNTRY_WEST_HOUSE_COLLISION_PADDING = 0.45;

export const COUNTRY_WEST_ROADBLOCK_T = 0.78;
export const COUNTRY_WEST_ROADBLOCK_WIDTH = 5.2;
export const COUNTRY_WEST_ROADBLOCK_DEPTH = 0.7;
const COUNTRY_WEST_ROADBLOCK_COLLISION_PADDING = 0.55;

// The original reach retains its knot spacing and width phase under the bridge.
const northernReach = [
  [-626, -657], [-606, -645], [-583, -625],
  [-555, -605], [-488, -577], [-420, -549], [-352, -521],
  [-284, -493], [-220, -468], [-158, -447], [-108, -421],
  [-82, -386], [-80, -347], [-77, -302], [-85, -258],
] as const;
export const WEST_RIVER_POINTS = [
  ...northernReach,
  [-82, -209],
  [-79, -160],
  [-84, -112],
  [-78, -62],
  [-83, -12],
  [-79, 40],
  [-85, 92],
  [-81, 138],
  [-84, 178],
  [-86, 198.4],
] as const;

export const WEST_RIVER_MIN_WIDTH = 9.5;
export const WEST_RIVER_MAX_WIDTH = 12;
export const WEST_RIVER_BANK_WIDTH = 2.4;
export const WEST_RIVER_SAMPLE_COUNT = (WEST_RIVER_POINTS.length - 1) * 12;

const RIVER_COLLISION_PADDING = 0.7;
const WEST_RURAL_CORRIDOR_PADDING = 0.55;

function distanceToSegment(
  x: number,
  z: number,
  startX: number,
  startZ: number,
  endX: number,
  endZ: number,
) {
  const dx = endX - startX;
  const dz = endZ - startZ;
  const lengthSq = dx * dx + dz * dz;
  if (lengthSq === 0) return Math.hypot(x - startX, z - startZ);

  const t = Math.max(0, Math.min(1, ((x - startX) * dx + (z - startZ) * dz) / lengthSq));
  const closestX = startX + dx * t;
  const closestZ = startZ + dz * t;
  return Math.hypot(x - closestX, z - closestZ);
}

export function getCountryWestRoadCurve() {
  return new CatmullRomCurve3(
    COUNTRY_WEST_ROAD_POINTS.map(([x, z]) => new Vector3(x, 0, z)),
    false,
    "centripetal",
  );
}

export function getCountryWestRoadblockPose() {
  const [startX, startZ] = COUNTRY_WEST_DRIVEWAY_START;
  const [endX, endZ] = COUNTRY_WEST_DRIVEWAY_END;
  const x = startX + (endX - startX) * COUNTRY_WEST_ROADBLOCK_T;
  const z = startZ + (endZ - startZ) * COUNTRY_WEST_ROADBLOCK_T;
  const tangent = new Vector3(endX - startX, 0, endZ - startZ).normalize();
  return {
    x,
    z,
    rotationY: Math.atan2(tangent.x, tangent.z),
  };
}

export function getWestRiverCurve() {
  return new CatmullRomCurve3(
    WEST_RIVER_POINTS.map(([x, z]) => new Vector3(x, 0, z)),
    false,
    "catmullrom",
    0.5,
  );
}

export function getWestRiverWidth(t: number) {
  const originalT = (t * (WEST_RIVER_POINTS.length - 1) - northernReach.length) / 8;
  const wave = 0.5 + 0.5 * Math.sin(originalT * Math.PI * 4.2 + 0.65);
  return WEST_RIVER_MIN_WIDTH + (WEST_RIVER_MAX_WIDTH - WEST_RIVER_MIN_WIDTH) * wave;
}

export function isInCountryWestHouse(x: number, z: number) {
  const [houseX, houseZ] = COUNTRY_WEST_HOUSE_CENTER;
  const [width, depth] = COUNTRY_WEST_HOUSE_SIZE;
  return (
    Math.abs(x - houseX) < width / 2 + COUNTRY_WEST_HOUSE_COLLISION_PADDING &&
    Math.abs(z - houseZ) < depth / 2 + COUNTRY_WEST_HOUSE_COLLISION_PADDING
  );
}

export function isInCountryWestRoadblock(x: number, z: number) {
  const pose = getCountryWestRoadblockPose();
  const dx = x - pose.x;
  const dz = z - pose.z;
  const cos = Math.cos(pose.rotationY);
  const sin = Math.sin(pose.rotationY);
  const localX = dx * cos - dz * sin;
  const localZ = dx * sin + dz * cos;

  return (
    Math.abs(localX) < COUNTRY_WEST_ROADBLOCK_WIDTH / 2 + COUNTRY_WEST_ROADBLOCK_COLLISION_PADDING &&
    Math.abs(localZ) < COUNTRY_WEST_ROADBLOCK_DEPTH / 2 + COUNTRY_WEST_ROADBLOCK_COLLISION_PADDING
  );
}

// Cache a single arc-length survey for geometry, collision and tree clearance.
const countryCurve = getCountryWestRoadCurve();
countryCurve.arcLengthDivisions = 2600;
export const countryWestRoadLength = countryCurve.getLength();
export const countryWestRoadSamples = Array.from({length: COUNTRY_WEST_ROAD_SAMPLE_COUNT+1},
  (_,i)=>countryCurve.getPointAt(i/COUNTRY_WEST_ROAD_SAMPLE_COUNT));
export function countryWestRoadPose(distance:number) {
  const t=Math.max(0,Math.min(1,distance/countryWestRoadLength));
  return {point:countryCurve.getPointAt(t),tangent:countryCurve.getTangentAt(t)};
}
const hospitalJunctionIndex=countryWestRoadSamples.reduce((best,p,i)=>Math.hypot(p.x-hospitalJunction.x,p.z-hospitalJunction.z)<Math.hypot(countryWestRoadSamples[best].x-hospitalJunction.x,countryWestRoadSamples[best].z-hospitalJunction.z)?i:best,0);
const hospitalSignPose=countryWestRoadPose(hospitalJunctionIndex/(countryWestRoadSamples.length-1)*countryWestRoadLength-9);
export const hospitalTurnSign={
  x:hospitalSignPose.point.x-hospitalSignPose.tangent.z*6.3,
  z:hospitalSignPose.point.z+hospitalSignPose.tangent.x*6.3,
  yaw:Math.atan2(-hospitalSignPose.tangent.x,-hospitalSignPose.tangent.z),
};
// Pair of one-sided wildlife landmarks on the airport-bound right shoulder.
 // Match the established 2.5 km airport distance marker to the compressed
 // game road scale. Both remain on the side opposite the pedestrian trail.
const bullZoneStart=hospitalJunctionIndex/(countryWestRoadSamples.length-1)*countryWestRoadLength+24;
const gameUnitsPerKm=(countryWestRoadLength-13.5-77)/2.5;
export const bullZoneEnd=bullZoneStart+gameUnitsPerKm;
export const bullSignWidth=9.6;
function bullLandmark(distance:number,returning:boolean){
  const {point,tangent}=countryWestRoadPose(distance);
  return {
    x:point.x-tangent.z*9,z:point.z+tangent.x*9,
    yaw:Math.atan2(-tangent.x,-tangent.z)+(returning?Math.PI:0),
    distance,
  };
}
export const bullSignPoses=[bullLandmark(bullZoneStart,false),bullLandmark(bullZoneEnd,true)] as const;
// Airport layout is shared by the apron, navigation, collision and future
// rotorcraft boarding. The highway stays intact beyond the T-junction.
// Removable closure on the unfinished stub, beyond the airport turnoff.
export const westHighwayClosurePose=countryWestRoadPose(countryWestRoadLength-1.0);
export function westHighwayEndBlocked(x:number,z:number){
  return x<WEST_ROADBLOCK_X+.6;
}
export const WEST_AIRPORT_JUNCTION_DISTANCE=countryWestRoadLength-13.5;
const airportJunctionPoint=countryWestRoadPose(WEST_AIRPORT_JUNCTION_DISTANCE).point;
// Survey the actual right shoulder ten metres before the airport turn.
// Keep the full sign face outside the road even on the bend.
const airportSignSurvey=countryWestRoadPose(WEST_AIRPORT_JUNCTION_DISTANCE-10);
const airportSignSetback=COUNTRY_WEST_ROAD_WIDTH/2+4.4;
export const airportTurnSign={
  x:airportSignSurvey.point.x-airportSignSurvey.tangent.z*airportSignSetback,
  z:airportSignSurvey.point.z+airportSignSurvey.tangent.x*airportSignSetback,
  yaw:Math.atan2(-airportSignSurvey.tangent.x,-airportSignSurvey.tangent.z),
};
export const westAirport={
  junctionX:airportJunctionPoint.x,junctionZ:airportJunctionPoint.z,
  minX:-607,maxX:-453,minZ:-172,maxZ:-52,
  roadWidth:COUNTRY_WEST_ROAD_WIDTH,
};
type AirportCraft={id:string;x:number;z:number;yaw:number;color:string}&({kind:"gyro"}|{kind:"helicopter"});
export const westAirportAircraft:readonly AirportCraft[]=[
  {id:"GYRO-01",kind:"gyro",x:-582,z:-82,yaw:.12,color:"#e7b337"},
  {id:"GYRO-02",kind:"gyro",x:-530,z:-82,yaw:-.14,color:"#dce0df"},
  {id:"GYRO-03",kind:"gyro",x:-480,z:-82,yaw:.25,color:"#ce513b"},
  {id:"GYRO-04",kind:"gyro",x:-582,z:-139,yaw:-.2,color:"#598d9e"},
  {id:"GYRO-05",kind:"gyro",x:-530,z:-139,yaw:.10,color:"#e1e4de"},
  {id:"GYRO-06",kind:"gyro",x:-480,z:-139,yaw:-.18,color:"#385d78"},
] as const;
type AircraftPose={x:number;z:number;yaw:number};
const parkingOverrides=new Map<string,AircraftPose>();
export function getWestAirportAircraftPose<T extends AirportCraft>(craft:T):Omit<T,"x"|"z"|"yaw">&AircraftPose {
  return {...craft,...(parkingOverrides.get(craft.id)??{x:craft.x,z:craft.z,yaw:craft.yaw})};
}
export function setWestAirportAircraftPose(id:string,x:number,z:number,yaw:number){
  parkingOverrides.set(id,{x,z,yaw});
}
export function overWestAirportApron(x:number,z:number){
  const a=westAirport;
  return x>=a.minX&&x<=a.maxX&&z>=a.minZ&&z<=a.maxZ;
}
export function findGyroLandingSpot(x:number,z:number,id:string){
  if(!overWestAirportApron(x,z))return null;
  const a=westAirport,margin=6;
  const clampX=(v:number)=>Math.max(a.minX+margin,Math.min(a.maxX-margin,v));
  const clampZ=(v:number)=>Math.max(a.minZ+margin,Math.min(a.maxZ-margin,v));
  const others=westAirportAircraft.filter(c=>c.id!==id).map(c=>getWestAirportAircraftPose(c));
  const clear=(px:number,pz:number)=>others.every(c=>Math.hypot(px-c.x,pz-c.z)>=(c.kind==="gyro"?12:16));
  const cx=clampX(x),cz=clampZ(z);
  if(clear(cx,cz))return {x:cx,z:cz};
  for(let radius=3;radius<=60;radius+=3){
    for(let i=0;i<24;i++){
      const angle=i*Math.PI/12,px=clampX(cx+radius*Math.cos(angle)),pz=clampZ(cz+radius*Math.sin(angle));
      if(clear(px,pz))return {x:px,z:pz};
    }
  }
  return null;
}
export function westAirportDistance(x:number,z:number){
  const a=westAirport;
  const apron=Math.hypot(Math.max(a.minX-x,0,x-a.maxX),Math.max(a.minZ-z,0,z-a.maxZ));
  const approach=Math.max(0,distanceToSegment(x,z,a.junctionX,a.junctionZ,a.junctionX,a.maxZ)-a.roadWidth/2);
  return Math.min(apron,approach);
}
export function nearWestAirport(x:number,z:number,padding=0) {
  return westAirportDistance(x,z)<=padding;
}
export function westAirportAircraftBlocked(x:number,z:number) {
  for(const original of westAirportAircraft){
    const a=getWestAirportAircraftPose(original);
    const dx=x-a.x,dz=z-a.z;
    const c=Math.cos(a.yaw),s=Math.sin(a.yaw);
    const localX=c*dx-s*dz,localZ=s*dx+c*dz;
    const halfW=a.kind==="gyro"?1.02:1.34,halfL=a.kind==="gyro"?2.12:3.13;
    if(Math.abs(localX)<halfW+.34&&Math.abs(localZ)<halfL+.34)return true;
    if(a.kind==="helicopter"&&Math.abs(localX)<.55&&localZ>-7.0&&localZ<-3)return true;
    if(a.kind==="gyro"&&Math.abs(localX)<.6&&localZ>-4.0&&localZ<-2.0)return true;
  }
  return false;
}
// The same cached centreline supports collision, mountain clearance and
// gentle right-hand lane guidance. The x-index keeps repeated queries cheap.
const roadBucketSize=16;
const roadBuckets=new Map<number,number[]>();
for(let i=1;i<countryWestRoadSamples.length;i++){
  const a=countryWestRoadSamples[i-1],b=countryWestRoadSamples[i];
  for(let key=Math.floor(Math.min(a.x,b.x)/roadBucketSize);key<=Math.floor(Math.max(a.x,b.x)/roadBucketSize);key++){
    const bucket=roadBuckets.get(key)??[];bucket.push(i);roadBuckets.set(key,bucket);
  }
}
export type CountryRoadHit={distance:number;cross:number;tx:number;tz:number;along:number};
export function nearestCountryWestRoad(x:number,z:number,search=8):CountryRoadHit|null {
  if(x > -116+search || x < -540-search || z < -60-search || z > 45+search) return null;
  let best:CountryRoadHit|null=null,bestSq=search*search;
  for(let key=Math.floor((x-search)/roadBucketSize);key<=Math.floor((x+search)/roadBucketSize);key++){
    for(const i of roadBuckets.get(key)??[]){
      const a=countryWestRoadSamples[i-1],b=countryWestRoadSamples[i];
      if(z<Math.min(a.z,b.z)-search||z>Math.max(a.z,b.z)+search)continue;
      const dx=b.x-a.x,dz=b.z-a.z,lenSq=dx*dx+dz*dz;
      if(lenSq<1e-9)continue;
      const t=Math.max(0,Math.min(1,((x-a.x)*dx+(z-a.z)*dz)/lenSq));
      const ox=x-(a.x+dx*t),oz=z-(a.z+dz*t),sq=ox*ox+oz*oz;
      if(sq>bestSq)continue;
      const len=Math.sqrt(lenSq),tx=dx/len,tz=dz/len;
      bestSq=sq;best={distance:Math.sqrt(sq),cross:-tz*ox+tx*oz,tx,tz,
        along:(i-1+t)*countryWestRoadLength/COUNTRY_WEST_ROAD_SAMPLE_COUNT};
    }
  }
  return best;
}
export function nearCountryWestRoad(x:number,z:number,padding=0) {
  return nearestCountryWestRoad(x,z,COUNTRY_WEST_ROAD_WIDTH/2+padding)!==null||nearWestHighway(x,z,padding);
}
// The terrain uses a six-unit grid. Flatten well beyond both road shoulders
// so none of the surrounding triangles can interpolate above the asphalt.
export function countryWestMountainClearance(x:number,z:number){
  const hit=nearestCountryWestRoad(x,z,44);
  const d=Math.min(hit?.distance??Infinity,westRoadHit(x,z)?.distance??Infinity,westAirportDistance(x,z));
  const t=Math.max(0,Math.min(1,(d-12)/32));
  return t*t*(3-2*t);
}
// Assist only forward/back travel. Sideways walking, stops and U-turns remain
// under player control, and the right lane changes naturally with heading.
export function countryWestLaneAssist(x:number,z:number,dx:number,dz:number,dt:number) {
  if(x<=-540)return westHighwayLaneAssist(x,z,dx,dz,dt);
  const hit=nearestCountryWestRoad(x,z,COUNTRY_WEST_ROAD_WIDTH/2+.55);
  if(Math.hypot(x-hospitalJunction.x,z-hospitalJunction.z)<10||!hit||hit.along<5||hit.along>countryWestRoadLength-8||Math.abs(hit.along-WEST_AIRPORT_JUNCTION_DISTANCE)<8)return null;
  const speed=Math.hypot(dx,dz);
  if(speed<1e-7)return null;
  const heading=(dx*hit.tx+dz*hit.tz)/speed;
  if(Math.abs(heading)<.55)return null;
  const desired=Math.sign(heading)*.97;
  const error=desired-hit.cross;
  if(Math.abs(error)<.12)return null;
  const correction=Math.max(-2.6*dt,Math.min(2.6*dt,error*2.0*dt));
  return {x:-hit.tz*correction,z:hit.tx*correction};
}
export function isOutsideWestRuralTravelCorridor(x: number, z: number) {
  if (x > WEST_BRIDGE_WEST_X - 0.35) return false;
  const onFarTrail =
    x <= WEST_FAR_TRAIL_START_X + WEST_RURAL_CORRIDOR_PADDING &&
    x >= WEST_FAR_TRAIL_END_X - WEST_RURAL_CORRIDOR_PADDING &&
    Math.abs(z - WEST_EXIT_Z) <= WEST_FAR_TRAIL_WIDTH / 2 + WEST_RURAL_CORRIDOR_PADDING;
  return !onFarTrail && !nearCountryWestRoad(x,z,WEST_RURAL_CORRIDOR_PADDING) && !nearWestAirport(x,z,.40)&&!westHighwayWalk(x,z);
}

export function isOnWestBridgeDeck(x: number, z: number) {
  return (
    x <= WEST_BRIDGE_EAST_X + 0.35 &&
    x >= WEST_BRIDGE_WEST_X - 0.35 &&
    (Math.abs(z - WEST_EXIT_Z) <= WEST_BRIDGE_WALK_HALF_WIDTH || bridgeWalkOffset(z-WEST_EXIT_Z))
  );
}

export function isInWestBridgeRailZone(x: number, z: number) {
  if (x > WEST_BRIDGE_EAST_X + 0.35 || x < WEST_BRIDGE_WEST_X - 0.35) return false;
  const side = Math.abs(z - WEST_EXIT_Z);
  // Keep the existing travel boundary away from the crossing. Extending the
  // ramp into town must not create an invisible wall along the entire bank.
  return side > WEST_BRIDGE_WALK_HALF_WIDTH && (side <= WEST_BRIDGE_WIDTH / 2 + 0.7 || x <= -70.5);
}

// Cache the same centreline samples used to draw the river, including its bend.
const channel = getWestRiverCurve();
export const riverSamples = Array.from({ length: WEST_RIVER_SAMPLE_COUNT + 1 }, (_, i) => {
  const t = i / WEST_RIVER_SAMPLE_COUNT;
  const { x, z } = channel.getPoint(t);
  return { x, z, radius: getWestRiverWidth(t) / 2 };
});

export type RiverSurfaceSection={left:Vector3;right:Vector3;westOuter:Vector3;eastOuter:Vector3;distance:number;centerZ:number};

// Shared surveyed water edges. Preserve the original river and trail survey
// north of the estuary; only the last few metres open into the south lake.
const originalSections:RiverSurfaceSection[]=[];
let surveyDistance=0,previousPoint=channel.getPoint(0);
for(let i=0;i<=WEST_RIVER_SAMPLE_COUNT;i++){
  const t=i/WEST_RIVER_SAMPLE_COUNT,point=channel.getPoint(t),tangent=channel.getTangent(t).normalize();
  surveyDistance+=previousPoint.distanceTo(point);previousPoint=point;
  const normal=new Vector3(-tangent.z,0,tangent.x).normalize(),half=getWestRiverWidth(t)/2;
  originalSections.push({
    left:point.clone().addScaledVector(normal,half),right:point.clone().addScaledVector(normal,-half),
    westOuter:point.clone().addScaledVector(normal,half+WEST_RIVER_BANK_WIDTH),eastOuter:point.clone().addScaledVector(normal,-half-WEST_RIVER_BANK_WIDTH),
    centerZ:point.z,distance:surveyDistance,
  });
}
const estuaryStart=originalSections.findIndex(s=>s.centerZ>=175);
const estuaryBase=originalSections[estuaryStart],estuaryPrevious=originalSections[estuaryStart-1];
const shoreZ=OCEAN_NORTH_SHORE;
function roundedMouthEdge(start:Vector3,before:Vector3,side:number){
  const tangent=start.clone().sub(before).normalize();
  const end=new Vector3(side<0?-105:-65,0,shoreZ);
  // The final control point lies along the coast, giving both bank curves
  // an uninterrupted horizontal tangent into the east-west shoreline.
  const c1=start.clone().addScaledVector(tangent,9.0);
  const c2=new Vector3(end.x-side*(side<0?11.6:10.1),0,shoreZ);
  return (t:number)=>{
    const v=1-t;
    const point=start.clone().multiplyScalar(v*v*v).addScaledVector(c1,3*v*v*t).addScaledVector(c2,3*v*t*t).addScaledVector(end,t*t*t);
    const direction=c1.clone().sub(start).multiplyScalar(3*v*v).addScaledVector(c2.clone().sub(c1),6*v*t).addScaledVector(end.clone().sub(c2),3*t*t).normalize();
    const fade=Math.max(0,Math.min(1,(t-.62)/.38));
    const width=WEST_RIVER_BANK_WIDTH*(1-fade*fade*(3-2*fade));
    const outer=point.clone().add(new Vector3(side*direction.z,0,-side*direction.x).multiplyScalar(width));
    return {point,outer};
  };
}
const westMouth=roundedMouthEdge(estuaryBase.left,estuaryPrevious.left,-1);
const eastMouth=roundedMouthEdge(estuaryBase.right,estuaryPrevious.right,1);
const roundedSections:RiverSurfaceSection[]=[estuaryBase];
let mouthDistance=estuaryBase.distance,lastCenter=estuaryBase.left.clone().lerp(estuaryBase.right,.5);
for(let i=1;i<=36;i++){
  const t=i/36,a=westMouth(t),b=eastMouth(t),center=a.point.clone().lerp(b.point,.5);
  mouthDistance+=lastCenter.distanceTo(center);lastCenter=center;
  roundedSections.push({left:a.point,right:b.point,westOuter:a.outer,eastOuter:b.outer,distance:mouthDistance,centerZ:center.z});
}
export const riverSurfaceSections:RiverSurfaceSection[]=[...originalSections.slice(0,estuaryStart),...roundedSections];
// From this section onward the lake mesh is under the fading river shader.
// Both layers use exactly the same surveyed banks, no visible rectangular gap.
export const riverLakeSections=riverSurfaceSections.filter(s=>s.centerZ>=144);
const mouthPolygon=[...roundedSections.map(s=>s.left),...roundedSections.map(s=>s.right).reverse()];
const mouthMinZ=Math.min(...mouthPolygon.map(p=>p.z)),mouthMinX=Math.min(...mouthPolygon.map(p=>p.x)),mouthMaxX=Math.max(...mouthPolygon.map(p=>p.x));
function nearRoundedRiverMouth(x:number,z:number,padding:number){
  const p=Math.max(0,padding);
  if(x<mouthMinX-p||x>mouthMaxX+p||z<mouthMinZ-p||z>shoreZ+p)return false;
  let inside=false,minDistance=Infinity;
  for(let i=0,j=mouthPolygon.length-1;i<mouthPolygon.length;j=i++){
    const a=mouthPolygon[i],b=mouthPolygon[j];
    if((a.z>z)!==(b.z>z)&&x<(b.x-a.x)*(z-a.z)/(b.z-a.z)+a.x)inside=!inside;
    minDistance=Math.min(minDistance,distanceToSegment(x,z,a.x,a.z,b.x,b.z));
  }
  return padding>=0?(inside||minDistance<=padding):(inside&&minDistance>=-padding);
}

export function nearRiver(x: number, z: number, padding: number) {
  if(nearRoundedRiverMouth(x,z,padding))return true;
  for (let i = 1; i < riverSamples.length; i++) {
    const a = riverSamples[i - 1], b = riverSamples[i];
    const max = Math.max(a.radius, b.radius) + padding;
    if (z < a.z - max || z > b.z + max ||
        x < Math.min(a.x,b.x) - max || x > Math.max(a.x,b.x) + max) continue;
    const dx = b.x - a.x, dz = b.z - a.z;
    const t = Math.max(0, Math.min(1, ((x-a.x)*dx + (z-a.z)*dz) / (dx*dx + dz*dz)));
    const radius = a.radius + (b.radius - a.radius) * t + padding;
    if ((x-a.x-dx*t)**2 + (z-a.z-dz*t)**2 <= radius ** 2) return true;
  }
  return false;
}

export function isInWestRiverChannel(x: number, z: number) {
  return !isOnWestBridgeDeck(x, z) && nearRiver(x, z, RIVER_COLLISION_PADDING);
}

/** Gentle heading guidance on the winding road; manual steering overrides it.
 * Stop guiding before the airport turn so the player chooses the T-junction. */
export function rentalHighwayHeading(x:number,z:number,yaw:number,speed:number){
  if(x<=-540)return westHighwayHeading(x,z,yaw,speed);
  const hit=nearestCountryWestRoad(x,z,3.1);
  if(Math.hypot(x-hospitalJunction.x,z-hospitalJunction.z)<14||!hit||hit.along<1||Math.abs(hit.along-WEST_AIRPORT_JUNCTION_DISTANCE)<14||hit.along>countryWestRoadLength-3)return null;
  const dot=-Math.sin(yaw)*hit.tx-Math.cos(yaw)*hit.tz;
  if(Math.abs(dot)<.45)return null;
  const direction=Math.sign(dot);
  const ahead=countryWestRoadPose(hit.along+direction*Math.max(2.5,Math.min(8,speed*.32))).point;
  return Math.atan2(-(ahead.x-x),-(ahead.z-z));
}
