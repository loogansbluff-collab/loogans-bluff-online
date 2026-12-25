// Exterior-only north-town facilities. Parking lots join the north side of
// the cross street. A separate path links the marked air pads to the doors.
export const northFacilityLots = [
  {id:"hospital",x:-23,minX:-31,maxX:-15,minZ:-161,maxZ:-150.5,walkX:-23,vehicleX:-28,vehicleZ:-157.7,vehicleWidth:1.95,vehicleLength:4.4},
  {id:"factory",x:23,minX:15,maxX:31,minZ:-161,maxZ:-150.5,walkX:23,vehicleX:28,vehicleZ:-157.7,vehicleWidth:2.15,vehicleLength:4.7},
] as const;
export const facilityDrivewayZ={min:-150.5,max:-149.08};
export const facilityDrivewayHalf=2.5;
export function onNorthFacilityDrive(x:number,z:number){
  return northFacilityLots.some(l=>(x>=l.minX&&x<=l.maxX&&z>=l.minZ&&z<=l.maxZ)||
    (Math.abs(x-l.x)<=facilityDrivewayHalf&&z>=facilityDrivewayZ.min-.02&&z<=facilityDrivewayZ.max+.02));
}
export function northFacilityObstacle(x:number,z:number,margin=0){
  return northFacilityLots.some(l=>Math.abs(x-l.vehicleX)<l.vehicleWidth/2+margin&&Math.abs(z-l.vehicleZ)<l.vehicleLength/2+margin);
}
