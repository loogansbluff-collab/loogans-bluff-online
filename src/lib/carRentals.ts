import { townData,isVehicleRoad } from "@/data/town";
import { useGameStore } from "@/state/gameStore";
import { STREET_WIDTH, RING_EDGE_X } from "./streetDimensions";
import { WEST_EXIT_Z, WEST_BRIDGE_EAST_X, WEST_BRIDGE_WEST_X, WEST_FAR_TRAIL_END_X, nearCountryWestRoad, nearWestAirport, westBridgeRise, isOnWestBridgeDeck } from "./westWorld";
import { getEastBridgeDeckHeight, EAST_BRIDGE_Z, EAST_BRIDGE_EAST_X } from "./eastLake";
import { onMarinaDriveRamp,marinaRampSurfaceY } from "./marina";
import { onResortDriveSurface } from "./resortHighway";
import { onNorthFacilityDrive,northFacilityObstacle,onHospitalAccessRoad } from "./northFacilities";
import { bridgeSafeExit } from "./bridgePedestrian";
import { airportHighwayRestricted,airportHighwaySafeExit,onAirportFootpath } from "./airportFootpath";
import { townRoadSafeExits,townTrafficDepth } from "./streetLayout";
import { westHighwayDrive,westGroundHeight,westHighwayExit,westRoadHit,westHighwayWalk } from "./westHighway";

export const rentalLot = { minX:43, maxX:69, minZ:20, maxZ:44.5, entranceZ:39, officeX:56, officeZ:22.6 };
export const rentalCars = [
  { id:"CAR-01", name:"Economy Sedan", color:"#e9bd35", width:1.65, length:3.65, height:1.43, maxSpeed:13, accel:7.5, x:46.2, z:28, yaw:Math.PI },
  { id:"CAR-02", name:"Luxury Limousine", color:"#36b96a", width:1.77, length:5.2, height:1.52, maxSpeed:15, accel:7, x:51.0, z:28, yaw:Math.PI },
  { id:"CAR-03", name:"Luxury SUV", color:"#82cefa", width:1.83, length:4.22, height:1.83, maxSpeed:17, accel:9, x:55.8, z:28, yaw:Math.PI },
  { id:"CAR-04", name:"Sports Car", color:"#bd2637", width:1.73, length:3.76, height:1.14, maxSpeed:21, accel:12, x:60.6, z:28, yaw:Math.PI },
  { id:"CAR-05", name:"Supercar", color:"#fa7624", width:1.82, length:3.92, height:1.08, maxSpeed:140/3.6, accel:10, x:65.4, z:28, yaw:Math.PI },
] as const;
export type RentalCar = typeof rentalCars[number];
export type CarPose = {x:number;z:number;yaw:number};
const poses = new Map<string,CarPose>();
const doors = new Map<string,number>();
export function getCarPose(car: RentalCar): CarPose { return poses.get(car.id) ?? car; }
export function setCarPose(id:string,pose:CarPose) { poses.set(id,{...pose}); }
export function setRentalDoor(id:string,progress:number) { doors.set(id,progress); }
export function carLocal(pose:CarPose,x:number,z:number) {
  const dx=x-pose.x,dz=z-pose.z,c=Math.cos(pose.yaw),s=Math.sin(pose.yaw);
  return {x:c*dx-s*dz,z:s*dx+c*dz};
}
export function carWorld(pose:CarPose,x:number,z:number) {
  const c=Math.cos(pose.yaw),s=Math.sin(pose.yaw);
  return {x:pose.x+c*x+s*z,z:pose.z-s*x+c*z};
}
export function onRentalLot(x:number,z:number,pad=0) {
  const a=rentalLot;
  return (x>=a.minX-pad&&x<=a.maxX+pad&&z>=a.minZ-pad&&z<=a.maxZ+pad) ||
    (x>=37.55-pad&&x<=a.minX+pad&&Math.abs(z-a.entranceZ)<=2.1+pad);
}
export function rentalSolidsBlocked(x:number,z:number,margin=.3,ignoreId?:string) {
  if(northFacilityObstacle(x,z,margin))return true;
  // Office and roadside sign supports. Parking striping has no collision.
  if(Math.abs(x-rentalLot.officeX)<6+margin&&Math.abs(z-rentalLot.officeZ)<1.85+margin)return true;
  for(const sx of [45.4,51.4])if(Math.hypot(x-sx,z-43.7)<.22+margin)return true;
  for(const car of rentalCars) {
    if(car.id===ignoreId)continue;
    const p=carLocal(getCarPose(car),x,z);
    if(Math.abs(p.x)<car.width/2+margin&&Math.abs(p.z)<car.length/2+margin)return true;
  }
  return false;
}
export function tryBoardRental(x:number,z:number,dx:number,dz:number){
  if(useGameStore.getState().mode!=="street")return false;
  for(const car of rentalCars){
    const pose=getCarPose(car),p=carLocal(pose,x,z);
    // A parked highway rental can be boarded from its safe footpath exit.
    // Direct the walking input toward the car; do not require entering traffic.
    const roadside=townTrafficDepth(pose.x,pose.z)>.015&&townTrafficDepth(x,z)<=.015;
    if(roadside||(onAirportFootpath(x,z)&&airportHighwayRestricted(pose.x,pose.z))){
      const vx=pose.x-x,vz=pose.z-z,d=Math.hypot(vx,vz),speed=Math.hypot(dx,dz);
      if(d<(roadside?5:onHospitalAccessRoad(pose.x,pose.z)?8:6.5)&&speed>.002&&vx*dx+vz*dz>d*speed*.93){
        useGameStore.setState({mode:"drive",rentalCarId:car.id,selectedId:null,streetEntry:null,streetEntryYaw:null});return true;
      }
    }
    if(Math.abs(p.z+car.length*.10)>.85||p.x>0||-p.x<car.width/2+.09||-p.x>car.width/2+1.15)continue;
    const inward=Math.cos(pose.yaw)*dx-Math.sin(pose.yaw)*dz;
    if(inward<=.002||(doors.get(car.id)??0)<.55)continue;
    useGameStore.setState({mode:"drive",rentalCarId:car.id,selectedId:null,streetEntry:null,streetEntryYaw:null});
    return true;
  }
  return false;
}
const roads = townData.roads.filter(isVehicleRoad).map(r=>{
  const [x,,originalZ]=r.position,[w,,d]=r.size;
  const alongX=w>d,z=r.id==="LB-ROAD-NS-001"?-3.5:originalZ;
  const width=alongX?w:STREET_WIDTH,depth=alongX?STREET_WIDTH:r.id==="LB-ROAD-NS-001"?85:d;
  return {minX:r.id==="LB-ROAD-EW-001"?-34:x-width/2,maxX:x+width/2,minZ:z-depth/2,maxZ:z+depth/2};
});
export function onDriveSurface(x:number,z:number){
  if(westHighwayDrive(x,z))return true;
  if(onRentalLot(x,z,.15)||onResortDriveSurface(x,z)||onMarinaDriveRamp(x,z)||onNorthFacilityDrive(x,z))return true;
  if(roads.some(r=>x>=r.minX-.13&&x<=r.maxX+.13&&z>=r.minZ-.13&&z<=r.maxZ+.13))return true;
  if(x<=-34&&x>=WEST_FAR_TRAIL_END_X-.3&&Math.abs(z-WEST_EXIT_Z)<=((x<=WEST_BRIDGE_EAST_X+.35&&x>=WEST_BRIDGE_WEST_X-.35)?1.10:1.70))return true;
  if(nearCountryWestRoad(x,z,-.42)||nearWestAirport(x,z,.12))return true;
  if(x>=RING_EDGE_X-.3&&x<=EAST_BRIDGE_EAST_X+.2&&Math.abs(z-EAST_BRIDGE_Z)<=1.05)return true;
  return false;
}
export function carGroundHeight(x:number,z:number){
  const ramp=marinaRampSurfaceY(x,z);if(ramp!==null)return ramp;
  return westGroundHeight(x,z)+(isOnWestBridgeDeck(x,z)?westBridgeRise(x):0)+getEastBridgeDeckHeight(x,z)+.065;
}
export function exitCandidates(car:RentalCar,pose:CarPose) {
  const highway=westRoadHit(pose.x,pose.z);
  if(highway&&highway.distance>2.6&&highway.distance<=5.2){
    // Parked on the shoulder: choose an actual walkable point clear of the
    // parked vehicle rather than always spawning at the old fixed footpath.
    const candidates=[[-car.width/2-.65,0],[car.width/2+.65,0],[0,car.length/2+.8],[0,-car.length/2-.8]]
      .map(([x,z])=>carWorld(pose,x,z)).filter(q=>westHighwayWalk(q.x,q.z));
    return candidates.sort((a,b)=>(westRoadHit(b.x,b.z)?.distance??0)-(westRoadHit(a.x,a.z)?.distance??0));
  }
  const safe=westHighwayExit(pose.x,pose.z)??bridgeSafeExit(pose.x,pose.z)??airportHighwaySafeExit(pose.x,pose.z);
  if(safe)return [safe];
  const sidewalk=townRoadSafeExits(pose.x,pose.z);
  if(sidewalk.length)return sidewalk;
  return [
    [-car.width/2-1.0,-car.length*.10],[car.width/2+1.0,-car.length*.10],
    [-car.width/2-.75,car.length*.33],[car.width/2+.75,car.length*.33],
    [0,car.length/2+1.3],[0,-car.length/2-1.3],
  ].map(([x,z])=>carWorld(pose,x,z));
}

