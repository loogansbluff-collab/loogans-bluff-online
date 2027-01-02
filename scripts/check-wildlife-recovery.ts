import assert from "node:assert/strict";
import {westFuelStations,westRecoveryStations,westFuelGaragePose,westFuelLocal,westRoadPose,westHighwayDrive,westFuelSolid,FUEL_GARAGE_LAYOUT,WEST_ROADBLOCK_D} from "../src/lib/westHighway";
import {chooseWildlifeRecovery,wildlifeRecoveryMessage,wildlifeRecoveryTestPose} from "../src/lib/wildlifeRecovery";
import {wildlifeContactProfile, setWildlifeBody,removeWildlifeBody,wildlifeVehicleContact,type WildlifeBody} from "../src/lib/wildlifeContact";
import {rentalCars,carWorld} from "../src/lib/carRentals";
import {isStreetBlocked} from "../src/lib/streetCollision";
const g=FUEL_GARAGE_LAYOUT;
for(const [i,s] of westFuelStations.entries()){
 const road=westRoadPose(s.d);
 assert.equal(westRecoveryStations(road.x,road.z)[0].id,s.id);
 for(const car of rentalCars){
  const clear=(p:ReturnType<typeof westFuelGaragePose>)=>westHighwayDrive(p.x,p.z)&&!isStreetBlocked(p.x,p.z,car.id)&&[-car.width/2,car.width/2].every(x=>[-car.length/2,car.length/2].every(z=>{const q=carWorld(p,x,z);return !westFuelSolid(q.x,q.z,.12);}));
  const recovered=chooseWildlifeRecovery(road,clear)!;
  assert.equal(recovered.station.id,s.id);
  const {a,b}=westFuelLocal(s,recovered.pose.x,recovered.pose.z);
  assert(Math.abs(a-g.bayCenter)<1e-6&&Math.abs(b-g.spawnDepth)<1e-6);
  assert(-Math.sin(recovered.pose.yaw)*s.nx-Math.cos(recovered.pose.yaw)*s.nz<-.999);
  const fallback=chooseWildlifeRecovery(road,p=>Math.hypot(p.x-recovered.pose.x,p.z-recovered.pose.z)>10&&clear(p));
  assert(fallback&&fallback.station.id===s.id);
  assert(Math.hypot(fallback.pose.x-recovered.pose.x,fallback.pose.z-recovered.pose.z)<40);
  assert.equal(chooseWildlifeRecovery(road,()=>false)?.station.id,s.id);
  const sideBay=chooseWildlifeRecovery(road,p=>Math.hypot(p.x-recovered.pose.x,p.z-recovered.pose.z)>1.9&&clear(p));
  assert(sideBay&&sideBay.station.id===s.id);
 }
 const test=wildlifeRecoveryTestPose(s);assert(test,s.name);
 assert.equal(westRecoveryStations(test.pose.x,test.pose.z)[0].id,s.id);
 console.log(s.name,"live patrol",test.crossingId,test.kind);
 const next=westFuelStations[i+1];if(next){
  const east=westRoadPose(s.d+(next.d-s.d)*.45),west=westRoadPose(s.d+(next.d-s.d)*.55);
  assert.equal(westRecoveryStations(east.x,east.z)[0].id,s.id);
  assert.equal(westRecoveryStations(west.x,west.z)[0].id,next.id);
 }
}
assert.equal(westRecoveryStations(...([westRoadPose(0).x,westRoadPose(0).z] as const))[0].id,westFuelStations[0].id);
const end=westRoadPose(WEST_ROADBLOCK_D);assert.equal(westRecoveryStations(end.x,end.z)[0].id,westFuelStations[5].id);
const beyondPurple=westRoadPose(westFuelStations[5].d+1000);
assert.equal(chooseWildlifeRecovery(beyondPurple,()=>false)?.station.id,"FUEL-06");
assert.equal(chooseWildlifeRecovery(beyondPurple,()=>true)?.station.id,"FUEL-06");
const purple=westFuelStations[5],moose=wildlifeRecoveryTestPose(purple,"moose",true);
assert(moose&&moose.kind==="moose"&&moose.pose.x<purple.x);
assert.equal(chooseWildlifeRecovery(moose.pose,()=>false)?.station.id,"FUEL-06");
console.log("Confirmed real moose patrol beyond Purple Moose",moose.crossingId);
for(const kind of Object.keys(wildlifeContactProfile) as WildlifeBody["kind"][]){
 const owner=Symbol(kind),body:WildlifeBody={x:0,z:0,y:0,yaw:0,kind};
 setWildlifeBody(owner,body);
 const car=rentalCars[4],contact=wildlifeVehicleContact({x:0,z:0,yaw:0},car.width,car.length,()=>0,car.height);
 assert.equal(contact?.kind,kind);
 assert(wildlifeRecoveryMessage(kind).toLowerCase().includes(kind));
 assert.equal(wildlifeVehicleContact({x:10,z:0,yaw:0},car.width,car.length,()=>0,car.height),null);
 removeWildlifeBody(owner);
}
assert.equal(new Set(Object.keys(wildlifeContactProfile).map(kind=>wildlifeRecoveryMessage(kind as WildlifeBody["kind"]))).size,9);
console.log("Nearest station in both directions, same-station-only fallback, all five cars and nine species passed.");

import {roadsideWildlifeRoute,FUEL_WILDLIFE_BUFFER} from "../src/lib/roadsideWildlife";
import {WEST_UNITS_PER_KM,westHighwayWater} from "../src/lib/westHighway";
let live=0,removed=0;
for(let id=0;id*WEST_UNITS_PER_KM+85<WEST_ROADBLOCK_D;id++){
 const d=id*WEST_UNITS_PER_KM+85,base=westRoadPose(d);
 const side=id%2===0?1:-1,nx=-base.tz,nz=base.tx;
 const oldPoints=Array.from({length:17},(_,i)=>{const u=i/16,offset=side*(19-38*u),along=Math.sin(u*Math.PI)*3;return {x:base.x+nx*offset+base.tx*along,z:base.z+nz*offset+base.tz*along};});
 const dry=!oldPoints.some(p=>westHighwayWater(p.x,p.z));
 const near=oldPoints.some(p=>westFuelStations.some(s=>Math.hypot(p.x-s.x,p.z-s.z)<FUEL_WILDLIFE_BUFFER+4));
 const route=roadsideWildlifeRoute(id);
 assert.equal(!!route,dry&&!near,"patrol "+id);
 if(route){live++;assert.deepEqual(route.points,oldPoints);}
 else if(dry&&near)removed++;
}
assert(removed>0&&live>500);
console.log("Roadside patrols retained:",live,"station-adjacent patrols removed:",removed);
