import assert from "node:assert/strict";
import { GOLD_START_X,GOLD_END_X,GOLD_COUNT,GOLD_NORTH,GOLD_SOUTH,goldSpan,goldPath,goldRiver,goldFeature,goldSurface,goldWalkHeight,goldOnBridge,onGoldTrail,goldTestPoint } from "../src/lib/westGoldTrail";
import { WEST_HIGHWAY_END_X,WEST_UNITS_PER_KM,westTerrainSurface } from "../src/lib/westHighway";
import { GORGE_BOUNDS } from "../src/lib/mainlandTerrain";
assert.equal(GOLD_END_X,WEST_HIGHWAY_END_X);
assert.equal(GOLD_START_X,GORGE_BOUNDS.minX);
let bridges=0,lookouts=0,falls=0,rapids=0,maxSlope=0;
for(let i=0;i<GOLD_COUNT;i++){
 const {east,west}=goldSpan(i),f=goldFeature(i);
 assert(east>west);
 if(i)assert.equal(east,goldSpan(i-1).west);
 if(f.x>west+18){bridges+=+f.bridge;lookouts+=+f.lookout;falls+=+f.falls;rapids+=+f.rapids;}
 for(let x=east-.01;x>=west;x-=4){
   const p=goldPath(x),r=goldRiver(x),y=goldWalkHeight(x,p.z);
   assert(onGoldTrail(x,p.z));assert(!onGoldTrail(x,p.z+p.width+1));
   assert(Number.isFinite(y));assert(p.z>GOLD_NORTH+50&&p.z<GOLD_SOUTH-50);
   assert(!onGoldTrail(x,r.z));
   if(x<GOLD_START_X-100)assert(goldSurface(x,r.z)<r.y,"riverbed lies below water level");
   if(x-1>=GOLD_END_X){
     const next=goldPath(x-1),h=goldWalkHeight(x-1,next.z);
     maxSlope=Math.max(maxSlope,Math.abs(h-y));
   }
   if(goldOnBridge(x))assert(y>=goldSurface(x,p.z)-1.5);
 }
 const x=(east+west)/2;
 assert(Math.abs(goldSurface(x,GOLD_SOUTH)-westTerrainSurface(x,GOLD_SOUTH))<3);
}
const end=goldTestPoint(1e6);assert(onGoldTrail(end.x,end.z));
assert(bridges>80&&lookouts>80&&falls>60&&rapids>100);
console.log({km:(GOLD_START_X-GOLD_END_X)/WEST_UNITS_PER_KM,chunks:GOLD_COUNT,bridges,lookouts,falls,rapids,maxSlope});
