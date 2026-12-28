import assert from "node:assert/strict";
import {westPropertyNames} from "../src/data/westPropertyNames";
import {WEST_PROPERTY_SIGN as sign,propertySignLayout} from "../src/lib/westPropertySign";
import {firstFarmhouseYaw,firstFarmhouseBlocked} from "../src/lib/westHighway";
import { westLots,westLotById,westHighwayDrive,westHighwayWalk,westHighwayWater,westHighwayTreeClear,westHighwaySignBlocked,westRoadPose,westTerrainSurface,WEST_HIGHWAY_LENGTH,WEST_HIGHWAY_END_X,WEST_LAST_CHUNK,westLotsInChunk,WEST_OPEN_LOTS,WEST_ROADBLOCK_D,WEST_ROADBLOCK_X,westMountainCrests,westRoadGrade,WEST_FARM_CENTER,westFarmWeight,westWeather,WEST_HIGHWAY_START_X,WEST_UNITS_PER_KM,westLakes,westLakeField,westRoadCenter } from "../src/lib/westHighway";
import {advanceStormBurst,makeStormBurst,stormBoltSegments,stormLightningColor,stormLightningPulse} from "../src/lib/westStormLightning";
import {flightTravelMultiplier,roadTravelMultiplier,travelSubsteps,flightStepDuration} from "../src/lib/vehicleTravel";
assert.equal(westLots.length,632);
assert.equal(flightTravelMultiplier(true),3);
assert.equal(flightTravelMultiplier(false),1);
for(const fps of [60,30,10,5]){
  let traveled=0;
  for(let i=0;i<fps*10;i++)traveled+=280/3.6*flightTravelMultiplier(true)*flightStepDuration(1/fps,true);
  assert(Math.abs(traveled-280/3.6*3*10)<.0001,"cruise travel at "+fps+" fps");
}
assert(flightStepDuration(1,true)===.25,"long stalls remain bounded");
assert.equal(roadTravelMultiplier("CAR-05",220/3.6),2);
assert.equal(roadTravelMultiplier("CAR-04",21),1.5);
assert.equal(roadTravelMultiplier("CAR-05",-4.8),1);
assert.equal(roadTravelMultiplier("CAR-03",17),1);
const maxCar=220/3.6*roadTravelMultiplier("CAR-05",220/3.6);
assert(maxCar*.09/travelSubsteps(maxCar,.09,.18)<=.18);
assert(westLakes.length>60);
let islands=0;
for(let i=0;i<westLakes.length;i++){
  const lake=westLakes[i];
  if(i)assert.equal(lake.side,-westLakes[i-1].side);
  assert.equal(Math.sign(lake.z-westRoadCenter(lake.d)),lake.side);
  assert.equal(westLakeField(lake.x,lake.z).lake,lake);
  // Verify at least one actual water sample, including lakes with islands.
  assert([-1,1].some(sign=>westHighwayWater(lake.x+sign*lake.rx*.64,lake.z)));
  for(const island of lake.islands){
    islands++;
    assert(westTerrainSurface(island.x,island.z)>lake.level+1,"island must emerge from water");
    assert(!westHighwayWater(island.x,island.z),"island must be dry");
  }
}
assert(islands>20);
console.log({lakes:westLakes.length,islands,supercarWorldSpeed:maxCar,helicopterWorldSpeed:280/3.6*flightTravelMultiplier(true)});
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

// Check every wet band has its own repeatable colour and forked shape.
const stormIds=[120,260,400,540,680].map(km=>wx(km).storm);
assert.deepEqual(stormIds,[0,1,2,3,4]);
assert.equal(wx(52).storm,-1);
assert.equal(new Set(stormIds.map(stormLightningColor)).size,5);
for(const id of stormIds){
  const shape=stormBoltSegments(7351+id*1879);
  assert(shape.length>=40);
  assert.deepEqual(shape,stormBoltSegments(7351+id*1879));
  assert(shape.every(s=>[s.ax,s.ay,s.bx,s.by,s.width].every(Number.isFinite)&&s.by<s.ay&&s.width>0));
}
assert.notDeepEqual(stormBoltSegments(7351),stormBoltSegments(9230));
assert(stormLightningPulse(.1).bolt>.5&&stormLightningPulse(.1).shake>0);
assert(stormLightningPulse(1).flash>0&&stormLightningPulse(1).shake===0&&stormLightningPulse(1).bolt===0);
assert(stormLightningPulse(2.1).flash===0);
console.log({stormIds,colors:stormIds.map(stormLightningColor)});

// Simulate the entire storm with full and half speed, in either direction.
for(const centre of [120,260,400,540,680])for(const direction of [-1,1])for(const speedFactor of [1,.5]){
  const burst=makeStormBurst(),times:number[]=[],positions:number[]=[];let smoothed=0;
  const duration=50/speedFactor;
  for(let t=0;t<duration;t+=.05){
    const km=centre+direction*(t-duration/2)*280/3.6*flightTravelMultiplier(true)/WEST_UNITS_PER_KM*speedFactor;
    const w=wx(km);smoothed+=(w.rain-smoothed)*.1;
    if(advanceStormBurst(burst,w.rain>.08?w.storm:-1,w.stormProgress,w.rain>.27&&smoothed>.24,true,t)){
      assert(w.rain>.20,"strike should be inside the rain");times.push(t);positions.push(direction>0?w.stormProgress:1-w.stormProgress);
    }
  }
  assert.equal(times.length,3,"exactly three strikes per crossing");
  assert(times[1]-times[0]>=3.35-.001);
  assert(times[2]-times[1]>=3.65-.001);
  assert(positions[0]>.10&&positions[0]<.35,"first strike just inside");
  assert(positions[1]>=.49&&positions[1]<.66,"middle strike");
  assert(positions[2]>=.83&&positions[2]<.92,"last strike near the exit");
}
const parkedBurst=makeStormBurst();
for(let t=0;t<10;t+=.1)assert(!advanceStormBurst(parkedBurst,0,.5,true,false,t));
assert(!advanceStormBurst(parkedBurst,0,.5,true,true,10));
assert(advanceStormBurst(parkedBurst,0,.5,true,true,10.5));
assert(!advanceStormBurst(parkedBurst,0,.5,true,true,13.7));
assert(advanceStormBurst(parkedBurst,0,.5,true,true,13.9));
assert(advanceStormBurst(parkedBurst,0,.5,true,true,17.6));
assert(!advanceStormBurst(parkedBurst,0,.5,true,true,22));
console.log("All five storms: entrance, middle and exit strikes at both speeds and in both directions.");

const first=westLotById(1)!;const yaw=firstFarmhouseYaw(first);
const at=(x:number,z:number)=>[first.x+Math.cos(yaw)*x+Math.sin(yaw)*z,first.z-Math.sin(yaw)*x+Math.cos(yaw)*z] as const;
assert(firstFarmhouseBlocked(...at(-1.55,-1.55)), "house solid");
assert(firstFarmhouseBlocked(...at(4.85,-1.55)), "garage solid");
assert(!firstFarmhouseBlocked(...at(0,6.7)), "driveway open");
assert(!firstFarmhouseBlocked(...at(-1.55,3.55)), "porch entrance open");
assert(!firstFarmhouseBlocked(...at(4.85,4)), "garage apron open");
console.log("Lot 001 farmhouse collision and access verified",first);

// Every surveyed property has an exact approved unique name, including the
// twenty future lots beyond the current roadblock. Both faces clear the post.
assert.equal(westPropertyNames.length,632);
assert.equal(new Set(westPropertyNames).size,632);
assert(westLots.every((lot,i)=>lot.name===westPropertyNames[i]&&!!lot.name));
assert.equal(westLotById(1)!.name,"Crow Ladies Hut");
assert.equal(westLotById(2)!.name,"Don's Mess");
assert.equal(westLotById(3)!.name,"Billy's Kids");
assert.equal(westLotById(305)!.name,"The Missing Sandwich");
assert.equal(westLotById(612)!.name,"We Ran Out of Money");
assert.equal(westLotById(632)!.name,"Turn Around Buddy");
assert(sign.postDepth<sign.depth&&sign.postHeight>=sign.centerY-sign.height/2&&sign.postHeight<sign.centerY-sign.height/2+.05);
assert(sign.faceZ>sign.depth/2&&sign.faceZ>sign.postDepth/2);
const measure=(name:string,size:number)=>name.length*size*.72;
for(const name of westPropertyNames){const fit=propertySignLayout(name,measure);assert(fit.lines.length<=2);assert(fit.lines.join(" ")===name);assert(fit.lines.every(line=>measure(line,fit.size)<=sign.maxTextWidth+.001));}
console.log("All 632 property names unique, fitted, and assigned; shared signpost face clearance verified.");
