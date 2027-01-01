import assert from "node:assert/strict";
import * as h from "../src/lib/westHighway";
import * as fuel from "../src/lib/rentalFuel";
const s=h.westFuelStations[0];
for(const station of h.westFuelStations){
const at=(a:number,b:number)=>h.westFuelPoint(station,a,b);
function check(a:number,b:number){const p=at(a,b);assert(h.westHighwayDrive(p.x,p.z),`drive ${a},${b}`);assert(!h.westHighwaySignBlocked(p.x,p.z),`collision ${a},${b}`);assert(!h.westHighwayWater(p.x,p.z));}
for(const a of [-14,14])for(let b=0;b<=13;b+=.25)check(a,b);
for(let a=-14;a<=14;a+=.25)for(const b of [13,20])check(a,b);
for(const a of [-4,4])for(const b of [13.7,19.3]){const p=at(a,b);assert(h.westFuelPumpNearby(p.x,p.z));check(a,b);}
for(const a of [-4,4]){const p=at(a,16.5);assert(h.westHighwaySignBlocked(p.x,p.z));}
const p=at(0,28);assert(h.westHighwaySignBlocked(p.x,p.z));assert(!h.westHighwayTreeClear(p.x,p.z));
const sign=at(0,-7.8);assert(h.westHighwaySignBlocked(sign.x,sign.z));
}
assert.deepEqual(h.westFuelSignLines(s,true),["CHECK YOUR FUEL","NEXT FUEL STATION","124 KM"]);
assert.deepEqual(h.westFuelSignLines(s,false),["CHECK YOUR FUEL","HIGHWAY START / TOWN","110 KM"]);
assert.equal(h.westFuelStations.length,6);
assert.equal(h.westPlannedFuelStations.length,6);
const shortest=Math.min(...Object.values(fuel.RENTAL_HIGHWAY_RANGE_KM));
const maxSafeLeg=shortest*.82;
let previous=0;
for(const station of h.westPlannedFuelStations){
 const gap=station.km-previous;assert(gap>0&&gap<maxSafeLeg,station.name);
 assert(h.westLots.every(l=>Math.abs(l.d-station.d)>=48));
 const points=[...[-23,0,23].flatMap(a=>[1.5,10,20,33].map(b=>h.westFuelPoint(station,a,b))),h.westFuelPoint(station,0,-8)];
 assert(points.every(q=>!h.westHighwayWater(q.x,q.z)),station.name);
 const heights=points.map(q=>h.westTerrainSurface(q.x,q.z));assert(Math.max(...heights)-Math.min(...heights)<=2.1,station.name);
 const spot=h.westFuelPoint(station,0,20);assert(h.westFuelSurface(spot.x,spot.z));
 for(const west of [true,false]){const i=h.westFuelStations.indexOf(station),next=h.westFuelStations[i+(west?1:-1)];if(next)assert.deepEqual(h.westFuelSignLines(station,west),["CHECK YOUR FUEL","NEXT FUEL STATION",Math.round(Math.abs(next.km-station.km))+" KM"]);}
 previous=station.km;
}
assert(2*(h.WEST_FUEL_FINAL_END_KM-previous)<maxSafeLeg);
assert(2*(h.WEST_FUEL_OPEN_END_KM-previous)<maxSafeLeg);
console.table(h.westPlannedFuelStations.map((q,i)=>({name:q.name,km:q.km.toFixed(2),gap:(q.km-(h.westPlannedFuelStations[i-1]?.km??0)).toFixed(2)})));
console.log("Open end",h.WEST_FUEL_OPEN_END_KM.toFixed(2),"final end",h.WEST_FUEL_FINAL_END_KM.toFixed(2));
for(const range of Object.values(fuel.RENTAL_HIGHWAY_RANGE_KM)){const budget=range*h.WEST_UNITS_PER_KM;assert.equal(fuel.consumeRentalFuel(1,budget,budget),0);}
let f=fuel.consumeRentalFuel(1,s.km*h.WEST_UNITS_PER_KM,160*h.WEST_UNITS_PER_KM);assert(f>.28&&f<.33);
for(let i=0;i<120;i++)f=fuel.refillRentalFuel(f,1/60,true,true,false);assert.equal(f,1);
assert.equal(fuel.refillRentalFuel(.25,1,false,true,false),.25);assert.equal(fuel.refillRentalFuel(.25,1,true,false,false),.25);assert.equal(fuel.refillRentalFuel(.25,1,true,true,true),.25);
fuel.setRentalFuel("CAR-05",.2);assert.equal(fuel.getRentalFuel("CAR-05"),.2);fuel.resetRentalFuel("CAR-05");assert.equal(fuel.getRentalFuel("CAR-05"),1);
console.log("Fuel station driveways, forecourt, pump zones, obstacles, signs and fuel accounting verified at km",s.km.toFixed(2));
