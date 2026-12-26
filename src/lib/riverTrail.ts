import { CatmullRomCurve3, Vector3 } from "three";
import { GORGE_CLIMB,GORGE_RIDGE_POINTS,nearGorgeLookout } from "./northGorge";
import { RING_EDGE_X, STREET_WIDTH } from "./streetDimensions";
import { onPerimeterFootpath } from "./perimeterSidewalks";
import { riverSamples, WEST_EXIT_Z, WEST_APPROACH_END_X, WEST_BRIDGE_WEST_X } from "./westWorld";

export const trailStart = { x: -RING_EDGE_X, z: -193.5 };
export const southStart = { x: -RING_EDGE_X, z: 37.5 };
export const bridgeJunction = { x: -54, z: WEST_EXIT_Z };
export const trailWidth = 2.4;
// Match the town's existing 0.84-wide sidewalk and 0.13 curb.
export const bridgeWalk = { start: bridgeJunction.x + trailWidth / 2, end: -RING_EDGE_X, reach: .97, landingReach: 4.05, apronLength: .95 };
export function onBridgeWalk(x:number,z:number) {
  const side = Math.abs(z-WEST_EXIT_Z);
  // The small overlap at the gravel seam lets the player transfer between surfaces.
  if (x >= bridgeWalk.start-.35 && x <= bridgeWalk.end && side <= STREET_WIDTH/2+bridgeWalk.reach-.12) return true;
  return x >= bridgeWalk.end-bridgeWalk.reach+.12 && x <= bridgeWalk.end && side <= bridgeWalk.landingReach-.12;
}
type Point = { x: number; z: number };
type Fixture = Point & { yaw: number };

function smooth(points: Point[]) {
  const curve = new CatmullRomCurve3(points.map(p => new Vector3(p.x,0,p.z)), false, "catmullrom", 0.5);
  const count = Math.max(2, (points.length-1)*16);
  return Array.from({length: count+1}, (_, i) => curve.getPoint(i/count));
}
const knots = [
  trailStart, {x:-40,z:-193.5}, {x:-46,z:-197}, {x:-49,z:-204},
  {x:-59,z:-209}, {x:-62,z:-219}, {x:-68,z:-224},
];
// Follow the east bank, turning northwest with the existing river.
const bank = riverSamples.filter(p => p.z <= -233 && p.z >= -642).reverse();
const originalBankCount = bank.filter(p=>p.z>=-432).length;
let originalEndZ = -432;
// Same survey and gravel profile continue past the old trail head.
for (let i = 0; i < bank.length; i += 3) {
  const p = bank[i], a = bank[Math.max(0,i-1)], b = bank[Math.min(bank.length-1,i+1)];
  const dx = b.x-a.x, dz = b.z-a.z;
  const offset = (p.radius + 6.6 + Math.sin(i * 0.56) * 1.35) / Math.hypot(dx,dz);
  const knot={x:p.x-dz*offset,z:p.z+dx*offset};
  knots.push(knot);
  if(i<originalBankCount) originalEndZ=knot.z;
}
const stageOneEndZ=knots[knots.length-1].z;
// Same smooth survey continues up the right-hand gorge ridge.
knots.push(...GORGE_CLIMB.map(({x,z})=>({x,z})));
export const trail = smooth(knots);
// The fork starts on an exact existing lookout approach knot. Reuse the
// same surveyed crest points for walking collision, terrain and gravel.
export const ridgeTrail=GORGE_RIDGE_POINTS.map(p=>new Vector3(p.x,0,p.z));
export const trailLimit = Math.min(...trail.map(p=>p.z),...ridgeTrail.map(p=>p.z)) - 4;
// Temporary end-of-trail barrier, set across the final approach rather than
// beyond the walkable edge. Face the incoming walker and keep the extension
// survey intact for the next development stage.
export const ridgeEndBarrier=(()=>{
  const end=ridgeTrail[ridgeTrail.length-1];
  let i=ridgeTrail.length-2;
  while(i>1&&Math.hypot(end.x-ridgeTrail[i].x,end.z-ridgeTrail[i].z)<1.7)i--;
  const p=ridgeTrail[i],a=ridgeTrail[i-1],b=ridgeTrail[i+1];
  return {x:p.x,z:p.z,yaw:Math.atan2(a.x-b.x,a.z-b.z)};
})();

function bankPoint(z: number): Point {
  let p = riverSamples[0];
  for (const candidate of riverSamples) if (Math.abs(candidate.z-z)<Math.abs(p.z-z)) p=candidate;
  return { x:p.x+p.radius+7.2+Math.sin(z*.13)*1.45, z };
}
const northJoin = trail.reduce((a,b)=>Math.abs(b.z+219)<Math.abs(a.z+219)?b:a);
const northernLink = smooth([
  bridgeJunction, {x:-54,z:-54}, {x:-54,z:-56}, {x:-57,z:-62},
  ...Array.from({length:15},(_,i)=>bankPoint(-70-i*10)),
  {x:northJoin.x,z:northJoin.z},
]);
const southernLink = smooth([
  bridgeJunction, {x:-54,z:-48}, {x:-54,z:-46}, {x:-57,z:-40},
  ...Array.from({length:20},(_,i)=>bankPoint(-32+i*10)),
  bankPoint(166),
]);
const southJoin = southernLink.reduce((a,b)=>Math.abs(b.z-38)<Math.abs(a.z-38)?b:a);
const southwestLink = smooth([
  southStart,{x:-40,z:37.5},{x:-45,z:40.2},{x:-51,z:37.1},
  {x:southJoin.x+5,z:southJoin.z+1.4},{x:southJoin.x,z:southJoin.z},
]);
export const trailPaths = [trail,northernLink,southernLink,southwestLink,ridgeTrail];

// Index surveyed segments once; the longer river walk must not add a full
// path scan to every walking collision and forest clearance check.
const trailCell=16;
const trailSegments=new Map<string,Array<[Point,Point]>>();
const trailKey=(x:number,z:number)=>x+","+z;
for(const path of trailPaths)for(let i=1;i<path.length;i++){
  const a=path[i-1],b=path[i];
  for(let ix=Math.floor(Math.min(a.x,b.x)/trailCell);ix<=Math.floor(Math.max(a.x,b.x)/trailCell);ix++){
    for(let iz=Math.floor(Math.min(a.z,b.z)/trailCell);iz<=Math.floor(Math.max(a.z,b.z)/trailCell);iz++){
      const key=trailKey(ix,iz),bucket=trailSegments.get(key)??[];
      bucket.push([a,b]);trailSegments.set(key,bucket);
    }
  }
}
export function nearTrail(x: number,z: number,radius: number) {
  for(let ix=Math.floor((x-radius)/trailCell);ix<=Math.floor((x+radius)/trailCell);ix++){
    for(let iz=Math.floor((z-radius)/trailCell);iz<=Math.floor((z+radius)/trailCell);iz++){
      for(const [a,b] of trailSegments.get(trailKey(ix,iz))??[]){
        if(z<Math.min(a.z,b.z)-radius||z>Math.max(a.z,b.z)+radius||
           x<Math.min(a.x,b.x)-radius||x>Math.max(a.x,b.x)+radius)continue;
        const dx=b.x-a.x,dz=b.z-a.z,len=dx*dx+dz*dz;
        if(!len)continue;
        const t=Math.max(0,Math.min(1,((x-a.x)*dx+(z-a.z)*dz)/len));
        if((x-a.x-t*dx)**2+(z-a.z-t*dz)**2<=radius*radius)return true;
      }
    }
  }
  return false;
}
function beside(path: Point[],z: number,distance: number): Fixture {
  let i=1;
  for(let j=2;j<path.length-1;j++) if(Math.abs(path[j].z-z)<Math.abs(path[i].z-z)) i=j;
  const a=path[i-1], b=path[i+1], p=path[i];
  const dx=b.x-a.x,dz=b.z-a.z;
  const yaw=Math.atan2(dz,-dx);
  return { x:p.x-Math.sin(yaw)*distance,z:p.z-Math.cos(yaw)*distance,yaw };
}
export const benches = [
  ...[-216,-249,-295,-337,-384,originalEndZ+4,-500,-565,stageOneEndZ+4].map(z=>beside(trail,z,2.12)),
  ...[-79,-111,-143,-177,-202].map(z=>beside(northernLink,z,2.12)),
  ...[-21,5,26,60,90,120,151].map(z=>beside(southernLink,z,2.12)),
];
const board=beside(trail,-354,3.25);
export const warning={...board,yaw:board.yaw+Math.PI/2-.36};
// Face approaching walkers; keep the signposts clear of the full gravel width.
export const entranceSigns: Fixture[] = [
  {x:-40.2,z:-190.6,yaw:Math.PI/2},
  {x:-40.2,z:34.7,yaw:Math.PI/2},
  {x:-49.8,z:-57.0,yaw:0},
  {x:-49.8,z:-45.0,yaw:Math.PI},
];

export function onRiverTrail(x:number,z:number) {
  return nearTrail(x,z,trailWidth/2-.27)||nearGorgeLookout(x,z,-.35);
}

// Town is unchanged inside its streets. Outside its western edge, or beyond
// the north/south town boundary, travel is allowed only on the rendered
// paths or bridge/highway. The yellow-pole forecourt (z=46) remains accessible.
export function outsidePermittedTrail(x:number,z:number) {
  if (onPerimeterFootpath(x,z)) return false;
  if (x < -RING_EDGE_X) {
    if (onRiverTrail(x,z) || onBridgeWalk(x,z)) return false;
    if (x >= WEST_BRIDGE_WEST_X-.35 && x <= -RING_EDGE_X &&
        Math.abs(z-WEST_EXIT_Z)<= (x<=WEST_APPROACH_END_X+.35?1.55:STREET_WIDTH/2-.27)) return false;
    // Preserve the established rural highway restrictions handled separately.
    if (x < WEST_BRIDGE_WEST_X-.35) return false;
    return true;
  }
  // Keep east-side resort and golf access exactly as before.
  if (x < 147.9 && (z < -197.1 || z > 48.5)) return true;
  return false;
}


// Landmark immediately AFTER the north trail junction (where the town's
// northwest trail and west-bridge connector meet), not near the bridge.
export const goldRushSign: Fixture = (()=>{
  let i=trail.indexOf(northJoin);
  let distance=0;
  while(i<trail.length-2&&distance<5.8){
    distance+=Math.hypot(trail[i+1].x-trail[i].x,trail[i+1].z-trail[i].z);
    i++;
  }
  const p=trail[i],a=trail[i-1],b=trail[i+1];
  const dx=b.x-a.x,dz=b.z-a.z,len=Math.hypot(dx,dz);
  const x=p.x-dz/len*3.85,z=p.z+dx/len*3.85;
  // Face the fork so players from either approach see the front.
  return {x,z,yaw:Math.atan2(northJoin.x-x,northJoin.z-z)};
})();

// Rendered artwork height and conservative visible half-width, shared by
// the scenery clearance and the pedestrian fixture.
export const goldRushSignHeight=5.0;
export const goldRushSignHalfWidth=2.50;
const fixtures=[...benches,warning,...entranceSigns,goldRushSign];
export function trailBlocked(x:number,z:number) {
  if(outsidePermittedTrail(x,z)) return true;
  const dxEnd=x-ridgeEndBarrier.x,dzEnd=z-ridgeEndBarrier.z;
  const cEnd=Math.cos(ridgeEndBarrier.yaw),sEnd=Math.sin(ridgeEndBarrier.yaw);
  if(Math.abs(cEnd*dxEnd-sEnd*dzEnd)<2.18&&Math.abs(sEnd*dxEnd+cEnd*dzEnd)<.56)return true;
  for (const item of fixtures) {
    const dx=x-item.x,dz=z-item.z;
    if(Math.abs(dx)>3.0||Math.abs(dz)>3.0) continue;
    const c=Math.cos(item.yaw),s=Math.sin(item.yaw);
    const sign=item===warning||entranceSigns.includes(item)||item===goldRushSign;
    if(Math.abs(c*dx-s*dz)<(item===goldRushSign?goldRushSignHalfWidth+.22:sign?1.86:1.36)&&Math.abs(s*dx+c*dz)<(sign ? .48 : .72)) return true;
  }
  return false;
}
