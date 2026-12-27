import assert from "node:assert/strict";
import { westLots,westLotById,westHighwayDrive,westHighwayWalk,westHighwayWater,westHighwayTreeClear,westHighwaySignBlocked,westRoadPose,westTerrainSurface,WEST_HIGHWAY_LENGTH,WEST_HIGHWAY_END_X,WEST_LAST_CHUNK,westLotsInChunk } from "../src/lib/westHighway";
assert.equal(westLots.length,632);
let last=0,min=Infinity,max=0,maxGrade=0;
for(const l of westLots){
  assert.equal(l,westLotById(l.id));assert.equal(l.label,String(l.id).padStart(3,"0"));assert(westLotsInChunk(l.chunk).includes(l));
  const gap=l.km-last;last=l.km;min=Math.min(min,gap);max=Math.max(max,gap);assert(gap>=1-1e-10&&gap<=1.5+1e-10);
  assert(westHighwayDrive(l.roadX,l.roadZ)&&westHighwayDrive(l.x,l.z)&&westHighwayWalk(l.x,l.z));
  assert(westHighwayWalk(l.roadX+l.nx*4.7+l.tx*2.2,l.roadZ+l.nz*4.7+l.tz*2.2));
  assert(!westHighwayWater(l.x,l.z)&&!westHighwayTreeClear(l.x,l.z));
  assert(westHighwaySignBlocked(l.markerX-l.tx*2.5,l.markerZ-l.tz*2.5));
  for(let d=2;d<=24;d+=.5)assert(westHighwayDrive(l.roadX+l.nx*d,l.roadZ+l.nz*d),"driveway "+l.id);
}
for(let d=0;d<WEST_HIGHWAY_LENGTH-5;d+=5){
  const p=westRoadPose(d),q=westRoadPose(d+5);
  assert(westHighwayDrive(p.x,p.z)&&!westHighwayWater(p.x,p.z),"centreline "+d);
  const y=westTerrainSurface(p.x,p.z),y2=westTerrainSurface(q.x,q.z);
  assert(Number.isFinite(y));maxGrade=Math.max(maxGrade,Math.abs(y2-y)/5);
}
assert(maxGrade<.16,"highway too steep");
assert(!westHighwayDrive(WEST_HIGHWAY_END_X-10,westRoadPose(WEST_HIGHWAY_LENGTH).z));
console.log({lots:westLots.length,km:last,minGap:min,maxGap:max,maxGrade,chunks:WEST_LAST_CHUNK+1,westEnd:WEST_HIGHWAY_END_X});
