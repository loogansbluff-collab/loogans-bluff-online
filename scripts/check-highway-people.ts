import assert from "node:assert/strict";
import {HIGHWAY_PERSON_COUNT,HIGHWAY_PERSON_GAP,HIGHWAY_PERSON_KINDS,HIGHWAY_PERSON_SPECS,HIGHWAY_ARREST_ROOM,nearbyHighwayPeople,highwayPersonOnShoulder,highwayPersonImpact,highwayPersonTransitionBlocked,highwayArrestMessage,prepareHighwayPeoplePreview,advanceHighwayPeoplePreview} from "../src/lib/westHighwayPeople";
import {westRoadPose,westRoadHit,westHighwayDrive,westHighwayVehicleFootprint,WEST_ROADBLOCK_D,WEST_UNITS_PER_KM} from "../src/lib/westHighway";
import {trafficArcAt,trafficDAt,trafficLanePose,TRAFFIC_GAP} from "../src/lib/westTraffic";
import {rentalCars} from "../src/lib/carRentals";
import {isInteriorShopId} from "../src/lib/enterInterior";
assert.ok(Math.abs(HIGHWAY_PERSON_GAP-TRAFFIC_GAP)<2);
assert.ok(HIGHWAY_PERSON_COUNT>140);
assert.ok(isInteriorShopId(HIGHWAY_ARREST_ROOM));
const seen=new Set<string>(),kinds=new Set<string>(),sides=new Set<number>();
const hitchShirts={1:new Set<string>(), "-1":new Set<string>()};
const arcEnd=trafficArcAt(WEST_ROADBLOCK_D);
for(const clock of [0,300,1500]){
 for(let arc=20;arc<arcEnd;arc+=1000){
  const road=westRoadPose(trafficDAt(arc));
  const people=nearbyHighwayPeople(road.x,road.z,clock,1300);
  assert.ok(people.length<=6);
  for(const p of people){
   seen.add(p.id);kinds.add(p.kind);sides.add(p.side);
   assert.ok(highwayPersonOnShoulder(p),"entire footprint stays in shoulder "+p.id);
   assert.ok(westHighwayDrive(p.x,p.z),"road user on real shoulder "+p.id);
   const forward=nearbyHighwayPeople(p.x,p.z,clock+.1,5).find(q=>q.id===p.id);
   assert.ok(forward&&Math.hypot(forward.x-p.x,forward.z-p.z)>.02,"road user moving "+p.id);
   if(p.kind==="hitchhiker"){
    hitchShirts[p.side].add(p.shirt);
    const hit=westRoadHit(p.x,p.z);
    assert.ok(hit&&Math.abs(Math.abs(hit.cross)-2.65)<.05,"hitchhiker near inside shoulder edge");
    assert.ok(Math.abs(hit!.cross)<HIGHWAY_PERSON_SPECS.cyclist.offset,"hitchhiker closer to highway than cyclist");
    const road=westRoadPose(trafficDAt(p.arc));
    assert.equal(p.direction,p.side,"hitchhiker travels with the lane");
    assert.ok((Math.sin(p.yaw)*road.tx+Math.cos(p.yaw)*road.tz)*p.side<-.99,"hitchhiker faces approaching traffic");
    assert.ok(((forward!.x-p.x)*road.tx+(forward!.z-p.z)*road.tz)*p.side>0,"hitchhiker walks backward along right shoulder");
   }
   for(const car of rentalCars){
    const lane=trafficLanePose(p.arc,p.side);
    assert.equal(highwayPersonImpact(lane,car.width,car.length,[p],clock),null,"lane is safe "+p.id);
    const contact={...p,yaw:lane.yaw};
    assert.ok(highwayPersonImpact(contact,car.width,car.length,[p],clock),"real shoulder impact "+p.id);
   }
  }
 }
}
assert.equal(seen.size,HIGHWAY_PERSON_COUNT);
assert.equal(hitchShirts[1].size,10);assert.equal(hitchShirts[-1].size,10);
assert.equal(kinds.size,4);assert.equal(sides.size,2);
assert.equal(nearbyHighwayPeople(0,0,300,20).length,0);
for(const kind of HIGHWAY_PERSON_KINDS)for(const direction of [1,-1] as const)for(const collision of [false,true]){
 const pose=prepareHighwayPeoplePreview(kind,collision,direction),car=rentalCars[0],dt=1/60;
 const initial=nearbyHighwayPeople(pose.x,pose.z,0,90);
 assert.equal(initial[0]?.kind,kind);
 if(kind==="hitchhiker"){
  assert.equal(initial[0].side,direction);assert.equal(initial[0].direction,direction);
  assert.ok(Math.cos(initial[0].yaw-pose.yaw)>.99,"character faces the driver");
 }
 assert.deepEqual(nearbyHighwayPeople(pose.x,pose.z,300,90),initial);
 const hitch=nearbyHighwayPeople(pose.x,pose.z,0,300).find(q=>q.kind==="hitchhiker");
 assert.ok(hitch&&hitch.side===direction&&hitch.direction===direction,"mixed preview hitchhiker on driver right shoulder");
 const p={...pose};let hit=false,speed=0;
 for(let t=0;t<5;t+=dt){
  advanceHighwayPeoplePreview(dt,true);speed=Math.min(car.maxSpeed,speed+car.accel*dt);
  const next={...p,x:p.x-Math.sin(p.yaw)*speed*dt,z:p.z-Math.cos(p.yaw)*speed*dt};
  assert.ok(westHighwayDrive(next.x,next.z)&&westHighwayVehicleFootprint(next,car.width,car.length),"preview route drivable");
  const users=nearbyHighwayPeople(next.x,next.z,t,20);
  if(highwayPersonImpact(next,car.width,car.length,users,t)){hit=true;break;}
  Object.assign(p,next);
 }
 assert.equal(hit,collision,kind+" "+direction+" expected collision "+collision);
 assert.ok(highwayArrestMessage(kind).includes(kind==="walker"?"pedestrian":kind));
}
const p=nearbyHighwayPeople(...(()=>{const q=westRoadPose(4195);return [q.x,q.z,0,100] as const;})())[0];
assert.ok(p);
assert.ok(highwayPersonTransitionBlocked(p.x+1,p.z,p.x,p.z,0));
console.log("Highway people: "+HIGHWAY_PERSON_COUNT+" surveyed slots on both shoulders; all four kinds, full open highway, moving previews, actual contact, safe lanes and police booking verified.");
