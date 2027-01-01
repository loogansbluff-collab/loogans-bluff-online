import assert from "node:assert/strict";
import * as h from "../src/lib/westHighway";
import * as fuel from "../src/lib/rentalFuel";
const s=h.westFuelStations[0],at=(a:number,b:number)=>h.westFuelPoint(s,a,b);
function check(a:number,b:number){const p=at(a,b);assert(h.westHighwayDrive(p.x,p.z),`drive ${a},${b}`);assert(!h.westHighwaySignBlocked(p.x,p.z),`collision ${a},${b}`);assert(!h.westHighwayWater(p.x,p.z));}
for(const a of [-14,14])for(let b=0;b<=13;b+=.25)check(a,b);
for(let a=-14;a<=14;a+=.25)for(const b of [13,20])check(a,b);
for(const a of [-4,4])for(const b of [13.7,19.3]){const p=at(a,b);assert(h.westFuelPumpNearby(p.x,p.z));check(a,b);}
for(const a of [-4,4]){const p=at(a,16.5);assert(h.westHighwaySignBlocked(p.x,p.z));}
const p=at(0,28);assert(h.westHighwaySignBlocked(p.x,p.z));assert(!h.westHighwayTreeClear(p.x,p.z));
const sign=at(0,-7.8);assert(h.westHighwaySignBlocked(sign.x,sign.z));
assert(h.westFuelSignLines(s,true)[2].includes("COMING"));assert(h.westFuelSignLines(s,false)[2].endsWith("KM"));
for(const range of Object.values(fuel.RENTAL_HIGHWAY_RANGE_KM)){const budget=range*h.WEST_UNITS_PER_KM;assert.equal(fuel.consumeRentalFuel(1,budget,budget),0);}
let f=fuel.consumeRentalFuel(1,s.km*h.WEST_UNITS_PER_KM,160*h.WEST_UNITS_PER_KM);assert(f>.28&&f<.33);
for(let i=0;i<120;i++)f=fuel.refillRentalFuel(f,1/60,true,true,false);assert.equal(f,1);
assert.equal(fuel.refillRentalFuel(.25,1,false,true,false),.25);assert.equal(fuel.refillRentalFuel(.25,1,true,false,false),.25);assert.equal(fuel.refillRentalFuel(.25,1,true,true,true),.25);
fuel.setRentalFuel("CAR-05",.2);assert.equal(fuel.getRentalFuel("CAR-05"),.2);fuel.resetRentalFuel("CAR-05");assert.equal(fuel.getRentalFuel("CAR-05"),1);
console.log("Fuel station driveways, forecourt, pump zones, obstacles, signs and fuel accounting verified at km",s.km.toFixed(2));
