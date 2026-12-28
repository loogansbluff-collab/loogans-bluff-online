import { EAST_COAST_HEAD_Z,EAST_COAST_X,OCEAN_NORTH_SHORE,WORLD_SCENERY_EDGE,westInletCoastX,westInletShore } from "./ocean";

import { GOLD_START_X,GOLD_NORTH,GOLD_SOUTH } from "./goldTrailBounds";
const edge=WORLD_SCENERY_EDGE;
const clamp=(v:number)=>Math.max(0,Math.min(1,v));
const smooth=(v:number)=>{const t=clamp(v);return t*t*(3-2*t);};
const rectDistance=(x:number,z:number,x0:number,x1:number,z0:number,z1:number)=>
  Math.hypot(Math.max(x0-x,0,x-x1),Math.max(z0-z,0,z-z1));

// New land exactly fills the former distant ocean rectangles. Adjacent
// existing flat terrain, the eastern bay and the southern sea are not moved.
export function isMainlandExtension(x:number,z:number){
  if(z>OCEAN_NORTH_SHORE)return z<3700&&x>=-edge&&x<=westInletCoastX(z);
  return Math.abs(x)<=edge&&z>=-edge&&z<=OCEAN_NORTH_SHORE&&
    (x<=-648 || (x<=198&&z<=-680) || (x>=198&&z<=EAST_COAST_HEAD_Z));
}
export function mainlandBlend(x:number,z:number){
  const builtLand=Math.min(rectDistance(x,z,-648,198,-680,198),
    rectDistance(x,z,198,EAST_COAST_X,EAST_COAST_HEAD_Z,198));
  return smooth(builtLand/145);
}
// An open, shallow valley runs west from the existing highway. It is only
// natural terrain today, with room for future houses and a regional highway.
export function mainlandValley(x:number,z:number){
  const center=-25-0.15*Math.max(0,-648-x)+65*Math.sin(Math.max(0,-648-x)/420);
  return smooth((Math.abs(z-center)-85)/185);
}
export function mainlandWoodland(x:number,z:number){
  const a=Math.sin(x*.012+Math.sin(z*.008)*1.9);
  const b=Math.cos(z*.0105+Math.sin(x*.005)*2.1);
  const c=Math.sin((x+z)*.021);
  return smooth((.47+a*.24+b*.22+c*.10-.18)/.59)*(.20+.80*mainlandValley(x,z));
}
export function mainlandHeight(x:number,z:number){
  if(!isMainlandExtension(x,z))return 0;
  const blend=mainlandBlend(x,z);
  const coast=z>OCEAN_NORTH_SHORE?Math.min(westInletCoastX(z)-x,z-OCEAN_NORTH_SHORE):Math.min(OCEAN_NORTH_SHORE-z,rectDistance(x,z,EAST_COAST_X,edge,EAST_COAST_HEAD_Z,198));
  const rise=smooth(coast/105);
  // Overlapping long, rounded ridges. No tall new mountains to obscure the
  // existing low sun; flatter pasture in the future development corridor.
  const ridge=.5+.5*Math.sin(x*.0042+1.3*Math.sin(z*.0033));
  const swell=.5+.5*Math.cos(z*.0054-x*.0029+.8*Math.sin(x*.007));
  const folds=.5+.5*Math.sin((x+z)*.0104+Math.cos(z*.014));
  const hills=7+43*ridge**1.65+25*swell**2+9*folds;
  return blend*(.035+rise*hills*(.30+.70*mainlandValley(x,z)));
}
function gridAxis(cuts:number[]){
  const result:number[]=[cuts[0]];
  for(let i=1;i<cuts.length;i++){
    const a=cuts[i-1],b=cuts[i],step=Math.max(Math.abs(a),Math.abs(b))>1800?75:18;
    const n=Math.ceil((b-a)/step);
    for(let j=1;j<=n;j++)result.push(a+(b-a)*j/n);
  }
  return result;
}
// All partitions share exact grid vertices, with finer sampling near town.
// Exact borders of the detailed north valley insert (no overlapping land).
export const GORGE_BOUNDS={minX:-1120,maxX:-548,minZ:-1000,maxZ:-608};
function insertCuts(axis:number[],cuts:number[]){return [...new Set([...axis,...cuts])].sort((a,b)=>a-b);}
export const mainlandX=insertCuts(gridAxis([-edge,-1800,-648,198,EAST_COAST_X,1800,edge]),[GORGE_BOUNDS.minX,GORGE_BOUNDS.maxX,GOLD_START_X]);
export const mainlandZ=insertCuts(gridAxis([-edge,-1800,-680,EAST_COAST_HEAD_Z,OCEAN_NORTH_SHORE]),[GORGE_BOUNDS.minZ,GORGE_BOUNDS.maxZ,GOLD_NORTH,GOLD_SOUTH]);
// The rendered headland and its vegetation share this warped coastal grid.
export const inletTerrainColumns=mainlandX.filter(x=>x<=-648);
export const inletTerrainRows:number[][]=[];
for(let k=1;k<westInletShore.length-1;k++){
  const [z0,x0]=westInletShore[k-1],[z1,x1]=westInletShore[k];
  const n=Math.ceil((z1-z0)/22);
  for(let j=0;j<n;j++)inletTerrainRows.push([z0+(z1-z0)*j/n,x0+(x1-x0)*j/n]);
}
inletTerrainRows.push([3700,-edge]);
export const inletTerrainZ=inletTerrainRows.map(r=>r[0]);
export function inletGridX(col:number,shoreX:number){
  return -edge+(col+edge)*(shoreX+edge)/(edge-648);
}
function interval(axis:number[],v:number){
  let lo=0,hi=axis.length-1;
  while(hi-lo>1){const mid=(hi+lo)>>1;if(axis[mid]<=v)lo=mid;else hi=mid;}
  return lo;
}
// Use the same triangle interpolation as the rendered mesh for tree roots
// and gyro clearance, including the join to the original flat terrain.
export function mainlandSurfaceHeight(x:number,z:number){
  if(!isMainlandExtension(x,z))return 0;
  if(z>OCEAN_NORTH_SHORE){
    const j=interval(inletTerrainZ,z),[z0,shore0]=inletTerrainRows[j],[z1,shore1]=inletTerrainRows[j+1];
    const v=clamp((z-z0)/(z1-z0)),shore=shore0+(shore1-shore0)*v;
    const col=-edge+(x+edge)*(edge-648)/(shore+edge);
    const i=interval(inletTerrainColumns,col),a=inletTerrainColumns[i],b=inletTerrainColumns[i+1];
    const ax=inletGridX(a,shore0),bx=inletGridX(b,shore0),cx=inletGridX(a,shore1),dx=inletGridX(b,shore1);
    const ay=mainlandHeight(ax,z0),by=mainlandHeight(bx,z0),cy=mainlandHeight(cx,z1),dy=mainlandHeight(dx,z1);
    const diagonal=bx*(1-v)+cx*v;
    if(x<=diagonal){
      const w=clamp((x-(ax*(1-v)+cx*v))/(bx-ax));
      return ay*(1-v-w)+by*w+cy*v;
    }
    const w=clamp(((bx*(1-v)+dx*v)-x)/(dx-cx));
    return by*(1-v)+cy*w+dy*(v-w);
  }
  const i=interval(mainlandX,x),j=interval(mainlandZ,z);
  const x0=mainlandX[i],x1=mainlandX[i+1],z0=mainlandZ[j],z1=mainlandZ[j+1];
  const u=clamp((x-x0)/(x1-x0)),v=clamp((z-z0)/(z1-z0));
  const a=mainlandHeight(x0,z0),b=mainlandHeight(x1,z0),c=mainlandHeight(x0,z1),d=mainlandHeight(x1,z1);
  return u+v<=1?a+(b-a)*u+(c-a)*v:d+(c-d)*(1-u)+(b-d)*(1-v);
}
