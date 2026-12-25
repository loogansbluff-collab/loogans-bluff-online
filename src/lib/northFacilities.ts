// Remote civic and industrial campuses: one shared road survey for mesh,
// driving, walking, and scenery clearance.
import { CatmullRomCurve3, Vector3 } from "three";
export const northFacilityLots = [
  {id:"hospital",x:-285,minX:-321,maxX:-249,minZ:-132,maxZ:-91,doorZ:-140.0,vehicleX:-312,vehicleZ:-128.2,vehicleWidth:1.95,vehicleLength:4.4},
  {id:"factory",x:120,minX:100,maxX:140,minZ:-275,maxZ:-249,doorZ:-279.0,vehicleX:110,vehicleZ:-271.5,vehicleWidth:2.15,vehicleLength:4.7},
] as const;
export const hospitalJunction={x:-245,z:-56};
function survey(knots:number[][],width:number){
  const curve=new CatmullRomCurve3(knots.map(([x,z])=>new Vector3(x,0,z)),false,"centripetal");
  const length=curve.getLength(), count=Math.ceil(length/.5);
  const points=curve.getSpacedPoints(count);
  return {width,length,points,minX:Math.min(...points.map(p=>p.x)),maxX:Math.max(...points.map(p=>p.x)),minZ:Math.min(...points.map(p=>p.z)),maxZ:Math.max(...points.map(p=>p.z))};
}
export const facilityRoads=[
  survey([[-245,-56],[-247,-66],[-261,-76],[-279,-81],[-285,-85],[-285,-91]],6.2),
  // Start at the north ring road centreline to fill its missing northeast quadrant.
  survey([[34,-195],[55,-195],[77,-195],[95,-201],[110,-216],[120,-235],[120,-244],[120,-249]],4.2),
];
function nearRoad(x:number,z:number,padding=0){
  return facilityRoads.some(r=>{
    const half=r.width/2+padding;
    if(x<r.minX-half||x>r.maxX+half||z<r.minZ-half||z>r.maxZ+half)return false;
    for(let i=1;i<r.points.length;i++){
      const a=r.points[i-1],b=r.points[i],dx=b.x-a.x,dz=b.z-a.z;
      const t=Math.max(0,Math.min(1,((x-a.x)*dx+(z-a.z)*dz)/(dx*dx+dz*dz)));
      if(Math.hypot(x-a.x-t*dx,z-a.z-t*dz)<=half)return true;
    }
    return false;
  });
}
export function onNorthFacilityDrive(x:number,z:number){
  return northFacilityLots.some(l=>x>=l.minX&&x<=l.maxX&&z>=l.minZ&&z<=l.maxZ)||nearRoad(x,z,-.20);
}
export function onNorthFacilityWalk(x:number,z:number){
  return onNorthFacilityDrive(x,z)||northFacilityLots.some(l=>Math.abs(x-l.x)<=2.1&&z>=l.doorZ-.2&&z<=l.minZ+.1);
}
export function facilitySceneryClear(x:number,z:number,padding=0){
  return (x>=-342-padding&&x<=-245+padding&&z>=-160-padding&&z<=-89+padding)||
    (x>=96-padding&&x<=160+padding&&z>=-298-padding&&z<=-248+padding)||nearRoad(x,z,padding);
}
export function northFacilityObstacle(x:number,z:number,margin=0){
  return northFacilityLots.some(l=>Math.abs(x-l.vehicleX)<l.vehicleWidth/2+margin&&Math.abs(z-l.vehicleZ)<l.vehicleLength/2+margin);
}
