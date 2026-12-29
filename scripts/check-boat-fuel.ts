import assert from "node:assert/strict";
import {BOAT_FUEL_SECONDS,boatFuelRemaining,boatFuelTime,boatFuelWarning} from "../src/lib/boatFuel";
const start=123456;
assert.equal(BOAT_FUEL_SECONDS,300);
for(const [elapsed,remaining,warning,display] of [[0,300,"normal","5:00"],[239000,61,"normal","1:01"],[240000,60,"low","1:00"],[284000,16,"low","0:16"],[285000,15,"critical","0:15"],[299999,0.001,"critical","0:01"],[300000,0,"empty","0:00"],[400000,0,"empty","0:00"]] as const){
  const fuel=boatFuelRemaining(start,start+elapsed);
  assert.ok(Math.abs(fuel-remaining)<0.000001);
  assert.equal(boatFuelTime(fuel),display);
  assert.equal(boatFuelWarning(fuel),warning);
}
assert.equal(boatFuelRemaining(start,start-1000),300);
console.log("Boat fuel duration, warnings, display and timeout passed.");
