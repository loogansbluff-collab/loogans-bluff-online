// A surveyed, shared navigation graph. No pathfinder runs every frame.
// Ground and edge categories let pedestrians and future wildlife share the
// same topology while choosing different permitted surfaces.
import { crossStreets } from "./streetLayout";
import { serviceAlleys } from "./serviceAlleys";
import { STREET_WIDTH } from "./streetDimensions";
import { WEST_EXIT_Z } from "./westWorld";
import { EAST_BRIDGE_Z } from "./eastLake";
import { PERIMETER_AXIS, PERIMETER_NORTH, PERIMETER_SOUTH } from "./perimeterSidewalks";

export type RouteKind="promenade"|"sidewalk"|"crossing"|"alley"|"road";
export type NavNode={x:number;z:number;y:number;links:number[]};
export type NavEdge={a:number;b:number;kind:RouteKind;length:number};
export const navigationNodes:NavNode[]=[];
export const navigationEdges:NavEdge[]=[];
const byPosition=new Map<string,number>();
const edgesByPair=new Map<string,number>();
const pair=(a:number,b:number)=>a<b?a+":"+b:b+":"+a;
function node(x:number,z:number,y=.11){
  const key=x.toFixed(3)+":"+z.toFixed(3);
  const old=byPosition.get(key);
  if(old!==undefined)return old;
  const id=navigationNodes.length;
  navigationNodes.push({x,z,y,links:[]});byPosition.set(key,id);return id;
}
function link(a:number,b:number,kind:RouteKind){
  if(a===b||edgesByPair.has(pair(a,b)))return;
  const p=navigationNodes[a],q=navigationNodes[b];
  const length=Math.hypot(p.x-q.x,p.z-q.z);
  if(length<.001)return;
  const i=navigationEdges.length;
  navigationEdges.push({a,b,kind,length});edgesByPair.set(pair(a,b),i);
  p.links.push(i);q.links.push(i);
}
export function opposite(edge:number,n:number){
  const e=navigationEdges[edge];return e.a===n?e.b:e.a;
}
const half=STREET_WIDTH/2,offset=half+.72,inner=34-offset,outer=37.02;
const streets=[...crossStreets].sort((a,b)=>a-b);
const north=streets[0],south=streets[streets.length-1];
const walkRows=streets.flatMap(z=>z===south?[z-offset]:[z-offset,z+offset]);
const roadRows=streets.filter(z=>z!==south);
const outerCrossings=[...streets.filter(z=>z!==south).map(z=>z+offset),PERIMETER_NORTH+3.7,PERIMETER_SOUTH-3.7];
const outerAllowed=(side:number,z:number)=>z>=PERIMETER_NORTH+3.6&&z<=PERIMETER_SOUTH-3.6&&Math.abs(z-(side<0?WEST_EXIT_Z:EAST_BRIDGE_Z))>(side<0?4.25:2.3);
const sideHeight=(z:number,side:number)=>{
  if(roadRows.some(v=>Math.abs(v-z)<.001))return .058;
  if(serviceAlleys.some(a=>a.side===side&&Math.abs(a.z-z)<.001))return .04;
  return .11;
};
// Central promenade follows the marked wide zebra crossings, not the vehicle lanes.
const spineRows=[...new Set([...walkRows,...roadRows])].sort((a,b)=>a-b);
for(let i=1;i<spineRows.length;i++){
  const a=spineRows[i-1],b=spineRows[i];
  const cross=roadRows.some(z=>Math.abs(a-z)<.001||Math.abs(b-z)<.001);
  link(node(0,a,roadRows.includes(a) ? .058:.105),node(0,b,roadRows.includes(b) ? .058:.105),cross?"crossing":"promenade");
}
// The horizontal shop-front pavements form cross-town connections.
for(const z of walkRows)for(const side of [-1,1] as const){
  link(node(0,z,.105),node(side*inner,z,.11),"sidewalk");
}
// Inner ring paths continue behind the shops; service lanes are dead-end
// branches off that ring, not undocumented connections into the promenade.
for(const side of [-1,1] as const){
  const alleyRows=serviceAlleys.filter(a=>a.side===side).map(a=>a.z);
  const crossingsOnSide=outerCrossings.filter(z=>outerAllowed(side,z));
  const rows=[...new Set([PERIMETER_NORTH+offset,...walkRows,...roadRows,...alleyRows,...crossingsOnSide])].sort((a,b)=>a-b);
  for(let i=1;i<rows.length;i++){
    const a=rows[i-1],b=rows[i],kind=roadRows.includes(a)||roadRows.includes(b)?"crossing":"sidewalk";
    link(node(side*inner,a,sideHeight(a,side)),node(side*inner,b,sideHeight(b,side)),kind);
  }
  for(const alley of serviceAlleys.filter(a=>a.side===side)){
    const x=side*(alley.inner+.8);
    if(Math.abs(x)>=inner-.3)continue;
    link(node(side*inner,alley.z,.04),node(x,alley.z,.04),"alley");
  }
  // Link the inner ring to the outside only at the surveyed street-end crossings.
  // Gaps at bridge mouths are never crossed by outer-side traffic.
  for(const z of crossingsOnSide){
    const a=node(side*inner,z,.11),b=node(side*34,z,.058),c=node(side*outer,z,.11);
    link(a,b,"crossing");link(b,c,"crossing");
  }
  const exteriorRows=[...crossingsOnSide].sort((a,b)=>a-b);
  const bridge=side<0?WEST_EXIT_Z:EAST_BRIDGE_Z;
  for(let i=1;i<exteriorRows.length;i++){
    const lo=exteriorRows[i-1],hi=exteriorRows[i];
    if(lo<bridge&&hi>bridge)continue;
    link(node(side*outer,lo,.11),node(side*outer,hi,.11),"sidewalk");
  }
}
// The inner north walk joins both sides behind the community centre.
// Leave the road's north/south lanes untouched.
link(node(-inner,PERIMETER_NORTH+offset,.11),node(inner,PERIMETER_NORTH+offset,.11),"sidewalk");

// Separate asphalt-only graph for the cyclist. The perimeter and cross
// streets are actual vehicle roads; no links to the promenade, alleys,
// sidewalks or external bridge/highway approaches. Stay off the curbs
// and slightly inside the road centreline at the perimeter corners.
const bicycleX=PERIMETER_AXIS-.78;
const bicycleRows=[...new Set([
  PERIMETER_NORTH+.78,
  ...streets.filter(z=>z>PERIMETER_NORTH+2&&z<PERIMETER_SOUTH-2).map(z=>z+.72),
  PERIMETER_SOUTH-.78,
])].sort((a,b)=>a-b);
for(const side of [-1,1]){
  for(let i=1;i<bicycleRows.length;i++)
    link(node(side*bicycleX,bicycleRows[i-1],.045),node(side*bicycleX,bicycleRows[i],.045),"road");
}
for(const z of bicycleRows)
  link(node(-bicycleX,z,.045),node(bicycleX,z,.045),"road");

export function routePosition(edge:number,from:number,distance:number){
  const e=navigationEdges[edge],a=navigationNodes[from],b=navigationNodes[opposite(edge,from)];
  const t=Math.max(0,Math.min(1,distance/e.length));
  return {x:a.x+(b.x-a.x)*t,z:a.z+(b.z-a.z)*t,ground:a.y+(b.y-a.y)*t,yaw:Math.atan2(b.x-a.x,b.z-a.z)};
}
