import { RING_EDGE_X, STREET_WIDTH } from "./streetDimensions";
import { WEST_EXIT_Z } from "./westWorld";
import { EAST_BRIDGE_Z } from "./eastLake";

export const PERIMETER_NORTH = -195;
export const PERIMETER_SOUTH = 39;
export const PERIMETER_AXIS = RING_EDGE_X - STREET_WIDTH / 2;
export const PERIMETER_WALK_INNER = .13;
export const PERIMETER_WALK_OUTER = 1.45;
export const PERIMETER_BENCH_X = 38.35;
export const westBenchZ = [30,-14,-80,-124,-168];
export const eastBenchZ = [30,-14,-58,-102,-146];
export const northBenchX = [-18,18];

type Run = {alongX:boolean; edge:number; side:number; from:number; to:number};
const westGaps = [[-194.7,-192.3],[WEST_EXIT_Z-4.05,WEST_EXIT_Z+4.05],[36.3,38.7]];
const eastGaps = [[-197.1,-192.9],[EAST_BRIDGE_Z-2.1,EAST_BRIDGE_Z+2.1],[36.9,41.1]];
function runs(alongX:boolean,edge:number,side:number,start:number,end:number,gaps:number[][]=[]):Run[]{
  let at=start;const result:Run[]=[];
  for(const [a,b] of gaps){
    if(b<=at||a>=end)continue;
    if(a>at)result.push({alongX,edge,side,from:at,to:Math.min(a,end)});
    at=Math.max(at,b);
  }
  if(at<end)result.push({alongX,edge,side,from:at,to:end});
  return result;
}
export const perimeterSidewalkRuns = [
  ...runs(false,-RING_EDGE_X,-1,PERIMETER_NORTH,PERIMETER_SOUTH,westGaps),
  ...runs(false,RING_EDGE_X,1,PERIMETER_NORTH,PERIMETER_SOUTH,eastGaps),
  ...runs(true,PERIMETER_NORTH-STREET_WIDTH/2,-1,-PERIMETER_AXIS,RING_EDGE_X+PERIMETER_WALK_OUTER),
  ...runs(true,PERIMETER_SOUTH+STREET_WIDTH/2,1,-PERIMETER_AXIS,RING_EDGE_X+PERIMETER_WALK_OUTER),
];
export function onPerimeterBenchBay(x:number,z:number,padding=0){
  return (x<-RING_EDGE_X-1.15 && x>=-39.05-padding && westBenchZ.some(v=>Math.abs(z-v)<=1.1+padding)) ||
    (x>RING_EDGE_X+1.15 && x<=39.05+padding && eastBenchZ.some(v=>Math.abs(z-v)<=1.1+padding)) ||
    (z<=-198.2 && z>=-200.1-padding && northBenchX.some(v=>Math.abs(x-v)<=1.1+padding));
}
// Include the existing trail and bridge seam in the walking envelope, not the forest.
export function onPerimeterFootpath(x:number,z:number,padding=.08){
  const side=Math.abs(x);
  const sideBand=side>=RING_EDGE_X-padding && side<=RING_EDGE_X+PERIMETER_WALK_OUTER+padding;
  if(sideBand && z>=PERIMETER_NORTH-padding && z<=PERIMETER_SOUTH+padding)return true;
  if(x>=-PERIMETER_AXIS-padding&&x<=RING_EDGE_X+PERIMETER_WALK_OUTER+padding&&
    ((z<=PERIMETER_NORTH-STREET_WIDTH/2+padding&&z>=PERIMETER_NORTH-STREET_WIDTH/2-PERIMETER_WALK_OUTER-padding)||
     (z>=PERIMETER_SOUTH+STREET_WIDTH/2-padding&&z<=PERIMETER_SOUTH+STREET_WIDTH/2+PERIMETER_WALK_OUTER+padding))) return true;
  if(x<-PERIMETER_AXIS){
    for(const [cz,sign] of [[PERIMETER_NORTH,-1],[PERIMETER_SOUTH,1]]){
      if((z-cz)*sign<0)continue;
      const r=Math.hypot(x+PERIMETER_AXIS,z-cz);
      if(r>=STREET_WIDTH/2-padding&&r<=STREET_WIDTH/2+PERIMETER_WALK_OUTER+padding)return true;
    }
  }
  // East-side crosswalks go across the factory road and rental approach.
  if(x>=RING_EDGE_X-padding&&x<=RING_EDGE_X+PERIMETER_WALK_OUTER+padding&&
    (Math.abs(z-PERIMETER_NORTH)<=STREET_WIDTH/2+padding||Math.abs(z-PERIMETER_SOUTH)<=STREET_WIDTH/2+padding))return true;
  return onPerimeterBenchBay(x,z,padding);
}
export function perimeterLaneDepth(x:number,z:number){
  const h=STREET_WIDTH/2;
  const rect=(a:number,b:number,c:number,d:number)=>Math.max(0,Math.min(x-a,b-x,z-c,d-z));
  let depth=Math.max(
    rect(-RING_EDGE_X,-PERIMETER_AXIS+h,PERIMETER_NORTH,PERIMETER_SOUTH),
    rect(PERIMETER_AXIS-h,RING_EDGE_X,PERIMETER_NORTH,PERIMETER_SOUTH),
    rect(-PERIMETER_AXIS,PERIMETER_AXIS,PERIMETER_NORTH-h,PERIMETER_NORTH+h),
    rect(-PERIMETER_AXIS,PERIMETER_AXIS,PERIMETER_SOUTH-h,PERIMETER_SOUTH+h));
  if(x<-PERIMETER_AXIS){
    if(z<PERIMETER_NORTH)depth=Math.max(depth,h-Math.hypot(x+PERIMETER_AXIS,z-PERIMETER_NORTH));
    if(z>PERIMETER_SOUTH)depth=Math.max(depth,h-Math.hypot(x+PERIMETER_AXIS,z-PERIMETER_SOUTH));
  }
  return depth;
}
