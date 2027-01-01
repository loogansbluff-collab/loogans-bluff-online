import assert from "node:assert/strict";
import {westFuelStations,westPlannedFuelStations,westFuelPoint,westFuelLocal,westFuelSolid,westHighwayWalk,westHighwaySignBlocked} from "../src/lib/westHighway";
import {fuelShopId,fuelShopStation,fuelStationEntryAt,fuelStationExitPose,FUEL_SHOP_ROOM,nextFuelDoorJoke,fuelStationDoorEye,fuelStationDoorOpen,FUEL_SHOP_EXIT_OFFSETS,FUEL_SHOP_DOOR} from "../src/lib/fuelStationDoors";
import {fuelShopBlocked,fuelShopFixtures} from "../src/lib/fuelShopLayout";
assert.equal(westFuelStations.length,6);
for(const s of westFuelStations){
assert.equal(fuelShopStation(fuelShopId(s)),s);
assert.equal(fuelShopStation("FUEL-07-SHOP"),undefined);
const from=westFuelPoint(s,0,24),to=westFuelPoint(s,0,24.3);
assert.equal(fuelStationEntryAt(from.x,from.z,to.x-from.x,to.z-from.z),s);
assert.equal(fuelStationEntryAt(to.x,to.z,from.x-to.x,from.z-to.z),undefined);
const off=westFuelPoint(s,1.4,24),offTo=westFuelPoint(s,1.4,24.3);
assert.equal(fuelStationEntryAt(off.x,off.z,offTo.x-off.x,offTo.z-off.z),undefined);
for(let b=21.5;b<24.35;b+=.05){const q=westFuelPoint(s,0,b);assert(westHighwayWalk(q.x,q.z));assert(!westHighwaySignBlocked(q.x,q.z));}
const exit=fuelStationExitPose(s)!;assert(exit&&westHighwayWalk(exit.x,exit.z)&&!westHighwaySignBlocked(exit.x,exit.z));
for(const [a,b] of FUEL_SHOP_EXIT_OFFSETS){
 assert(!fuelStationDoorOpen(a,b),"exit outside door activation");
 assert(FUEL_SHOP_DOOR.b-b>5.4+.5,"full chase camera clearance from facade");
 const q=westFuelPoint(s,a,b);
 assert(westHighwayWalk(q.x,q.z)&&!westFuelSolid(q.x,q.z,.38));
 for(let boom=0;boom<=5.4;boom+=.45){
  const point=westFuelPoint(s,a,b+boom);
  assert(!westFuelSolid(point.x,point.z,.24),"clear rear view");
 }
 assert(!fuelStationDoorEye(q.x,q.z,s.nx,s.nz),"no automatic doorway view at exit");
}
const backup=fuelStationExitPose(s,(x,z)=>Math.hypot(x-exit.x,z-exit.z)<.5)!;
assert(backup&&Math.hypot(backup.x-exit.x,backup.z-exit.z)>.5);
assert(Math.abs(westFuelLocal(s,exit.x,exit.z).b-18)<.001);
assert(-Math.sin(exit.yaw)*s.nx-Math.cos(exit.yaw)*s.nz<-.99,"exit facing away");
for(const f of fuelShopFixtures){assert(fuelShopBlocked(f.p[0],f.p[2]));assert(Math.abs(f.p[0])+f.s[0]/2<FUEL_SHOP_ROOM.halfWidth);assert(Math.abs(f.p[2])+f.s[2]/2<FUEL_SHOP_ROOM.halfDepth);}
for(let z=-2.8;z<=2.9;z+=.1)assert(!fuelShopBlocked(0,z),"clear central aisle and entrance");
for(const x of [-7,-4,-2,2,4,7])assert(!fuelShopBlocked(x,2.7),"clear front walking aisle");
for(const kind of ["entrance","exit"] as const){const seen=new Set();for(let i=0;i<3;i++)seen.add(nextFuelDoorJoke(kind,s.id).join(" "));assert.equal(seen.size,3);}
}
console.log("All six station entrances, safe exits, fixture collision and door jokes passed.");

// Gauge displays depletion as soon as there is real consumption; tank math remains untouched.
import {formatFuelPercent} from "../src/lib/fuelDisplay";
assert.equal(formatFuelPercent(1),"100%");
assert.equal(formatFuelPercent(.99999),"99.9%");
assert.equal(formatFuelPercent(.998),"99.8%");
assert.equal(formatFuelPercent(.00001),"0.1%");
assert.equal(formatFuelPercent(0),"0.0%");
import {fuelShopCollectibles,fuelShopSource} from "../src/data/fuelShopCollectibles";
import {inventoryItemBySource,pointsForRarity,INVENTORY_CATALOG} from "../src/lib/playerInventory";
import {Vector3,Ray} from "three";
import {fuelShopTargetBounds,fuelShopAimBlockers,aimedFuelShopTarget} from "../src/lib/fuelShopAim";
import {inventoryToolMatches} from "../src/lib/playerInventory";
assert.equal(INVENTORY_CATALOG.length,588);
assert.equal(fuelShopCollectibles.length,18);
assert.equal(new Set(fuelShopCollectibles.map(t=>t.name)).size,18);
for(const s of westFuelStations){
const targets=fuelShopCollectibles.filter(t=>t.stationId===s.id);
assert.equal(targets.length,3);
assert.equal(new Set(targets.map(t=>t.character)).size,3);
const bounds=targets.map(fuelShopTargetBounds),blockers=fuelShopAimBlockers(),hit=new Vector3();
for(const [i,t] of targets.entries()){
 const [x,y,z]=t.position,[w,h,d]=t.size;
 for(const offset of [-.35,0,.35]){
  const eye=new Vector3(x+offset,1.7,z+1.4),center=new Vector3(x,y+h*.5,z);
  assert(!fuelShopBlocked(eye.x,eye.z),t.name+" reachable from customer aisle");
  const ray=new Ray(eye,center.clone().sub(eye).normalize());
  assert.equal(aimedFuelShopTarget(ray,bounds,blockers,hit),i,t.name+" unobstructed at offset "+offset);
 }
 const item=inventoryItemBySource(fuelShopSource(t.stationId,t.character))!;
 assert(item&&pointsForRarity(item.rarity)===10);
 assert(inventoryToolMatches(item,t.character,t.toolSide));
 assert(!inventoryToolMatches(item,t.character,t.toolSide===1?-1:1));
}
if(s.id==="FUEL-01"){
const cup=targets[1];
for(const aimOffset of [-.17,.17]){
 const eye=new Vector3(5.4,1.7,2.7),target=new Vector3(cup.position[0]+aimOffset,cup.position[1]+.20,cup.position[2]);
 assert.equal(aimedFuelShopTarget(new Ray(eye,target.sub(eye).normalize()),bounds,blockers,hit),1,"coffee edge aim");
}
}
const approach=westFuelPoint(s,0,22.7),side=westFuelPoint(s,2,22.7),far=westFuelPoint(s,0,21.5);
assert(fuelStationDoorEye(approach.x,approach.z,s.nx,s.nz));
assert(!fuelStationDoorEye(approach.x,approach.z,s.tx,s.tz),"parallel walking");
assert(!fuelStationDoorEye(approach.x,approach.z,-s.nx,-s.nz),"leaving");
assert(!fuelStationDoorEye(side.x,side.z,s.nx,s.nz),"off-centre");
assert(!fuelStationDoorEye(far.x,far.z,s.nx,s.nz),"outside deliberate approach");
const reading=westFuelPoint(s,0,21.8);
assert(fuelStationDoorOpen(0,21.8)&&fuelStationDoorEye(reading.x,reading.z,s.nx,s.nz),"read as soon as player turns toward the open doorway");
assert(!fuelStationDoorEye(reading.x,reading.z,s.tx,s.tz),"walk past with full body");
assert(!fuelStationEntryAt(reading.x,reading.z,s.nx*.1,s.nz*.1),"reading area does not enter interior");
}
console.log("Fuel gauge, collectible aiming and correct tools, doorway approach and pass-by checks passed.");
