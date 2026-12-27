import { GOLD_START_X,GOLD_NORTH,GOLD_SOUTH } from "./goldTrailBounds";
import { WEST_HIGHWAY_END_X,WEST_UNITS_PER_KM,westTerrainSurface,westWingHeight } from "./westHighway";
import { mainlandSurfaceHeight } from "./mainlandTerrain";
export { GOLD_START_X,GOLD_NORTH,GOLD_SOUTH };
export const GOLD_END_X=WEST_HIGHWAY_END_X;
export const GOLD_CHUNK=480;
export const GOLD_STEP=4;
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
  const z=-1006+fade*(72*Math.sin(d/260)+54*Math.sin(d/850)+27*Math.sin(d/103));
  const width=13+6*(.5+.5*Math.sin(d/191))+6*(.5+.5*Math.sin(d/57));
  const y=15+3*Math.sin(d/215)+4*Math.sin(d/935);
  return {z,width,y};
}
export function goldPath(x:number){
  const d=GOLD_START_X-x,r=goldRiver(x),f=goldFeature(goldSection(x)),w=ease(1-Math.abs(x-f.x)/46);
  // Alternate close riverside gravel and higher, wider forested terraces.
  const setback=8+34*(.5+.5*Math.sin(d/142+1.1))**2;
  const width=1.65+(f.lookout?3.9*w:0);
  const z=mix(-950,r.z+r.width+Math.max(width+3,setback*(1-(f.lookout?.72*w:0))),ease(d/110));
  return {z,width,feature:f};
}
export function inGoldTerrain(x:number,z:number){return x<=GOLD_START_X&&x>=GOLD_END_X&&z>=GOLD_NORTH&&z<=GOLD_SOUTH;}
function surrounding(x:number,z:number){
  if(z===GOLD_SOUTH)return westTerrainSurface(x,z);
  if(x>=-6200)return mainlandSurfaceHeight(x,z);
  return westWingHeight(x,z);
}
export function goldRawHeight(x:number,z:number){
  const d=GOLD_START_X-x,r=goldRiver(x),p=goldPath(x),side=z-r.z,a=Math.abs(side);
  const shore=ease((a-r.width+2)/12);
  const rock=.5+.5*Math.sin(d*.022+z*.032+Math.sin(d*.009));
  const ridge=33+60*(.5+.5*Math.sin(d/152+z/95))**2+28*(.5+.5*Math.cos(d/355-z/72));
  let y=mix(r.y-3.8,r.y+3+ridge*ease((a-r.width)/103),shore);
  y+=shore*rock*4*ease((a-r.width)/23);
  // Surveyed bench under gravel, with gentle grade changes between viewpoints.
  const pathY=r.y+3.5+Math.min(13,(p.z-r.z-r.width)*.32);
  const dist=Math.abs(z-p.z);
  y=mix(y,pathY,(1-ease((dist-p.width-4)/16))*ease((side-r.width+2)/4));
  const f=p.feature;
  if(f.bridge){
    const g=Math.abs(x-f.x),reach=ease((z-(r.z+r.width-2))/9)*(1-ease((z-p.z-23)/20));
    y-=ease(1-g/9)*reach*10;
  }
  const edge=Math.min(z-GOLD_NORTH,GOLD_SOUTH-z);
  const blend=ease(edge/100);
  if(blend<1)y=mix(surrounding(x,z),y,blend);
  // Match the existing gorge's boundary and mainland while entering the new strip.
  return d<80?mix(surrounding(x,z),y,ease(d/80)):y;
}
export function goldSurface(x:number,z:number){
  if(!inGoldTerrain(x,z))return 0;
  const i=goldSection(x),{east,west}=goldSpan(i),n=Math.ceil((east-west)/GOLD_STEP);
  const step=(east-west)/n,k=Math.min(n-1,Math.max(0,Math.floor((east-x)/step)));
  const x0=east-k*step,x1=x0-step, j=Math.min((GOLD_SOUTH-GOLD_NORTH)/GOLD_STEP-1,Math.max(0,Math.floor((z-GOLD_NORTH)/GOLD_STEP)));
  const z0=GOLD_NORTH+j*GOLD_STEP,z1=z0+GOLD_STEP,u=clamp((x0-x)/step),v=clamp((z-z0)/GOLD_STEP);
  const a=goldRawHeight(x0,z0),b=goldRawHeight(x1,z0),c=goldRawHeight(x0,z1),d=goldRawHeight(x1,z1);
  return u+v<=1?a+(b-a)*u+(c-a)*v:d+(c-d)*(1-u)+(b-d)*(1-v);
}
export function goldOnBridge(x:number){const f=goldFeature(goldSection(x));return f.bridge&&Math.abs(x-f.x)<=11;}
export function goldWalkHeight(x:number,z:number){
  if(!inGoldTerrain(x,z)||x===GOLD_START_X)return 0;
  const f=goldFeature(goldSection(x));
  if(goldOnBridge(x)){
    const a=f.x+11,b=f.x-11,t=(a-x)/22;
    return mix(goldSurface(a,goldPath(a).z),goldSurface(b,goldPath(b).z),t);
  }
  return goldSurface(x,z);
}
export function onGoldTrail(x:number,z:number){
  if(!inGoldTerrain(x,z))return false;
  const p=goldPath(x);
  return Math.abs(z-p.z)<=p.width-.25;
}
export function goldFlightHeight(x:number,z:number){
  const r=goldRiver(x),h=goldSurface(x,z);
  return Math.max(h,Math.abs(z-r.z)<=r.width&&x<GOLD_START_X-80?r.y:0,onGoldTrail(x,z)?goldWalkHeight(x,z):0);
}
export function goldTestPoint(km:number){
  const x=Math.max(GOLD_END_X+2,GOLD_START_X-2-Math.max(0,km)*WEST_UNITS_PER_KM);
  return {x,z:goldPath(x).z};
}
