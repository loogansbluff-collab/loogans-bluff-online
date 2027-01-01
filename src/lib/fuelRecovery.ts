import {WEST_HIGHWAY_START_X,WEST_UNITS_PER_KM,westHighwayKilometre,westRecoveryStations,westFuelPoint,westRoadPose,westHighwayDrive,westFuelSolid,westFuelStations} from "./westHighway";
import type {CarPose,RentalCar} from "./carRentals";

export const FUEL_TOW_MESSAGE="Next time, watch your fuel gauge. Your towing bill will be in the mail. You've been refueled.";
export function chooseFuelRecovery(point:{x:number;z:number},car:RentalCar,clear:(pose:CarPose)=>boolean){
 const lot={pose:{x:car.x,z:car.z,yaw:car.yaw},name:"Car Rental",destination:"rentalLot" as const};
 if(point.x>WEST_HIGHWAY_START_X)return lot;
 const station=westRecoveryStations(point.x,point.z)[0];
 if(!station)return lot;
 const km=westHighwayKilometre(point.x,point.z);
 const start=westRoadPose(0);
 // Include the short town connection between the highway and rental lot.
 const townKm=km+Math.hypot(car.x-start.x,car.z-start.z)/WEST_UNITS_PER_KM;
 if(townKm<=Math.abs(station.km-km))return lot;
 // The same two pumps and tested fore/aft fuel zones, parallel to the canopy.
 // Prefer the in-lane side of pump one with the car pointing towards pump two.
 const yaw=Math.atan2(-station.tx,-station.tz);
 const poses=[[-4,13.7],[4,13.7],[-4,19.3],[4,19.3]].map(([a,b])=>({...westFuelPoint(station,a,b),yaw}));
 return {pose:poses.find(clear)??poses[0],name:station.name,destination:"station" as const};
}
// Start with a tiny positive fuel amount and let normal driving consume it.
export const FUEL_RECOVERY_TEST_FUEL=.00008;
export function fuelRecoveryTestPose(stationNumber:number){
 const station=westFuelStations[stationNumber-1];
 const d=station?station.d+55:900;
 const r=westRoadPose(d);
 const pose={x:r.x-r.tz*.97,z:r.z+r.tx*.97,yaw:Math.atan2(-r.tx,-r.tz)};
 return westHighwayDrive(pose.x,pose.z)&&!westFuelSolid(pose.x,pose.z,1)?pose:null;
}
