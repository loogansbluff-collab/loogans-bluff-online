import assert from "node:assert/strict";
import {rentalCars} from "../src/lib/carRentals";
import {hospitalGroundSurface} from "../src/lib/hospitalInterior";
import {westRoadHit,westHighwayDrive,westHighwayHeading,WEST_ROADBLOCK_D} from "../src/lib/westHighway";
import {TRAFFIC_GAP,TRAFFIC_LANE,TRAFFIC_SPEED,TRAFFIC_HOSPITAL,nearbyTraffic,trafficPreview,trafficLanePose,trafficArcAt,trafficDAt,trafficImpact,trafficOverlaps,prepareTrafficPreview} from "../src/lib/westTraffic";
assert.ok(Math.abs(TRAFFIC_GAP/232.294473/2-5)<.05);
assert.equal(hospitalGroundSurface(TRAFFIC_HOSPITAL.x,TRAFFIC_HOSPITAL.z),true);
for(const d of [25,100,290,650,1800,10000,50000,WEST_ROADBLOCK_D-25]){
 const arc=trafficArcAt(d);assert.ok(Math.abs(trafficDAt(arc)-d)<.0001);
 for(const dir of [1,-1] as const){
  const p=trafficLanePose(arc,dir),other=trafficLanePose(arc,dir===1?-1:1);
  assert.ok(westHighwayDrive(p.x,p.z));
  assert.ok(Math.abs(westRoadHit(p.x,p.z)!.cross-dir*TRAFFIC_LANE)<.04);
  for(const car of rentalCars){
   assert.ok(!trafficOverlaps(p,car.width,car.length,other),car.id+" normal passing");
   assert.ok(trafficOverlaps({...other,yaw:p.yaw},car.width,car.length,other),car.id+" wrong lane");
  }
  const heading=westHighwayHeading(p.x,p.z,p.yaw,40)!;
  assert.ok(Math.abs(Math.atan2(Math.sin(heading-p.yaw),Math.cos(heading-p.yaw)))<.18);
 }
}
for(const dir of [1,-1] as const)for(const crash of [false,true])for(const bend of [false,true]){
 const test=trafficPreview(dir,crash,bend);prepareTrafficPreview(test.trafficArc,test.trafficDirection);
 const nearby=nearbyTraffic(test.pose.x,test.pose.z,0,100);
 const incoming=nearby.find(c=>c.direction===-dir);
 assert.ok(incoming&&Math.abs(incoming.arc-test.trafficArc)<.01,"preview approaching car");
 const arrival=nearbyTraffic(test.pose.x,test.pose.z,54/TRAFFIC_SPEED,100);
 const impact=trafficImpact(test.pose,1.65,3.65,arrival);
 assert.equal(!!impact,crash,"stationary correct lane passes safely; wrong lane crashes");
}
assert.equal(nearbyTraffic(0,0,100,20).length,0);
console.log("West traffic: approximately five-kilometre oncoming encounters at equal speeds, both directions, lane clearance, moving and stationary collision, hospital recovery spawn, preview on bends verified.");
