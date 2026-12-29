import assert from "node:assert/strict";
import {boatCollision,canNavigateBoat,boatExit} from "../src/lib/boatNavigation";
import {marinaBerths,marinaPier,motorboats,onMarinaSurface} from "../src/lib/marina";
import {scenicVesselFootprints} from "../src/lib/ocean";

for(const boat of motorboats){
  assert.notEqual(boatCollision(boat,boat.id),"watercraft","own berth must not cause crash");
  for(const other of marinaBerths.filter(b=>b.id!==boat.id)){
    assert.equal(boatCollision(other,boat.id),"watercraft","every other moored vessel");
    assert.equal(canNavigateBoat(other,boat.id,0),false);
  }
  for(const other of scenicVesselFootprints){
    assert.equal(boatCollision(other,boat.id),"watercraft","every scenic vessel");
    assert.equal(boatCollision({...other,yaw:other.yaw+Math.PI/2},boat.id),"watercraft","side impact");
    assert.equal(canNavigateBoat(other,boat.id,0),false);
  }
  assert.equal(boatCollision({x:marinaPier.x,z:215,yaw:0},boat.id),"obstacle","pier is not a vessel");
  assert.equal(boatCollision({x:480,z:400,yaw:0},boat.id),null,"open water");
  const dock=boatExit(boat);
  assert.equal(onMarinaSurface(dock.x,dock.z),true,"recovery is on the dock");
}
console.log("Both rentals: all moored/scenic craft, side impacts, dock, open water and recovery verified.");
