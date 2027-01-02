import assert from "node:assert/strict";
import {HIGHWAY_PERSON_COUNT,HIGHWAY_PERSON_GAP,HIGHWAY_PERSON_KINDS,HIGHWAY_PERSON_SPECS,HIGHWAY_ARREST_ROOM,nearbyHighwayPeople,highwayPersonOnShoulder,highwayPersonImpact,highwayPersonTransitionBlocked,highwayArrestMessage,stoppedBesideHitchhiker,nearbyHitchWarnings,hitchWarningSigns,HITCH_SIGN_GAP,prepareHighwayPeoplePreview,advanceHighwayPeoplePreview} from "../src/lib/westHighwayPeople";
import {westRoadPose,westRoadHit,westLotSurface,westFuelSurface,westHighwayDrive,westHighwayVehicleFootprint,WEST_ROADBLOCK_D,WEST_UNITS_PER_KM,westLots,WEST_OPEN_LOTS} from "../src/lib/westHighway";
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
    for(const car of rentalCars){
     const cross=p.side*4.10,park={x:road.x-road.tz*cross,z:road.z+road.tx*cross,yaw:Math.atan2(-road.tx*p.side,-road.tz*p.side)};
     assert.equal(stoppedBesideHitchhiker(park,car.length,0,[p])?.id,p.id,"instant arrest at full stop");
     assert.equal(stoppedBesideHitchhiker(park,car.length,.2,[p]),null,"rolling car not arrested");
     assert.equal(stoppedBesideHitchhiker({...park,x:park.x+road.tx*12,z:park.z+road.tz*12},car.length,0,[p]),null,"distant stop safe");
     assert.equal(stoppedBesideHitchhiker(trafficLanePose(p.arc,p.side),car.length,0,[p])?.id,p.id,"stopped alongside from lane triggers arrest");
     assert.equal(stoppedBesideHitchhiker(trafficLanePose(p.arc,p.side),car.length,.12,[p])?.id,p.id,"dashboard zero-speed tolerance");
     assert.equal(stoppedBesideHitchhiker(trafficLanePose(p.arc,p.side),car.length,.3,[p]),null,"still moving in lane");
     assert.equal(stoppedBesideHitchhiker(trafficLanePose(p.arc,p.side===1?-1:1),car.length,0,[p]),null,"opposite lane safe");
     assert.equal(stoppedBesideHitchhiker({...park,x:road.x+road.tz*cross,z:road.z-road.tx*cross},car.length,0,[p]),null,"opposite shoulder is safe");
     assert.equal(stoppedBesideHitchhiker(park,car.length,0,[{...p,kind:"walker"}]),null,"ordinary pedestrian stop safe");
    }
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
const lotArcs=westLots.slice(0,WEST_OPEN_LOTS).map(l=>trafficArcAt(l.d));
assert.ok(hitchWarningSigns.length>=100&&hitchWarningSigns.length<=106,"about one warning each 15 km in each direction");
for(const sign of hitchWarningSigns){
 const hit=westRoadHit(sign.x,sign.z)!;
 assert.ok(hit.cross*sign.side>6.9,"sign off shoulder");
 assert.ok(!westLotSurface(sign.x,sign.z)&&!westFuelSurface(sign.x,sign.z),"sign clear of driveways");
 assert.ok(lotArcs.every(a=>Math.abs(a-sign.arc)>=.46*WEST_UNITS_PER_KM),"clear of residential entrances on both sides");
 assert.ok((Math.sin(sign.yaw)*hit.tx+Math.cos(sign.yaw)*hit.tz)*sign.side<-.99,"warning faces driver");
 const local=nearbyHitchWarnings(sign.x,520);
 assert.ok(local.length<=3,"no repetitive dense signage");
 assert.deepEqual(local.find(s=>s.id===sign.id),sign,"stationary sign loaded nearby");
}
for(const side of [1,-1]){
 const signs=hitchWarningSigns.filter(s=>s.side===side).sort((a,b)=>a.arc-b.arc);
 assert.ok(signs[0].arc<HITCH_SIGN_GAP&&arcEnd-signs.at(-1)!.arc<HITCH_SIGN_GAP,"end coverage");
 for(let i=1;i<signs.length;i++){
  const gap=(signs[i].arc-signs[i-1].arc)/WEST_UNITS_PER_KM;
  assert.ok(gap>=13&&gap<=17,"about 15 km, adjusted to clear residences");
 }
}
const firstWest=hitchWarningSigns.find(s=>s.side===1)!;
assert.ok(firstWest.x<-648&&firstWest.arc<lotArcs[0],"first warning beyond airport but before first residence");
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
for(const direction of [1,-1] as const){
 const pose=prepareHighwayPeoplePreview("hitchhiker",false,direction,true),car=rentalCars[0];
 const initial=nearbyHighwayPeople(pose.x,pose.z,0,90),sign=nearbyHitchWarnings(pose.x)[0];
 assert.ok(sign&&sign.side===direction&&direction*(initial[0].arc-sign.arc)>0,"preview sign before hitchhiker");
 assert.equal(stoppedBesideHitchhiker(pose,car.length,0,initial),null,"no arrest at spawn");
 const hitch=initial[0],road=westRoadPose(trafficDAt(hitch.arc)),cross=4.10*direction;
 const park={x:road.x-road.tz*cross,z:road.z+road.tx*cross,yaw:pose.yaw};
 assert.ok(westHighwayVehicleFootprint(park,car.width,car.length));
 assert.equal(highwayPersonImpact(park,car.width,car.length,initial,0),null,"pickup without physical collision");
 assert.equal(stoppedBesideHitchhiker(park,car.length,0,initial)?.id,hitch.id);
}
// Approach and release W or hold Space with the actual acceleration/braking
// rates; confirm a moving hitchhiker triggers at dashboard zero, not on passing.
for(const direction of [1,-1] as const)for(const brakeRate of [30,31,27]){
 const pose=prepareHighwayPeoplePreview("hitchhiker",false,direction,true),car=rentalCars[0];
 const p={...pose};let speed=0,braking=false,arrested=false;
 const dt=1/60;
 for(let t=0;t<8;t+=dt){
  const users=nearbyHighwayPeople(p.x,p.z,t,80),h=users.find(q=>q.kind==="hitchhiker")!;
  const gap=(h.x-p.x)*-Math.sin(p.yaw)+(h.z-p.z)*-Math.cos(p.yaw);
  if(gap<5.5)braking=true;
  advanceHighwayPeoplePreview(dt,!braking);
  speed=braking?Math.max(0,speed-brakeRate*dt):Math.min(car.maxSpeed,speed+car.accel*dt);
  p.x-=Math.sin(p.yaw)*speed*dt;p.z-=Math.cos(p.yaw)*speed*dt;
  assert.ok(westHighwayDrive(p.x,p.z),"pickup test route drivable");
  const current=nearbyHighwayPeople(p.x,p.z,t,15);
  assert.equal(highwayPersonImpact(p,car.width,car.length,current,t),null,"pickup test does not hit hitchhiker");
  if(braking&&stoppedBesideHitchhiker(p,car.length,speed,current)){arrested=true;break;}
 }
 assert.ok(arrested,"natural braking pickup "+direction+" rate "+brakeRate);
}
const p=nearbyHighwayPeople(...(()=>{const q=westRoadPose(4195);return [q.x,q.z,0,100] as const;})())[0];
assert.ok(p);
assert.ok(highwayPersonTransitionBlocked(p.x+1,p.z,p.x,p.z,0));
console.log("Highway people: "+HIGHWAY_PERSON_COUNT+" surveyed slots on both shoulders; all four kinds, full open highway, moving previews, actual contact, safe lanes, stationary warnings, instant pickup arrest and police booking verified.");
