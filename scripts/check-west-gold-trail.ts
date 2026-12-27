import assert from "node:assert/strict";
import { GOLD_START_X,GOLD_END_X,GOLD_COUNT,GOLD_NORTH,GOLD_SOUTH,goldSpan,goldPath,goldRiver,goldFeature,goldSurface,goldWalkHeight,goldOnBridge,onGoldTrail,goldTestPoint,goldRunoffSides,goldRunoffPoint,goldRunoffVisualPoint,goldRunoffMouth,GOLD_SNOW_OUTLET_T,goldSnowCoverage } from "../src/lib/westGoldTrail";
import { WEST_HIGHWAY_END_X,WEST_UNITS_PER_KM,westTerrainSurface } from "../src/lib/westHighway";
import { GORGE_BOUNDS } from "../src/lib/mainlandTerrain";
assert.equal(GOLD_END_X,WEST_HIGHWAY_END_X);
assert.equal(GOLD_START_X,GORGE_BOUNDS.minX);
let bridges=0,lookouts=0,falls=0,rapids=0,maxSlope=0,streams=0,minRiverClearance=Infinity,minStreamClearance=Infinity,minBridgeClearance=Infinity;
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
   if(x<GOLD_START_X-85){
     for(let v=-1;v<=1;v+=.25){
       const gap=r.y-goldSurface(x,r.z+r.width*v);
       minRiverClearance=Math.min(minRiverClearance,gap);
       assert(gap>.1,"whole river width must remain clear of terrain");
     }
     assert(goldRiver(x-1).y<=r.y,"river must descend to the west");
   }
   if(x-1>=GOLD_END_X){
     const next=goldPath(x-1),h=goldWalkHeight(x-1,next.z);
     maxSlope=Math.max(maxSlope,Math.abs(h-y));
   }
   if(goldOnBridge(x))assert(y>=goldSurface(x,p.z)-1.5);
 }
 for(const side of goldRunoffSides(i)){
   streams++;
   const mouth=goldRunoffMouth(i,side),river=goldRiver(mouth.x);
   assert(Math.abs(mouth.z-river.z)<river.width-1,"ripple centre must be inside the river");
   assert.equal(mouth.y,river.y);
   const lip=goldRunoffVisualPoint(i,side,GOLD_SNOW_OUTLET_T);
   const tip=goldRunoffVisualPoint(i,side,1);
   assert(tip.width<=.32&&lip.width<.77,"tapered stream fits into dark snow opening");
   assert(goldSnowCoverage(lip.x,lip.z,goldSurface(lip.x,lip.z))>.65,"outlet is embedded in the snowbank");
   assert(goldRunoffVisualPoint(i,side,.7).width===goldRunoffPoint(i,side,.7).width,"downhill stream retains its width");
   let last=goldRunoffPoint(i,side,0);
   for(let k=0;k<=112;k++){
     const q=goldRunoffPoint(i,side,k/112);
     assert(goldRunoffVisualPoint(i,side,k/112).width<=q.width+1e-9,"visual taper stays in surveyed channel");
     assert(q.y>=last.y&&q.flowU<=last.flowU,"water flows from mountain to river");
     for(const v of [-1,-.5,0,.5,1]){
       const gap=q.y-goldSurface(q.x+q.width*v,q.z);
       minStreamClearance=Math.min(minStreamClearance,gap);
       assert(gap>.05,"tributary ribbon must not disappear beneath terrain");
     }
     if(side===1&&Math.abs(q.z-goldPath(q.x).z)<goldPath(q.x).width){
       const gap=goldWalkHeight(q.x,goldPath(q.x).z)-q.y;
       minBridgeClearance=Math.min(minBridgeClearance,gap);
       assert(gap>.5,"footbridge must clear the stream");
     }
     last=q;
   }
   const source=goldRunoffPoint(i,side,1);
   assert(goldSnowCoverage(source.x,source.z,goldSurface(source.x,source.z))>.65,"snow covers the headwater");
 }
 const x=(east+west)/2;
 assert(Math.abs(goldSurface(x,GOLD_SOUTH)-westTerrainSurface(x,GOLD_SOUTH))<3);
}
const end=goldTestPoint(1e6);assert(onGoldTrail(end.x,end.z));
assert(bridges>80&&lookouts>80&&falls>60&&rapids>100);
console.log({km:(GOLD_START_X-GOLD_END_X)/WEST_UNITS_PER_KM,chunks:GOLD_COUNT,bridges,lookouts,falls,rapids,maxSlope,streams,minRiverClearance,minStreamClearance,minBridgeClearance});
