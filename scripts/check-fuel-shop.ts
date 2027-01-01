import assert from "node:assert/strict";
import {westFuelStations,westPlannedFuelStations,westFuelPoint,westHighwayWalk,westHighwaySignBlocked} from "../src/lib/westHighway";
import {fuelShopId,fuelShopStation,fuelStationEntryAt,fuelStationExitPose,FUEL_SHOP_ROOM,nextFuelDoorJoke} from "../src/lib/fuelStationDoors";
import {fuelShopBlocked,fuelShopFixtures} from "../src/lib/fuelShopLayout";
const s=westFuelStations[0];
assert.equal(fuelShopStation(fuelShopId(s)),s);
assert.equal(fuelShopStation(fuelShopId(westPlannedFuelStations[1])),undefined);
const from=westFuelPoint(s,0,24),to=westFuelPoint(s,0,24.3);
assert.equal(fuelStationEntryAt(from.x,from.z,to.x-from.x,to.z-from.z),s);
assert.equal(fuelStationEntryAt(to.x,to.z,from.x-to.x,from.z-to.z),undefined);
const off=westFuelPoint(s,1.4,24),offTo=westFuelPoint(s,1.4,24.3);
assert.equal(fuelStationEntryAt(off.x,off.z,offTo.x-off.x,offTo.z-off.z),undefined);
for(let b=21.5;b<24.35;b+=.05){const q=westFuelPoint(s,0,b);assert(westHighwayWalk(q.x,q.z));assert(!westHighwaySignBlocked(q.x,q.z));}
const exit=fuelStationExitPose(s)!;assert(exit&&westHighwayWalk(exit.x,exit.z)&&!westHighwaySignBlocked(exit.x,exit.z));
for(const f of fuelShopFixtures){assert(fuelShopBlocked(f.p[0],f.p[2]));assert(Math.abs(f.p[0])+f.s[0]/2<FUEL_SHOP_ROOM.halfWidth);assert(Math.abs(f.p[2])+f.s[2]/2<FUEL_SHOP_ROOM.halfDepth);}
for(let z=-2.8;z<=2.9;z+=.1)assert(!fuelShopBlocked(0,z),"clear central aisle and entrance");
for(const x of [-7,-4,-2,2,4,7])assert(!fuelShopBlocked(x,2.7),"clear front walking aisle");
for(const kind of ["entrance","exit"] as const){const seen=new Set();for(let i=0;i<3;i++)seen.add(nextFuelDoorJoke(kind).join(" "));assert.equal(seen.size,3);}
console.log("Sammy's entry, return, locked future station doors, fixture collision and door jokes passed.");
