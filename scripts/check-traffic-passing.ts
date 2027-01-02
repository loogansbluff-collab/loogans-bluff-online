import assert from "node:assert/strict";
import {rentalCars,exitCandidates} from "../src/lib/carRentals";
import {westRoadPose,westHighwayDrive,westHighwayVehicleFootprint,westHighwayWalk,westLotSurface,westFuelSurface,WEST_HIGHWAY_SURFACE_WIDTH,WEST_ROADBLOCK_D} from "../src/lib/westHighway";
import {TRAFFIC_KINDS} from "../src/lib/trafficFleet";
import {trafficArcAt,trafficLanePose,safelySeparatedLanes} from "../src/lib/westTraffic";
import {hornProfile,hornEnvelope,hornVolume,passingHeadlightHigh} from "../src/lib/trafficPassingSignals";
for(const d of [80,290,650,4195,10000,70000,WEST_ROADBLOCK_D-30]){
 const road=westRoadPose(d);
 for(const side of [-1,1]){
  const at=(cross:number)=>({x:road.x-road.tz*cross*side,z:road.z+road.tx*cross*side,yaw:Math.atan2(-road.tx*side,-road.tz*side)});
  const shoulder=at(3.4),edge=at(WEST_HIGHWAY_SURFACE_WIDTH/2-.2);
  assert.ok(westHighwayDrive(shoulder.x,shoulder.z));
  const grass=at(6);if(westLotSurface(grass.x,grass.z,true)||westFuelSurface(grass.x,grass.z,true))continue;
  assert.ok(!westHighwayDrive(grass.x,grass.z),"grass is not drivable "+d);
  for(const car of rentalCars){
   assert.ok(westHighwayVehicleFootprint(shoulder,car.width,car.length));
   assert.ok(!westHighwayVehicleFootprint(edge,car.width,car.length));
   assert.ok(exitCandidates(car,shoulder).some(q=>westHighwayWalk(q.x,q.z)));
   for(const kind of TRAFFIC_KINDS){
    const direction:1|-1=side===1?-1:1;
    const npc={...trafficLanePose(trafficArcAt(d),direction),id:"test",arc:trafficArcAt(d),direction,kind,color:""};
    assert.ok(safelySeparatedLanes(at(1.05),car.width,car.length,npc));
    assert.ok(!safelySeparatedLanes(at(.15),car.width,car.length,npc));
   }
  }
 }
}
for(const kind of TRAFFIC_KINDS){
 const profile=hornProfile(kind);
 assert.ok(hornEnvelope(kind,.08)>0);
 assert.equal(hornEnvelope(kind,profile.duration),0);
 assert.ok(hornVolume(kind,.08,15)>hornVolume(kind,.08,45));
 assert.equal(hornVolume(kind,.08,100),0);
 assert.equal(hornEnvelope(kind,.21)>0,profile.heavy);
}
const car={...trafficLanePose(trafficArcAt(4195),1),id:"0",arc:trafficArcAt(4195),direction:1 as const,kind:"sedan" as const,color:""};
const point=(dist:number)=>({x:car.x-Math.sin(car.yaw)*dist,z:car.z-Math.cos(car.yaw)*dist});
const near=point(53),low=point(44),behind=point(-53);
assert.ok(passingHeadlightHigh(car,near.x,near.z));
assert.ok(!passingHeadlightHigh(car,low.x,low.z));
assert.ok(!passingHeadlightHigh(car,behind.x,behind.z));
console.log("All five rentals and ten traffic models: both shoulders, grass boundary, safe exits, own-lane safety, horn patterns/fade and headlamp flash checks passed.");
