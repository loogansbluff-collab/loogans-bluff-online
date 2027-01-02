import assert from "node:assert/strict";
import {TRAFFIC_FLEET,TRAFFIC_KINDS,fleetKind} from "../src/lib/trafficFleet";
import {rentalCars} from "../src/lib/carRentals";
import {TRAFFIC_LANE,TRAFFIC_SPEED,TRAFFIC_PREVIEW_LEAD,trafficArcAt,trafficLanePose,trafficOverlaps,trafficContactKind,trafficScrapeClearance,trafficPreview,prepareTrafficPreview,advanceTrafficPreview,nearbyTraffic,trafficImpact} from "../src/lib/westTraffic";
import {westHighwayDrive,WEST_ROADBLOCK_D} from "../src/lib/westHighway";
assert.equal(TRAFFIC_KINDS.length,10);
for(const dir of [1,-1] as const)assert.equal(new Set(Array.from({length:10},(_,i)=>fleetKind(i,dir))).size,10);
for(const kind of TRAFFIC_KINDS){
 const s=TRAFFIC_FLEET[kind];
 assert.ok(s.width<2*TRAFFIC_LANE);
 const npc={x:0,z:0,yaw:0,kind};
 for(const car of rentalCars){
  const frontZ=-(s.length+car.length)/2+.05;
  const head={x:0,z:frontZ,yaw:Math.PI};
  const side={...head,x:car.width/2+s.width*.25};
  assert.ok(trafficOverlaps(head,car.width,car.length,npc));
  assert.equal(trafficContactKind(head,car.width,car.length,npc),"crash");
  assert.equal(trafficContactKind(side,car.width,car.length,npc),"scrape");
  assert.ok(!trafficOverlaps(trafficScrapeClearance(side,car.width,car.length,npc),car.width,car.length,npc));
  for(const d of [290,650,1800,4195,10000,40000,70000,WEST_ROADBLOCK_D-25]){
   const arc=trafficArcAt(d);
   for(const dir of [1,-1] as const){
    const p=trafficLanePose(arc,dir);
    for(const gap of [-3,-1.5,0,1.5,3]){
     const other={...trafficLanePose(arc+gap,dir===1?-1:1),kind};
     assert.ok(!trafficOverlaps(p,car.width,car.length,other),kind+" safe passing d="+d);
    }
   }
  }
 }
 for(const dir of [1,-1] as const)for(const collision of ["safe","scrape","crash"] as const){
  const test=trafficPreview(dir,collision==="crash",false,collision==="scrape",kind);
  prepareTrafficPreview(test.trafficArc,test.trafficDirection,kind,true);
  const first=nearbyTraffic(test.pose.x,test.pose.z,0,200).find(c=>c.direction===-dir);
  assert.equal(first?.kind,kind,"first test vehicle");
  let actual="safe",p={...test.pose},speed=0,dt=1/60;
  for(let time=0;time<5;time+=dt){
   advanceTrafficPreview(dt,true);speed=Math.min(13,speed+7.5*dt);
   const next={...p,x:p.x-Math.sin(p.yaw)*speed*dt,z:p.z-Math.cos(p.yaw)*speed*dt};
   const hit=trafficImpact(next,1.65,3.65,nearbyTraffic(p.x,p.z,time,20));
   if(hit){actual=hit.kind;break;}
   assert.ok(westHighwayDrive(next.x,next.z));Object.assign(p,next);
  }
  assert.equal(actual,collision,kind+" "+dir+" "+collision);
 }
}
console.log("All ten fleet models: five rental widths, both directions, safe passing at bends, quarter-width scrapes, frontal crashes, actual moving previews.");
