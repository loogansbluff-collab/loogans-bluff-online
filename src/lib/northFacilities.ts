// Remote civic and industrial campuses: one shared road survey for mesh,
// driving, walking, and scenery clearance.
import { CatmullRomCurve3, Vector3 } from "three";
export const northFacilityLots = [
  {id:"hospital",x:-220,minX:-256,maxX:-184,minZ:-258,maxZ:-217,doorZ:-266.0,vehicleX:-198,vehicleZ:-253.8,vehicleWidth:1.95,vehicleLength:4.4},
  {id:"factory",x:120,minX:100,maxX:140,minZ:-275,maxZ:-249,doorZ:-279.0,vehicleX:110,vehicleZ:-271.5,vehicleWidth:2.15,vehicleLength:4.7},
] as const;
export const hospitalJunction={x:-149,z:-39};
const hospitalLot=northFacilityLots[0];
// Roof markings are deliberately separate from the public flight landing list.
// West half is the active emergency pad; east half is an independent parked
// ambulance bay, leaving swinging rotor clearance for the future flight job.
export const hospitalRoofPad={x:hospitalLot.x-4.6,z:hospitalLot.doorZ-9,y:13.225,radius:7.7};
export const hospitalAirAmbulance={
  id:"BAA-01",x:hospitalLot.x+9.55,z:hospitalLot.doorZ-8.6,
  scale:1.12,rotorRadius:5.25,y:hospitalRoofPad.y-.172*1.12+.008,
};
export function overHospitalRoofPad(x:number,z:number){
  return Math.hypot(x-hospitalRoofPad.x,z-hospitalRoofPad.z)<=hospitalRoofPad.radius;
}
export const hospitalEntrances=[
  {kind:"outpatient",x:hospitalLot.x-10,halfWidth:1.9},
  {kind:"main",x:hospitalLot.x,halfWidth:2.1},
  {kind:"emergency",x:hospitalLot.x+10,halfWidth:2.7},
] as const;
export function hospitalRampHeight(x:number,z:number){
  const emergency=hospitalEntrances[2];
  if(Math.abs(x-emergency.x)>emergency.halfWidth||z<hospitalLot.doorZ||z>hospitalLot.minZ)return 0;
  const t=(hospitalLot.minZ-z)/(hospitalLot.minZ-hospitalLot.doorZ);
  return .06+.29*Math.max(0,Math.min(1,t));
}
function survey(knots:number[][],width:number){
  const curve=new CatmullRomCurve3(knots.map(([x,z])=>new Vector3(x,0,z)),false,"centripetal");
  const length=curve.getLength(), count=Math.ceil(length/.5);
  const points=curve.getSpacedPoints(count);
  return {width,length,points,minX:Math.min(...points.map(p=>p.x)),maxX:Math.max(...points.map(p=>p.x)),minZ:Math.min(...points.map(p=>p.z)),maxZ:Math.max(...points.map(p=>p.z))};
}
export const facilityRoads=[
  // Turn north soon after the west bridge, into the green clearing west of the river.
  survey([[-149,-39],[-149,-49],[-150,-64],[-165,-83],[-177,-105],[-189,-132],[-207,-162],[-217,-190],[-220,-210],[-220,-217]],6.2),
  // Start at the north ring road centreline to fill its missing northeast quadrant.
  survey([[34,-195],[55,-195],[77,-195],[95,-201],[110,-216],[120,-235],[120,-244],[120,-249]],4.2),
];
type FacilityRoad=typeof facilityRoads[number];
// Road-building template: survey a separate walkable strip from the same
// centreline used to render asphalt, with a grass buffer between the two.
export const FACILITY_FOOTPATH_WIDTH=1.8;
export function offsetFacilityRoadFootpath(road:FacilityRoad,side:1|-1,startDistance=0){
  const offset=side*(road.width/2+FACILITY_FOOTPATH_WIDTH/2+.65);
  const start=Math.ceil(startDistance/road.length*(road.points.length-1));
  return road.points.slice(start).map((p,j)=>{
    const i=start+j,a=road.points[Math.max(0,i-1)],b=road.points[Math.min(road.points.length-1,i+1)];
    const dx=b.x-a.x,dz=b.z-a.z,len=Math.hypot(dx,dz)||1;
    return {x:p.x-dz/len*offset,z:p.z+dx/len*offset};
  });
}
function nearSurveyedFacilityRoad(r:FacilityRoad,x:number,z:number,padding:number){
    const half=r.width/2+padding;
    if(x<r.minX-half||x>r.maxX+half||z<r.minZ-half||z>r.maxZ+half)return false;
    for(let i=1;i<r.points.length;i++){
      const a=r.points[i-1],b=r.points[i],dx=b.x-a.x,dz=b.z-a.z;
      const t=Math.max(0,Math.min(1,((x-a.x)*dx+(z-a.z)*dz)/(dx*dx+dz*dz)));
      if(Math.hypot(x-a.x-t*dx,z-a.z-t*dz)<=half)return true;
    }
    return false;
}
export function nearFacilityRoad(x:number,z:number,padding=0){
  return facilityRoads.some(r=>nearSurveyedFacilityRoad(r,x,z,padding));
}
export function onHospitalAccessRoad(x:number,z:number,padding=0){
  return z>hospitalLot.maxZ&&nearSurveyedFacilityRoad(facilityRoads[0],x,z,padding);
}
export function onNorthFacilityDrive(x:number,z:number){
  return northFacilityLots.some(l=>x>=l.minX&&x<=l.maxX&&z>=l.minZ&&z<=l.maxZ)||nearFacilityRoad(x,z,-.20);
}
export function onNorthFacilityWalk(x:number,z:number){
  const factory=northFacilityLots[1];
  return onNorthFacilityDrive(x,z)||
    hospitalEntrances.some(e=>Math.abs(x-e.x)<=e.halfWidth&&z>=hospitalLot.doorZ+.4&&z<=hospitalLot.minZ+.1)||
    (Math.abs(x-factory.x)<=2.1&&z>=factory.doorZ-.2&&z<=factory.minZ+.1);
}
export function facilitySceneryClear(x:number,z:number,padding=0){
  return (x>=-260-padding&&x<=-180+padding&&z>=-287-padding&&z<=-215+padding)||
    (x>=96-padding&&x<=160+padding&&z>=-298-padding&&z<=-248+padding)||nearFacilityRoad(x,z,padding);
}
export function northFacilityObstacle(x:number,z:number,margin=0){
  return northFacilityLots.some(l=>Math.abs(x-l.vehicleX)<l.vehicleWidth/2+margin&&Math.abs(z-l.vehicleZ)<l.vehicleLength/2+margin);
}
