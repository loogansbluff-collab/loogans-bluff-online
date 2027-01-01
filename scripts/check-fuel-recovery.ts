import assert from "node:assert/strict";
import {chooseFuelRecovery,fuelRecoveryTestPose,FUEL_RECOVERY_TEST_FUEL,FUEL_TOW_MESSAGE} from "../src/lib/fuelRecovery";
import {westFuelStations,westRoadPose,westFuelPumpNearby,westFuelSolid,westHighwayDrive,westFuelLocal,WEST_UNITS_PER_KM,WEST_ROADBLOCK_D} from "../src/lib/westHighway";
import {rentalCars,carWorld,onRentalLot} from "../src/lib/carRentals";
import {consumeRentalFuel,RENTAL_HIGHWAY_RANGE_KM} from "../src/lib/rentalFuel";
for(const car of rentalCars){
 const start=westRoadPose(900);
 const town=chooseFuelRecovery(start,car,()=>true);
 assert.equal(town.destination,"rentalLot");assert(onRentalLot(town.pose.x,town.pose.z));
 assert.deepEqual(town.pose,{x:car.x,z:car.z,yaw:car.yaw});
 assert.equal(chooseFuelRecovery({x:0,z:0},car,()=>true).destination,"rentalLot");
 for(const s of westFuelStations){
  const clear=(p:{x:number;z:number;yaw:number})=>westHighwayDrive(p.x,p.z)&&[-car.width/2,car.width/2].every(x=>[-car.length/2,car.length/2].every(z=>{const q=carWorld(p,x,z);return !westFuelSolid(q.x,q.z,.12);}));
  for(const d of [s.d-55,s.d+55]){
   const recovery=chooseFuelRecovery(westRoadPose(d),car,clear);
   assert.equal(recovery.destination,"station");assert.equal(recovery.name,s.name);
   assert.equal(westFuelPumpNearby(recovery.pose.x,recovery.pose.z)?.id,s.id);
   assert(clear(recovery.pose),s.name+" "+car.id);
   const fallback=chooseFuelRecovery(westRoadPose(d),car,p=>Math.hypot(p.x-recovery.pose.x,p.z-recovery.pose.z)>1&&clear(p));
   assert.equal(fallback.name,s.name);assert.equal(westFuelPumpNearby(fallback.pose.x,fallback.pose.z)?.id,s.id);
  }
 }
 assert.equal(chooseFuelRecovery(westRoadPose(WEST_ROADBLOCK_D),car,()=>true).name,westFuelStations[5].name);
 const range=RENTAL_HIGHWAY_RANGE_KM[car.id]*WEST_UNITS_PER_KM;
 assert.equal(consumeRentalFuel(FUEL_RECOVERY_TEST_FUEL,range*FUEL_RECOVERY_TEST_FUEL+.001,range),0);
}
for(let i=0;i<=westFuelStations.length;i++){
 const p=fuelRecoveryTestPose(i);assert(p,"test pose "+i);
 const recovery=chooseFuelRecovery(p,rentalCars[4],()=>true);
 assert.equal(recovery.name,i===0?"Car Rental":westFuelStations[i-1].name);
}
assert(FUEL_TOW_MESSAGE.includes("in the mail")&&FUEL_TOW_MESSAGE.includes("refueled"));
console.log("Fuel tow: town and every station, all five rental cars, pump alignment, nearest destination and natural zero-fuel test poses passed.");
