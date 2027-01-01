import assert from "node:assert/strict";
import {advanceSteeringSession,steeringCorrection} from "../src/lib/rentalSteeringAssist";
import {rentalCars} from "../src/lib/carRentals";
import {hospitalGroundSurface} from "../src/lib/hospitalInterior";
import {westRoadHit,westHighwayDrive,westHighwayHeading,WEST_ROADBLOCK_D} from "../src/lib/westHighway";
import {TRAFFIC_GAP,TRAFFIC_LANE,TRAFFIC_SPEED,TRAFFIC_HOSPITAL,nearbyTraffic,trafficPreview,trafficLanePose,trafficArcAt,trafficDAt,trafficImpact,trafficOverlaps,prepareTrafficPreview,advanceTrafficPreview,TRAFFIC_PREVIEW_LEAD,trafficContactKind,trafficScrapeClearance,POLICE_WIDTH,POLICE_LENGTH} from "../src/lib/westTraffic";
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
  assert.ok(Math.abs(Math.atan2(Math.sin(heading-p.yaw),Math.cos(heading-p.yaw)))<.25);
 }
}
// Verify approach starts at W, not at page load, and classify first contact.
for(const dir of [1,-1] as const)for(const kind of ["safe","crash","scrape"] as const)for(const bend of [false,true]){
 const test=trafficPreview(dir,kind==="crash",bend,kind==="scrape");prepareTrafficPreview(test.trafficArc,test.trafficDirection);
 const first=nearbyTraffic(test.pose.x,test.pose.z,0,200);
 const incoming=first.find(c=>c.direction===-dir);
 assert.ok(incoming&&Math.abs(incoming.arc-test.trafficArc)<.01,"preview approaching car");
 assert.deepEqual(nearbyTraffic(test.pose.x,test.pose.z,120,200),first,"loading never moves preview traffic");
 let result=null;
 for(let elapsed=0;elapsed<TRAFFIC_PREVIEW_LEAD/TRAFFIC_SPEED+.5;elapsed+=.025){
  advanceTrafficPreview(.025,true);
  const traffic=nearbyTraffic(test.pose.x,test.pose.z,120+elapsed,200);
  const found=trafficImpact(test.pose,1.65,3.65,traffic);
  if(found){result=found;break;}
 }
 assert.equal(result?.kind??"safe",kind,dir+" "+kind+" bend="+bend);
 if(result?.kind==="scrape"){
  const clear=trafficScrapeClearance(test.pose,1.65,3.65,result.pose);
  assert.ok(!trafficOverlaps(clear,1.65,3.65,result.pose));
  assert.ok(westHighwayDrive(clear.x,clear.z));
 }
}
const npc={x:0,z:0,yaw:0},frontZ=-(POLICE_LENGTH+3.65)/2+.05;
assert.equal(trafficContactKind({x:0,z:frontZ,yaw:Math.PI},1.65,3.65,npc),"crash");
assert.equal(trafficContactKind({x:POLICE_WIDTH*.74,z:frontZ,yaw:Math.PI},1.65,3.65,npc),"scrape");
assert.equal(trafficContactKind({x:1.2,z:0,yaw:Math.PI},1.65,3.65,npc),"scrape");
assert.equal(trafficContactKind({x:0,z:0,yaw:Math.PI/2},1.65,3.65,npc),"scrape");
assert.equal(nearbyTraffic(0,0,100,20).length,0);
console.log("West traffic: normal lane passing, 25% sideswipe, frontal collision, both directions & bends, frozen QA start and valid hospital spawn.");

// Drive the actual preview starts with W (not just stationary geometry).
for(const dir of [1,-1] as const)for(const kind of ["safe","crash","scrape"] as const){
 const test=trafficPreview(dir,kind==="crash",false,kind==="scrape"),p={...test.pose},dt=1/60;
 prepareTrafficPreview(test.trafficArc,test.trafficDirection);
 let speed=0,actual="safe",session={manual:false,held:false,blend:0};
 for(let time=0;time<8;time+=dt){
  advanceTrafficPreview(dt,true);
  const blend=advanceSteeringSession(session,true,false,dt);
  speed=Math.min(13,speed+7.5*dt);
  const desired=westHighwayHeading(p.x,p.z,p.yaw,speed);
  if(desired!==null)p.yaw+=steeringCorrection(p.yaw,desired,blend,dt);
  const next={...p,x:p.x-Math.sin(p.yaw)*speed*dt,z:p.z-Math.cos(p.yaw)*speed*dt};
  const impact=trafficImpact(next,1.65,3.65,nearbyTraffic(p.x,p.z,time,20));
  if(impact){actual=impact.kind;break;}
  assert.ok(westHighwayDrive(next.x,next.z),"preview remains drivable");
  Object.assign(p,next);
 }
 assert.equal(actual,kind,"moving preview "+dir+" "+kind);
}
