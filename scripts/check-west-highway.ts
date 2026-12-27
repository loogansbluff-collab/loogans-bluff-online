import assert from "node:assert/strict";
import { westLots,westLotById,westHighwayDrive,westHighwayWalk,westHighwayWater,westHighwayTreeClear,westHighwaySignBlocked,westRoadPose,westTerrainSurface,WEST_HIGHWAY_LENGTH,WEST_HIGHWAY_END_X,WEST_LAST_CHUNK,westLotsInChunk,WEST_OPEN_LOTS,WEST_ROADBLOCK_D,WEST_ROADBLOCK_X,westMountainCrests,westRoadGrade,WEST_FARM_CENTER,westFarmWeight,westWeather,WEST_HIGHWAY_START_X,WEST_UNITS_PER_KM } from "../src/lib/westHighway";
assert.equal(westLots.length,632);
let last=0,min=Infinity,max=0,maxGrade=0;
for(const l of westLots){
  assert.equal(l,westLotById(l.id));assert.equal(l.label,String(l.id).padStart(3,"0"));assert(westLotsInChunk(l.chunk).includes(l));
  const gap=l.km-last;last=l.km;min=Math.min(min,gap);max=Math.max(max,gap);assert(gap>=1-1e-10&&gap<=1.5+1e-10);
  if(l.id>WEST_OPEN_LOTS){assert(!westHighwayDrive(l.roadX,l.roadZ));continue;}
  assert(westHighwayDrive(l.roadX,l.roadZ)&&westHighwayDrive(l.x,l.z)&&westHighwayWalk(l.x,l.z));
  assert(westHighwayWalk(l.roadX+l.nx*4.7+l.tx*2.2,l.roadZ+l.nz*4.7+l.tz*2.2));
  assert(!westHighwayWater(l.x,l.z)&&!westHighwayTreeClear(l.x,l.z));
  assert(westHighwaySignBlocked(l.markerX-l.tx*2.5,l.markerZ-l.tz*2.5));
  for(let d=2;d<=24;d+=.5)assert(westHighwayDrive(l.roadX+l.nx*d,l.roadZ+l.nz*d),"driveway "+l.id);
}
for(let d=0;d<WEST_ROADBLOCK_D-5;d+=5){
  const p=westRoadPose(d),q=westRoadPose(d+5);
  assert(westHighwayDrive(p.x,p.z)&&!westHighwayWater(p.x,p.z),"centreline "+d);
  const y=westTerrainSurface(p.x,p.z),y2=westTerrainSurface(q.x,q.z);
  assert(Number.isFinite(y));maxGrade=Math.max(maxGrade,Math.abs(y2-y)/5);
}
assert(maxGrade<.23,"highway too steep");
assert(!westHighwayDrive(WEST_HIGHWAY_END_X-10,westRoadPose(WEST_HIGHWAY_LENGTH).z));
assert(WEST_ROADBLOCK_D>westLotById(612)!.d&&WEST_ROADBLOCK_D<westLotById(613)!.d);
assert(!westHighwayWalk(WEST_ROADBLOCK_X-1,westRoadPose(WEST_ROADBLOCK_D).z));
for(const d of westMountainCrests){
  const crest=westRoadGrade(d),valley=westRoadGrade(d+850);
  assert(crest-valley>=75);
  const q=westRoadPose(d+425),r=westRoadPose(d+435);
  const grade=(westTerrainSurface(q.x,q.z)-westTerrainSurface(r.x,r.z))/10;
  assert(grade>.13&&grade<.23,"steep descent");
}
assert(westFarmWeight(WEST_FARM_CENTER)===1);
const wx=(km:number)=>westWeather(WEST_HIGHWAY_START_X-km*WEST_UNITS_PER_KM);
assert(wx(17).overcast===0&&wx(52).overcast>.9&&wx(52).rain===0&&wx(120).rain>.4&&wx(150).overcast===0);
console.log({lots:westLots.length,km:last,minGap:min,maxGap:max,maxGrade,chunks:WEST_LAST_CHUNK+1,westEnd:WEST_HIGHWAY_END_X});
