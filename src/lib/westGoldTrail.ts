import { GOLD_START_X,GOLD_NORTH,GOLD_SOUTH } from "./goldTrailBounds";
import { WEST_HIGHWAY_END_X,WEST_UNITS_PER_KM,westTerrainSurface,westWingHeight } from "./westHighway";
import { GORGE_BOUNDS,GORGE_MOUTH_Z,GORGE_MOUTH_WIDTH,GORGE_RIVER_END,gorgeHeight,gorgeWaterHeight } from "./northGorge";
import { mainlandSurfaceHeight } from "./mainlandTerrain";
export { GOLD_START_X,GOLD_NORTH,GOLD_SOUTH };
export const GOLD_END_X=WEST_HIGHWAY_END_X;
export const GOLD_CHUNK=480;
export const GOLD_STEP=4;
export const GOLD_BRIDGE_HALF=16;
export const GOLD_COUNT=Math.ceil((GOLD_START_X-GOLD_END_X)/GOLD_CHUNK);
const clamp=(v:number)=>Math.max(0,Math.min(1,v));
const ease=(v:number)=>{const t=clamp(v);return t*t*(3-2*t);};
const mix=(a:number,b:number,t:number)=>a+(b-a)*t;
export function goldRandom(n:number){const v=Math.sin(n*127.1+311.7)*43758.5453;return v-Math.floor(v);}
export function goldSpan(i:number){return {east:GOLD_START_X-i*GOLD_CHUNK,west:Math.max(GOLD_END_X,GOLD_START_X-(i+1)*GOLD_CHUNK)};}
export function goldSection(x:number){return Math.max(0,Math.min(GOLD_COUNT-1,Math.floor((GOLD_START_X-x)/GOLD_CHUNK)));}
export function goldFeature(i:number){
  const x=GOLD_START_X-i*GOLD_CHUNK-160-goldRandom(i+13)*140;
  return {x,bridge:i%4===1||i%11===7,lookout:i%3===0||i%7===4,falls:i%5===2||i%13===8,rapids:i%3!==1,variant:i%6};
}
export function goldRiver(x:number){
  const d=GOLD_START_X-x,fade=ease(d/135);
  const z=GORGE_MOUTH_Z+fade*(-102+72*Math.sin(d/260)+54*Math.sin(d/850)+27*Math.sin(d/103));
  const width=mix(GORGE_MOUTH_WIDTH,13+6*(.5+.5*Math.sin(d/191))+6*(.5+.5*Math.sin(d/57)),fade);
  // One uninterrupted, gently descending watercourse (west is downstream).
  const y=gorgeWaterHeight(GORGE_RIVER_END)-14*(1-Math.exp(-d/1800))-22*clamp(d/(GOLD_START_X-GOLD_END_X));
  return {z,width,y};
}
export function goldPath(x:number){
  const d=GOLD_START_X-x,r=goldRiver(x),f=goldFeature(goldSection(x)),w=ease(1-Math.abs(x-f.x)/46);
  // Alternate close riverside gravel and higher, wider forested terraces.
  const setback=24+54*(.5+.5*Math.sin(d/230+1.1))**2;
  const width=mix(1.2,1.65,ease(d/20))+(f.lookout?3.9*w:0);
  const z=mix(-950,r.z-r.width-Math.max(width+16,setback*(1-(f.lookout?.58*w:0))),ease(d/110));
  return {z,width,feature:f};
}
// Main trail stays above the north bank, with long climbs and descents.
export function goldPathGrade(x:number){
  const d=GOLD_START_X-x,r=goldRiver(x),p=goldPath(x);
  const relief=13+40*(.5+.5*Math.sin(d/275+.8))**2+9*(.5+.5*Math.cos(d/780));
  const bridge=p.feature.bridge?ease(1-Math.abs(x-p.feature.x)/92):0;
  return mix(gorgeHeight(GOLD_START_X,-950),r.y+mix(relief,23,bridge),ease(d/125));
}
// Locked survey: 96 cave branches from the entrance to the far western end.
// Keep each junction in the safe first part of its terrain chunk, away from
// the bridges and runoff features. Distribute the shorter gaps evenly.
export const GOLD_DEN_COUNT=96;
export const GOLD_DEN_CHUNKS=Array.from({length:GOLD_DEN_COUNT},(_,i)=>
  Math.round(i*(GOLD_COUNT-2)/(GOLD_DEN_COUNT-1)));
const goldDenIndices=new Map(GOLD_DEN_CHUNKS.map((chunk,index)=>[chunk,index]));
// Branches climb the dry north bank to sheltered hilltop dens.
export type GoldTrailPoint={x:number;z:number};
export type GoldDen={id:string;kind:"bear"|"wolf";x:number;z:number;y:number;points:GoldTrailPoint[];samples:GoldTrailPoint[]};
export const GOLD_BRANCH_HALF=1.60;
// A single gently curved centreline for the gravel, tree clearance and walking.
function smoothDenPath(points:GoldTrailPoint[]){
  const result:GoldTrailPoint[]=[];
  for(let i=0;i<points.length-1;i++){
    const a=points[Math.max(0,i-1)],b=points[i],c=points[i+1],d=points[Math.min(points.length-1,i+2)];
    const count=Math.max(2,Math.ceil(Math.hypot(c.x-b.x,c.z-b.z)/.7));
    const spline=(a:number,b:number,c:number,d:number,t:number)=>.5*((2*b)+(-a+c)*t+(2*a-5*b+4*c-d)*t*t+(-a+3*b-3*c+d)*t*t*t);
    for(let j=0;j<count;j++){const t=j/count;result.push({x:spline(a.x,b.x,c.x,d.x,t),z:spline(a.z,b.z,c.z,d.z,t)});}
  }
  result.push(points[points.length-1]);return result;
}
const dens=new Map<number,GoldDen>();
export function goldDen(chunk:number):GoldDen|undefined{
  const index=goldDenIndices.get(chunk);
  if(index===undefined)return;
  if(dens.has(chunk))return dens.get(chunk);
  const {east,west}=goldSpan(chunk),x=east-102;
  if(x<west+40)return;
  const p=goldPath(x),z=p.z,bear=index%2===0,side=bear?1:-1;
  const length=bear?132:78;
  const points=[{x,z},{x:x+side*6,z:z-length*.14},{x:x+side*21,z:z-length*.31},{x:x-side*10,z:z-length*.52},{x:x+side*15,z:z-length*.76},{x:x+side*15,z:z-length}];
  const end=points[points.length-1];
  const den:GoldDen={id:"gold-"+chunk,kind:bear?"bear":"wolf",x:end.x,z:end.z,y:goldPathGrade(x)+(bear?38:16),points,samples:smoothDenPath(points)};
  dens.set(chunk,den);return den;
}
// One-based survey number for testing without exposing a teleport in live play.
export function goldDenByNumber(number:number):GoldDen|undefined{
  if(!Number.isInteger(number)||number<1||number>GOLD_DEN_COUNT)return;
  return goldDen(GOLD_DEN_CHUNKS[number-1]);
}
type DenSegment={x:number;z:number;dx:number;dz:number;l:number;inv:number;start:number};
const denSurveys=new WeakMap<GoldDen,{segments:DenSegment[];total:number}>();
function denProjection(den:GoldDen,x:number,z:number){
  let survey=denSurveys.get(den);
  if(!survey){
    const segments:DenSegment[]=[];let total=0;
    for(let i=1;i<den.samples.length;i++){
      const a=den.samples[i-1],b=den.samples[i],dx=b.x-a.x,dz=b.z-a.z,l=Math.hypot(dx,dz);
      if(l<1e-8)continue;
      segments.push({x:a.x,z:a.z,dx,dz,l,inv:1/(l*l),start:total});total+=l;
    }
    survey={segments,total};denSurveys.set(den,survey);
  }
  let best=Infinity,progress=0;
  for(const a of survey.segments){
    const px=x-a.x,pz=z-a.z,t=clamp((px*a.dx+pz*a.dz)*a.inv),ex=px-t*a.dx,ez=pz-t*a.dz;
    const d=ex*ex+ez*ez;
    if(d<best){best=d;progress=a.start+t*a.l;}
  }
  return {distance:Math.sqrt(best),t:progress/survey.total};
}
export function denDistance(den:GoldDen,x:number,z:number){return denProjection(den,x,z).distance;}
function denNearby(den:GoldDen,x:number,z:number,padding=0){
  const a=den.points[0];return Math.abs(x-a.x)<40+padding&&z>=den.z-15-padding&&z<=a.z+12+padding;
}
export function nearGoldDen(x:number,z:number,padding=0){
  if(!inGoldTerrain(x,z))return false;
  const den=goldDen(goldSection(x));if(!den||!denNearby(den,x,z,padding))return false;
  const room=Math.abs(x-den.x)<=2.1+padding&&z>=den.z-3.5-padding&&z<=den.z+3+padding;
  return room||denDistance(den,x,z)<=GOLD_BRANCH_HALF-.25+padding;
}
// Rock walls extend a little beyond the surveyed chamber. Use hysteresis
// across the mouth so the chase camera cannot pop back inside rock geometry.
export function goldCaveEyeView(x:number,z:number,inside=false){
  if(!inGoldTerrain(x,z))return false;
  const den=goldDen(goldSection(x));if(!den)return false;
  return Math.abs(x-den.x)<=(inside?3.15:2.7)&&z>=den.z-5.5&&z<=den.z+(inside?5.5:3.9);
}
// Guardians patrol exclusively along the surveyed cave-path centreline.
// Keep the longer patrol without detouring onto grass or avoiding the player.
export function goldCavePatrol(den:GoldDen):GoldTrailPoint[]{
  const far=den.kind==="bear"?28:24;
  return den.samples.filter(p=>p.z>=den.z+1.4&&p.z<=den.z+far);
}
// Smooth union of the south-bank footpath and the branch. No stacked gravel
// and no square mitres at the fork. The same field supplies collision.
export function goldDenTrailField(den:GoldDen,x:number,z:number){
  const p=goldPath(x),a=Math.abs(z-p.z)-p.width,b=denDistance(den,x,z)-GOLD_BRANCH_HALF;
  const blend=1.15,h=Math.max(0,blend-Math.abs(a-b))/blend;
  return Math.min(a,b)-h*h*blend*.25;
}
// Both tributary ribbons and the terrain cut use this one survey.
// t=0 is the mouth; t=1 is the snow-fed mountain headwater.
export type GoldRunoffSide=-1|1;
export function goldRunoffSides(chunk:number):GoldRunoffSide[]{
  const f=goldFeature(chunk),{west}=goldSpan(chunk);
  if(f.x<=west+18)return [];
  return [...(f.bridge?[-1 as const]:[]),...(f.falls?[1 as const]:[])];
}
function runoffReach(chunk:number,side:GoldRunoffSide){
  const f=goldFeature(chunk),r=goldRiver(f.x);
  return {f,r,mouth:r.width-4,reach:side===-1?128+goldRandom(chunk+81)*18:138+goldRandom(chunk+127)*24,
    rise:side===-1?38+goldRandom(chunk+44)*8:63+goldRandom(chunk+78)*27};
}
export function goldRunoffPoint(chunk:number,side:GoldRunoffSide,t:number){
  const {f,r,mouth,reach,rise}=runoffReach(chunk,side);
  const x=f.x+(side===1?Math.sin(t*8.4)*2.6:0),z=r.z+side*mix(mouth,reach,t);
  const width=mix(side===-1?2.5:3.4,1.5,t);
  // South creeks stay beneath footbridges; north cascades gain height sooner.
  const y=r.y+.075+rise*(side===-1?Math.pow(clamp(t),1.85):(.16*t+.84*t*t));
  return {x,z,y,width,flowU:(1-t)*(reach-mouth)/12};
}
// Render-only taper: keep the surveyed channel/bridge collision unchanged.
export const GOLD_SNOW_OUTLET_T=.982;
export function goldRunoffVisualPoint(chunk:number,side:GoldRunoffSide,t:number){
  const q=goldRunoffPoint(chunk,side,t);
  return {...q,width:mix(q.width,.31,ease((t-.84)/.16))};
}
export function goldRunoffMouth(chunk:number,side:GoldRunoffSide){
  const q=goldRunoffPoint(chunk,side,0),r=goldRiver(q.x);
  return {x:q.x,z:q.z,y:r.y,side};
}
function runoffT(chunk:number,side:GoldRunoffSide,z:number){
  const {r,mouth,reach}=runoffReach(chunk,side);
  return ((z-r.z)*side-mouth)/(reach-mouth);
}
// A broken, altitude-limited snow cap around every source, not snow at the river.
export function goldSnowCoverage(x:number,z:number,height:number){
  const chunk=goldSection(x),f=goldFeature(chunk);
  if(Math.abs(x-f.x)>64)return 0;
  let snow=0;
  for(const side of goldRunoffSides(chunk)){
    const source=goldRunoffPoint(chunk,side,1);
    const dx=(x-source.x)/56,dz=(z-source.z)/39;
    const edge=Math.hypot(dx,dz)+.11*Math.sin(x*.18+z*.09)+.06*Math.cos(z*.35-x*.14);
    const patch=ease((1-edge)/.34)*ease((height-source.y+20)/15);
    snow=Math.max(snow,patch);
  }
  return snow;
}
export function inGoldTerrain(x:number,z:number){return x<=GOLD_START_X&&x>=GOLD_END_X&&z>=GOLD_NORTH&&z<=GOLD_SOUTH;}
function surrounding(x:number,z:number){
  if(z===GOLD_SOUTH)return westTerrainSurface(x,z);
  if(x>GOLD_START_X-111&&z>=GORGE_BOUNDS.minZ&&z<=GORGE_BOUNDS.maxZ)return gorgeHeight(GOLD_START_X,z);
  if(x>=-6200)return mainlandSurfaceHeight(x,z);
  return westWingHeight(x,z);
}
export function goldRawHeight(x:number,z:number){
  const d=GOLD_START_X-x,r=goldRiver(x),p=goldPath(x),side=z-r.z,a=Math.abs(side);
  const shore=ease((a-r.width+2)/12);
  const rock=.5+.5*Math.sin(d*.022+z*.032+Math.sin(d*.009));
  const ridge=78+100*(.5+.5*Math.sin(d/230+z/135))**2+48*(.5+.5*Math.cos(d/580-z/112));
  let y=mix(r.y-3.8,r.y+3+ridge*ease((a-r.width)/185),shore);
  y+=shore*rock*4*ease((a-r.width)/23);
  // Surveyed bench under gravel, with gentle grade changes between viewpoints.
  const pathY=goldPathGrade(x);
  const dist=Math.abs(z-p.z);
  y=mix(y,pathY,(1-ease((dist-p.width-4)/16))*ease((-side-r.width+2)/4));
  const f=p.feature,chunk=goldSection(x);
  if(Math.abs(x-f.x)<73)for(const streamSide of goldRunoffSides(chunk)){
    const t=runoffT(chunk,streamSide,z);
    const source=goldRunoffPoint(chunk,streamSide,1);
    // A broad summit shoulder gives the snow-fed source a natural rocky crown.
    const summit=ease(1-Math.hypot((x-source.x)/65,(z-source.z)/48));
    y=mix(y,Math.max(y,source.y+5+8*summit),summit*.9);
    if(t<-.04||t>1.15)continue;
    const q=goldRunoffPoint(chunk,streamSide,clamp(t));
    const across=Math.abs(x-q.x);
    const cut=(1-ease((across-q.width-(streamSide===-1?4.6:6))/(streamSide===-1?6:15)))*(1-ease((t-1.045)/.105));
    // Wide enough that the 4-unit terrain triangles cannot cross the water
    // ribbon, including when a meander falls between two grid vertices.
    y=mix(y,q.y-1.65,cut);
  }
  const edge=Math.min(z-GOLD_NORTH,GOLD_SOUTH-z);
  const blend=ease(edge/100);
  if(blend<1)y=mix(surrounding(x,z),y,blend);
  // Match the existing gorge's boundary and mainland while entering the new strip.
  y=d<110?mix(surrounding(x,z),y,ease(d/110)):y;
  const den=goldDen(chunk);
  if(den&&denNearby(den,x,z,16)){
    const {distance,t}=denProjection(den,x,z);
    const grade=mix(goldPathGrade(den.points[0].x),den.y,ease(t));
    // The cave is on a hill shoulder with a dry, level chamber and a rocky
    // crown behind it. The approach climbs instead of sitting on a flat pad.
    const hill=Math.hypot((x-den.x)/38,(z-den.z+10)/38);
    y=mix(y,Math.max(y,den.y+11),.85*(1-ease(hill)));
    const room=Math.max(Math.abs(x-den.x)-4,Math.abs(z-den.z)-5.8,0);
    const weight=Math.max(1-ease((distance-4)/9),1-ease(room/8));
    y=mix(y,room<.01?den.y:grade,weight);
  }
  // Grade the through-path last, so the mainland seam and hill crowns
  // cannot create steps in the walking surface. The creek cut remains
  // under the bridge and its deck uses the two graded abutments.
  const bridgeCut=f.bridge?1-ease((Math.abs(x-f.x)-5)/6):0;
  if(d>0){
    const bench=(1-ease((dist-p.width-3)/12))*ease(d/14)*(1-bridgeCut);
    y=mix(y,pathY,bench);
  }
  // Apply channel excavation last, including the entrance from the gorge.
  // At the exact boundary preserve the gorge survey to avoid a terrain lip.
  if(d>0){
    const bedWeight=(1-ease((a-r.width-4)/6))*ease(d/14);
    y=mix(y,Math.min(y,r.y-4.2),bedWeight);
  }
  return y;
}
// Cache the exact surveyed grid vertices, shared by scenery construction and
// collision interpolation. Keep only a bounded working set; no terrain or
// collectible coordinates are changed by this cache.
type GoldGrid={east:number;west:number;nx:number;values:Float64Array;warm:number};
const goldGrids=new Map<number,GoldGrid>();
const GOLD_GRID_LIMIT=24;
const GOLD_GRID_NZ=(GOLD_SOUTH-GOLD_NORTH)/GOLD_STEP;
let lastGoldGrid=-1;
function goldGrid(chunk:number):GoldGrid{
  let grid=goldGrids.get(chunk);
  if(!grid){
    const {east,west}=goldSpan(chunk),nx=Math.ceil((east-west)/GOLD_STEP);
    grid={east,west,nx,values:new Float64Array((nx+1)*(GOLD_GRID_NZ+1)).fill(NaN),warm:0};
  }
  if(lastGoldGrid!==chunk){
    goldGrids.delete(chunk);goldGrids.set(chunk,grid);lastGoldGrid=chunk;
    if(goldGrids.size>GOLD_GRID_LIMIT)goldGrids.delete(goldGrids.keys().next().value!);
  }
  return grid;
}
function goldGridValue(grid:GoldGrid,k:number,j:number){
  const index=j*(grid.nx+1)+k;
  let y=grid.values[index];
  if(Number.isNaN(y)){
    const x=grid.east-k*((grid.east-grid.west)/grid.nx),z=GOLD_NORTH+j*GOLD_STEP;
    y=goldRawHeight(x,z);grid.values[index]=y;
  }
  return y;
}
export function goldGridHeight(chunk:number,k:number,j:number){
  return goldGridValue(goldGrid(chunk),k,j);
}
// Warm a future section in small bounded slices while flying. A non-warmed
// vertex is always calculated synchronously on demand for exact collisions.
export function warmGoldTerrain(chunk:number,budgetMs=1,maxVertices=256){
  if(chunk<0||chunk>=GOLD_COUNT)return true;
  const grid=goldGrid(chunk),end=performance.now()+budgetMs;
  let count=0;
  while(grid.warm<grid.values.length&&count<maxVertices&&performance.now()<end){
    const index=grid.warm++;
    goldGridValue(grid,index%(grid.nx+1),Math.floor(index/(grid.nx+1)));count++;
  }
  return grid.warm>=grid.values.length;
}
export function goldSurface(x:number,z:number){
  if(!inGoldTerrain(x,z))return 0;
  const i=goldSection(x),{east,west}=goldSpan(i),n=Math.ceil((east-west)/GOLD_STEP);
  const step=(east-west)/n,k=Math.min(n-1,Math.max(0,Math.floor((east-x)/step)));
  const x0=east-k*step,x1=x0-step, j=Math.min((GOLD_SOUTH-GOLD_NORTH)/GOLD_STEP-1,Math.max(0,Math.floor((z-GOLD_NORTH)/GOLD_STEP)));
  const z0=GOLD_NORTH+j*GOLD_STEP,z1=z0+GOLD_STEP,u=clamp((x0-x)/step),v=clamp((z-z0)/GOLD_STEP);
  const grid=goldGrid(i),a=goldGridValue(grid,k,j),b=goldGridValue(grid,k+1,j),c=goldGridValue(grid,k,j+1),d=goldGridValue(grid,k+1,j+1);
  return u+v<=1?a+(b-a)*u+(c-a)*v:d+(c-d)*(1-u)+(b-d)*(1-v);
}
export function goldOnBridge(x:number){const f=goldFeature(goldSection(x));return f.bridge&&Math.abs(x-f.x)<=GOLD_BRIDGE_HALF;}
export function goldWalkHeight(x:number,z:number){
  if(!inGoldTerrain(x,z)||x===GOLD_START_X)return 0;
  const f=goldFeature(goldSection(x));
  const path=goldPath(x);
  if(goldOnBridge(x)&&Math.abs(z-path.z)<=path.width+.25){
    const a=f.x+GOLD_BRIDGE_HALF,b=f.x-GOLD_BRIDGE_HALF,t=(a-x)/(2*GOLD_BRIDGE_HALF);
    // A shallow crown keeps the plank deck above uneven abutments and the creek banks.
    return mix(goldSurface(a,goldPath(a).z),goldSurface(b,goldPath(b).z),t)+.85*Math.sin(Math.PI*t);
  }
  return goldSurface(x,z);
}
function goldTrailFootprint(x:number,z:number){
  if(!inGoldTerrain(x,z))return false;
  const p=goldPath(x);
  const den=goldDen(goldSection(x));
  if(den&&denNearby(den,x,z)&&goldDenTrailField(den,x,z)<=-.25)return true;
  return Math.abs(z-p.z)<=p.width-.25||nearGoldDen(x,z);
}
// Water has a surface elevation, not a floor. Include the actual snow-fed
// ribbons as well as the main channel, preserving raised footbridges.
export function goldWaterLevel(x:number,z:number,padding=.65):number|null{
  if(!inGoldTerrain(x,z))return null;
  const r=goldRiver(x),chunk=goldSection(x);
  let level:number|null=Math.abs(z-r.z)<=r.width+padding?r.y+.03:null;
  const f=goldFeature(chunk);
  if(Math.abs(x-f.x)<12)for(const side of goldRunoffSides(chunk)){
    const t=runoffT(chunk,side,z);
    if(t<-.01||t>1.01)continue;
    const q=goldRunoffVisualPoint(chunk,side,clamp(t));
    if(Math.abs(x-q.x)<=q.width+padding)level=Math.max(level??-Infinity,q.y+.14);
  }
  return level;
}
export function goldFootDry(x:number,z:number){
  const level=goldWaterLevel(x,z);
  if(level===null)return true;
  const y=goldTrailFootprint(x,z)&&goldOnBridge(x)?goldWalkHeight(x,z):goldSurface(x,z);
  return y>level+.25;
}
export function onGoldTrail(x:number,z:number){
  return goldTrailFootprint(x,z)&&goldFootDry(x,z);
}
export function goldFlightHeight(x:number,z:number){
  const h=goldSurface(x,z),water=goldWaterLevel(x,z,0);
  return Math.max(h,water??-Infinity,onGoldTrail(x,z)?goldWalkHeight(x,z):-Infinity);
}
export function goldTestPoint(km:number){
  const x=Math.max(GOLD_END_X+2,GOLD_START_X-2-Math.max(0,km)*WEST_UNITS_PER_KM);
  return {x,z:goldPath(x).z};
}



// Temporary authenticated QA spawn, near the mouth on the surveyed approach.
// It never enters the reward chamber or bypasses the guardian patrol.
export function goldCaveTestEntry(number:number){
  const den=goldDenByNumber(number);if(!den)return;
  const point=den.samples.reduce((best,p)=>Math.abs(p.z-den.z-8)<Math.abs(best.z-den.z-8)?p:best);
  if(!onGoldTrail(point.x,point.z)||goldCaveEyeView(point.x,point.z))return;
  return {...point,yaw:Math.atan2(point.x-den.x,point.z-den.z)};
}

