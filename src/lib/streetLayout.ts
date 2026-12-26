import { townData,isVehicleRoad } from "@/data/town";
import { STREET_WIDTH, RING_EDGE_X, EAST_TOWN_WALK_EDGE } from "./streetDimensions";
import { WEST_EXIT_Z } from "./westWorld";
import { bridgeJunction, bridgeWalk } from "./riverTrail";
import { EAST_BRIDGE_Z } from "./eastLake";
import { junctionX } from "./resort";
import { serviceAlleys,serviceAlleySign } from "./serviceAlleys";
import { perimeterSidewalkRuns, PERIMETER_WALK_INNER, PERIMETER_WALK_OUTER, PERIMETER_NORTH, PERIMETER_SOUTH, perimeterLaneDepth, westBenchZ, eastBenchZ, northBenchX } from "./perimeterSidewalks";


export const sidewalkCentre = 0.55;
const sidewalkWidth = 0.84;
export const sidewalkReach = sidewalkCentre + sidewalkWidth / 2;
export const sidewalkHeight = 0.11;
export const curbWidth = 0.13;
const half = STREET_WIDTH / 2;
const outer = RING_EDGE_X - half;
export const crossStreets = townData.roads
  .filter(road => road.id.startsWith("LB-ROAD-EW-"))
  .map(road => road.position[2]);
export const PROMENADE_WIDTH=STREET_WIDTH;
export const crossings: { x: number; z: number; alongX: boolean; stop: number; width?:number }[] = [];
export const stopSigns: { x: number; z: number; yaw: number }[] = [];
export const crossingWidth = 1.04;

// Direction points out from the intersection, toward approaching traffic.
function approach(x: number, z: number, alongX: boolean, direction: number, stop: boolean) {
  const distance = half + 0.72;
  crossings.push({
    x: x + (alongX ? direction * distance : 0),
    z: z + (alongX ? 0 : direction * distance),
    alongX, stop: stop ? direction : 0,
  });
  if (!stop) return;
  const offset = half + 1.82;
  const shoulder = half + 0.24;
  stopSigns.push({
    x: x + direction * (alongX ? offset : shoulder),
    z: z + direction * (alongX ? -shoulder : offset),
    yaw: alongX ? direction * Math.PI / 2 : direction > 0 ? 0 : Math.PI,
  });
}

const south = Math.max(...crossStreets);
for (const z of crossStreets) {
  // One full-width zebra crossing continues the promenade across each
  // uninterrupted east-west vehicle street. No centre-road stop signs.
  crossings.push({x:0,z,alongX:true,stop:0,width:PROMENADE_WIDTH});
  for (const side of [-1, 1]) {
    approach(side * outer, z, true, -side, z !== south);
  }
}
// Leave the existing concrete sidewalk at each crossing as a level transition
// between the stones and the asphalt. The aquatics aisle begins beyond -147.
const promenadeStreets=[...crossStreets].sort((a,b)=>a-b);
export const promenadeSections=promenadeStreets.slice(1).map((z,i)=>({
  from:promenadeStreets[i]+half+sidewalkReach,to:z-half-sidewalkReach,
}));

// Traffic joining the ring road from either bridge yields to the through street.
approach(-outer, WEST_EXIT_Z, true, -1, true);
// Move the original bridge stop post clear of the new south sidewalk.
stopSigns[stopSigns.length-1].z = WEST_EXIT_Z + half + bridgeWalk.reach + .18;
// Cross the west ring street on each side of the T and the approach at the trail junction.
approach(-outer, WEST_EXIT_Z, false, -1, false);
approach(-outer, WEST_EXIT_Z, false, 1, false);
crossings.push({x:bridgeJunction.x,z:WEST_EXIT_Z,alongX:true,stop:0});
approach(outer, EAST_BRIDGE_Z, true, 1, true);

// Street-end crossings tie interior sidewalks to the exterior pedestrian circuit.
function addCrossing(x:number,z:number,alongX:boolean){
  if(!crossings.some(c=>c.alongX===alongX&&Math.abs(c.x-x)<.08&&Math.abs(c.z-z)<.08))
    crossings.push({x,z,alongX,stop:0});
}
for(const z of crossStreets.filter(z=>z!==south)){
  for(const side of [-1,1])addCrossing(side*outer,z+half+.72,false);
}
for(const side of [-1,1]){
  addCrossing(side*outer,PERIMETER_NORTH+3.7,false);
  addCrossing(side*outer,PERIMETER_SOUTH-3.7,false);
}
for(const x of [-18,0,18]){
  addCrossing(x,PERIMETER_NORTH,true);
  addCrossing(x,PERIMETER_SOUTH,true);
}
addCrossing(outer+half+.72,PERIMETER_NORTH,true);
addCrossing(outer+half+.72,PERIMETER_SOUTH,true);
addCrossing(outer,EAST_BRIDGE_Z-3.0,false);
addCrossing(outer,EAST_BRIDGE_Z+3.0,false);

// Same paved road footprints as Roads.tsx and the rental drive surface.
const townPavedLanes=townData.roads.filter(isVehicleRoad).map(r=>{
  const [x,,originalZ]=r.position,[w,,d]=r.size;
  const alongX=w>d,z=r.id==="LB-ROAD-NS-001"?-3.5:originalZ;
  const width=alongX?w:STREET_WIDTH,depth=alongX?STREET_WIDTH:r.id==="LB-ROAD-NS-001"?85:d;
  return {alongX,x,z,minX:r.id==="LB-ROAD-EW-001"?-34:x-width/2,maxX:x+width/2,minZ:z-depth/2,maxZ:z+depth/2};
});
export function townTrafficDepth(x:number,z:number){
  let depth=perimeterLaneDepth(x,z);
  for(const r of townPavedLanes)depth=Math.max(depth,Math.min(x-r.minX,r.maxX-x,z-r.minZ,r.maxZ-z));
  return depth;
}
// Build roadside exits on either side of the same surveyed traffic lane,
// excluding intersections. Drivers can stop anywhere without trapping walkers.
export function townRoadSafeExits(x:number,z:number){
  if(townTrafficDepth(x,z)<=.015)return [];
  const options:{x:number;z:number}[]=[];
  for(const r of townPavedLanes){
    if(x<r.minX-.1||x>r.maxX+.1||z<r.minZ-.1||z>r.maxZ+.1)continue;
    for(const side of [-1,1])for(const shift of [0,.65,-.65,1.3,-1.3,2.7,-2.7,3.4,-3.4]){
      const offset=half+sidewalkCentre;
      const p=r.alongX?{x:x+shift,z:r.z+side*offset}:{x:r.x+side*offset,z:z+shift};
      if(townTrafficDepth(p.x,p.z)<=.015)options.push(p);
    }
  }
  return options.sort((a,b)=>Math.hypot(a.x-x,a.z-z)-Math.hypot(b.x-x,b.z-z));
}
// Retain the original crossing rules beyond the town's street ring.
// Inside the ring, walking players may cross normal traffic lanes freely.
export function townTrafficRestricted(x:number,z:number){
  if(townTrafficDepth(x,z)<=.015)return false;
  if(crossings.some(c=>c.alongX ?
    Math.abs(x-c.x)<=(c.width??crossingWidth)/2+.27&&Math.abs(z-c.z)<=half+.18:
    Math.abs(z-c.z)<=(c.width??crossingWidth)/2+.27&&Math.abs(x-c.x)<=half+.18))return false;
  // Existing bridge and rural-road entrance corridors remain open.
  if((x< -outer+half&&Math.abs(z-WEST_EXIT_Z)<=1.55)||
     (x>outer-half&&Math.abs(z-EAST_BRIDGE_Z)<=1.55))return false;
  return true;
}
export function perimeterTransitionBlocked(x:number,z:number,nx:number,nz:number){
  // Freedom to walk across streets, alleys and ordinary open ground within
  // town. The separate streetCollision checks still protect buildings,
  // vehicles, NPCs, river/bridge rails and the designated routes outside town.
  if(nx>=-RING_EDGE_X-.001 && nx<=EAST_TOWN_WALK_EDGE+.001 &&
    nz>=PERIMETER_NORTH-half-.001 && nz<=PERIMETER_SOUTH+half+.001)return false;
  if(!townTrafficRestricted(nx,nz))return false;
  if(!townTrafficRestricted(x,z))return true;
  // A player already on restricted pavement may retreat. At overlapping
  // lane rectangles the maximum depth has flat stretches: an equal-depth
  // step is needed to slide out of the overlap before the depth decreases.
  // Strict decrease trapped players even when facing a nearby sidewalk.
  // Do not allow a stranded pedestrian to walk deeper into traffic.
  return townTrafficDepth(nx,nz)>townTrafficDepth(x,z)+.000001;
}

// Three-way stop where the east bridge meets the resort highway and golf spur.
// The casino branch is pedestrian-only; its crossing remains unobstructed.
const resortStops=[
  {x:junctionX-4.1,z:EAST_BRIDGE_Z+3.55,yaw:-Math.PI/2, lineX:junctionX-4.1,lineZ:EAST_BRIDGE_Z+1.55,alongX:true},
  {x:junctionX+4.1,z:EAST_BRIDGE_Z-3.55,yaw:Math.PI/2, lineX:junctionX+4.1,lineZ:EAST_BRIDGE_Z-1.55,alongX:true},
  {x:junctionX-3.55,z:EAST_BRIDGE_Z-5.4,yaw:Math.PI, lineX:junctionX-1.55,lineZ:EAST_BRIDGE_Z-5.4,alongX:false},
];
stopSigns.push(...resortStops.map(({x,z,yaw})=>({x,z,yaw})));

export function stopPostBlocked(x: number, z: number, radius: number) {
  for (const sign of stopSigns) {
    if ((x - sign.x) ** 2 + (z - sign.z) ** 2 < (radius + 0.05) ** 2) return true;
  }
  for(const alley of serviceAlleys){const sign=serviceAlleySign(alley);if(Math.hypot(x-sign.x,z-sign.z)<radius+.06)return true;}
  return false;
}

export type Edge = {
  alongX: boolean; start: number; end: number; edge: number; side: number; sidewalk: boolean;
};
type Block = [number, number, number, number, number, number, string, number?];

export function streetBlocks(edges: Edge[]) {
  const blocks: Block[] = [];
  const approachEdges: Edge[] = [-1,1].map(side => ({
    alongX:true, start:bridgeWalk.start+bridgeWalk.apronLength, end:bridgeWalk.end,
    edge:WEST_EXIT_Z+side*half, side, sidewalk:true,
  }));
  for (const e of [...edges,...approachEdges]) {
    const { alongX, edge, side } = e;
    // Leave the corner square to the north-south curb.
    const corner = (x: number) => [outer, -outer].some(axis =>
      Math.abs(Math.abs(axis - x) - half) < 0.001);
    const start = e.start + (alongX && corner(e.start) ? 0.13 : 0);
    const end = e.end - (alongX && corner(e.end) ? 0.13 : 0);
    if (end <= start) continue;
    const road = edge - side * half;
    const cuts = crossings.filter(c => c.alongX === alongX &&
      Math.abs((alongX ? c.z : c.x) - road) < 0.01)
      .map(c => ({at:alongX?c.x:c.z,reach:(c.width??crossingWidth)/2+.10}));
    // Some buildings are flush against the central north-south pavement.
    const gaps: [number, number][] = [];
    // Open the northeast outer curb at the new factory access road.
    if(!alongX && side===1 && Math.abs(road-outer)<.01)gaps.push([-197.1,-192.9],[36.9,41.1]);
    // Open only the inside curb/sidewalk at each service-lane mouth. The
    // perimeter outside sidewalk remains continuous.
    if(!alongX&&Math.abs(Math.abs(road)-outer)<.01&&side===-Math.sign(road)){
      for(const a of serviceAlleys.filter(a=>a.side===Math.sign(road)))gaps.push([a.z-a.width/2,a.z+a.width/2]);
    }
    if (!alongX && Math.abs(road) < 0.01) {
      for (const b of townData.buildings) {
        if (Math.abs(b.position[0] - (edge + side * (e.sidewalk?sidewalkReach/2:.065))) < b.size[0]/2 + (e.sidewalk?sidewalkReach/2:.07))
          gaps.push([b.position[2] - b.size[2]/2 - 0.02, b.position[2] + b.size[2]/2 + 0.02]);
      }
      for (const r of townData.roads) {
        if (r.id.startsWith("LB-ALLEY-"))
          gaps.push([r.position[2] - r.size[2]/2, r.position[2] + r.size[2]/2]);
      }
    }
    const breaks = [start, ...[...gaps.flat(), ...cuts.flatMap(p => [p.at-p.reach,p.at+p.reach])]
      .filter(p => p > start && p < end), end].sort((a,b) => a-b);
    for (let i = 1; i < breaks.length; i++) {
      const lo = breaks[i - 1], hi = breaks[i];
      if (gaps.some(([a,b]) => lo >= a && hi <= b)) continue;
      const lowered = cuts.some(p => Math.abs((lo + hi) / 2 - p.at) < p.reach);
      const count = Math.ceil((hi - lo) / 1.55);
      const length = (hi - lo) / count;
      if (length < 0.03) continue;
      for (let n = 0; n < count; n++) {
        const at = lo + length * (n + 0.5);
        const curb = edge + side * 0.065;
        const h = lowered ? 0.048 : 0.117;
        blocks.push([alongX ? at : curb, h/2, alongX ? curb : at,
          alongX ? length - 0.012 : curbWidth, h, alongX ? curbWidth : length - 0.012, "#d3cfc2"]);
        if (e.sidewalk) {
          // Lower only the kerb side of a ramp. The building edge stays flush.
          const drop = lowered ? sidewalkHeight - h : 0;
          const slabHeight=alongX?sidewalkHeight:sidewalkHeight-drop;
          // The longitudinal sidewalk owns the corner square. Trim only the
          // horizontal concrete slab there so no coplanar faces can flicker.
          const walkLo=Math.max(lo+n*length,alongX&&corner(e.start)?e.start+sidewalkReach:start);
          const walkHi=Math.min(lo+(n+1)*length,alongX&&corner(e.end)?e.end-sidewalkReach:end);
          const walkLength=walkHi-walkLo,walkAt=(walkLo+walkHi)/2;
          if(walkLength>.03)blocks.push([alongX?walkAt:edge+side*sidewalkCentre, (sidewalkHeight-drop)/2, alongX?edge+side*sidewalkCentre:walkAt,
            alongX?walkLength-.018:sidewalkWidth, slabHeight, alongX?sidewalkWidth:walkLength-.018,
            n % 2 ? "#bcbab1" : "#c2bfb5", alongX?side*drop:0]);
        }
      }
    }
  }
  // Concrete slabs along the outer four streets; the existing curb system
  // remains the single source of curb geometry and its crossing ramps.
  for(const r of perimeterSidewalkRuns){
    const road=r.edge-r.side*half;
    const cuts=crossings.filter(c=>c.alongX===r.alongX&&Math.abs((r.alongX?c.z:c.x)-road)<.02)
      .map(c=>({at:r.alongX?c.x:c.z,reach:(c.width??crossingWidth)/2+.10}));
    const split=[r.from,...cuts.flatMap(c=>[c.at-c.reach,c.at+c.reach]).filter(v=>v>r.from&&v<r.to),r.to].sort((a,b)=>a-b);
    const centre=r.edge+r.side*(PERIMETER_WALK_INNER+PERIMETER_WALK_OUTER)/2;
    const width=PERIMETER_WALK_OUTER-PERIMETER_WALK_INNER;
    // The west already has a landscaped gradient; the other three edges get a narrow maintained grass verge.
    if(r.alongX||r.side>0){
      const at=(r.from+r.to)/2,verge=r.edge+r.side*(PERIMETER_WALK_OUTER+.31);
      blocks.push([r.alongX?at:verge,.008,r.alongX?verge:at,r.alongX?r.to-r.from:.62,.016,r.alongX?.62:r.to-r.from,"#465e3c"]);
    }
    for(let k=1;k<split.length;k++){
      const lo=split[k-1],hi=split[k];if(hi-lo<.02)continue;
      const count=Math.ceil((hi-lo)/1.6),length=(hi-lo)/count;
      const raised=!cuts.some(c=>Math.abs((lo+hi)/2-c.at)<c.reach),h=raised?sidewalkHeight:.048;
      for(let i=0;i<count;i++){
        const at=lo+length*(i+.5);
        blocks.push([r.alongX?at:centre,h/2,r.alongX?centre:at,
          r.alongX?length-.012:width,h,r.alongX?width:length-.012,i%2?"#c2bfb5":"#bcbab1"]);
      }
    }
  }
  for(const [side,points] of [[-1,westBenchZ],[1,eastBenchZ]] as const){
    for(const z of points)blocks.push([side*38.3,.05,z,1.5,.10,2.2,"#bcbab1"]);
  }
  for(const x of northBenchX)blocks.push([x,.05,-199.3,2.2,.10,1.5,"#bcbab1"]);
  // Extend both west-side corner pads and provide matching curb landings on
  // the inside of the ring street. The approach slabs already cover the corners
  // up to sidewalkReach, so only extend beyond that edge to avoid stacked faces.
  for (const side of [-1,1]) {
    const padStart=half+bridgeWalk.reach;
    const extension=bridgeWalk.landingReach-padStart;
    blocks.push([bridgeWalk.end-sidewalkCentre, sidewalkHeight/2,
      WEST_EXIT_Z+side*(padStart+extension/2),sidewalkWidth,sidewalkHeight,extension,"#c2bfb5"]);
    const crossingOffset=half+.72;
    blocks.push([-outer+half+sidewalkCentre, .048/2,
      WEST_EXIT_Z+side*crossingOffset,sidewalkWidth,.048,1.24,"#c2bfb5"]);
  }
  for (const { x, z, alongX, stop,width } of crossings) {
    const paintY = x > outer ? 0.075 : 0.058;
    if(width!==undefined&&alongX){
      // Zebra bars aligned with the north-south walking direction.
      const count=Math.floor(width/.43);
      for(let n=0;n<count;n++){
        const shift=(n-(count-1)/2)*.43;
        blocks.push([x+shift,paintY,z,.25,.012,STREET_WIDTH-.14,"#fffdf2"]);
      }
      continue;
    }
    for (let i = -3; i <= 3; i++) {
      const shift = i * 0.53;
      blocks.push([x + (alongX ? 0 : shift), paintY, z + (alongX ? shift : 0),
        alongX ? crossingWidth : 0.29, 0.012, alongX ? 0.29 : crossingWidth, "#fffdf2"]);
    }
    if (stop) {
      blocks.push([x + stop * (alongX ? 0.85 : 0.99), paintY, z + stop * (alongX ? -0.99 : 0.85),
        alongX ? 0.14 : 1.72, 0.012, alongX ? 1.72 : 0.14, "#fffdf2"]);
    }
  }
  for (const {lineX,lineZ,alongX} of resortStops) {
    blocks.push([lineX,.081,lineZ,alongX?.16:2.72,.012,alongX?2.72:.16,"#fffdf2"]);
  }
  for (const {x,z} of stopSigns) {
    blocks.push([x, 1.01, z, 0.07, 2.02, 0.07, "#858e92"]);
  }
  return blocks;
}
