import { marinaBerths,marinaPier,motorboats,type Motorboat } from "./marina";
import { BOAT_BOUNDS,OCEAN_LEVEL,cargoDrift,cargoShips,cruisingPose,cruisingSailboats,distantSailboat,isOceanWater } from "./ocean";
import { routeAtZ,SKY_END_Z,southLandHeight } from "./southAdventure";
import { forestMountainHeight } from "./forestTerrain";

export type BoatPose={x:number;z:number;yaw:number};
export const knotsPerMetreSecond=1.943844;
const pierSupports=Array.from({length:Math.ceil((SKY_END_Z-8-190)/29)},(_,i)=>routeAtZ(190+29*i));
const inBox=(x:number,z:number,cx:number,cz:number,hx:number,hz:number,yaw=0)=>{
  const dx=x-cx,dz=z-cz,c=Math.cos(yaw),s=Math.sin(yaw);
  return Math.abs(dx*c-dz*s)<hx&&Math.abs(dx*s+dz*c)<hz;
};
function clearWater(x:number,z:number){
  if(x<BOAT_BOUNDS.west||x>BOAT_BOUNDS.east||z<BOAT_BOUNDS.north||z>BOAT_BOUNDS.south||!isOceanWater(x,z))return false;
  // Restrict boats to the actual wet side of both mountain meshes. A small
  // buffer also compensates for the renderer's triangulated shoreline.
  if(z>221&&z<855&&x>-650&&x<185&&southLandHeight(x,z)>OCEAN_LEVEL-.05)return false;
  if(forestMountainHeight(x,z)>.07)return false;
  return true;
}
function solid(x:number,z:number,id:string,time:number){
  const p=marinaPier;
  // The dock is too low to pass beneath; the elevated Skywalk is not.
  if(inBox(x,z,p.x,(198+234)/2,p.halfWidth+.20,(234-198)/2+.15)
     ||inBox(x,z,334,237,16.2,3.2))return true;
  if(pierSupports.some(q=>Math.hypot(x-q.x,z-q.z)<1.08))return true;
  if(marinaBerths.some(b=>b.id!==id&&inBox(x,z,b.x,b.z,b.sail?1.55:1.28,b.sail?4.3:3.5,b.yaw)))return true;
  const drift=cargoDrift(time);
  if(cargoShips.some(b=>inBox(x,z,b.x,b.z+drift,22.3*b.scale,3.4*b.scale,b.yaw)))return true;
  if(inBox(x,z,distantSailboat.x,distantSailboat.z+drift,4.0,1.5,distantSailboat.yaw))return true;
  return cruisingSailboats.some((b,i)=>{
    const q=cruisingPose(b,i,time);
    return inBox(x,z,q.x,q.z,4.35*b.scale,1.3*b.scale,q.yaw);
  });
}
// Sample the actual oriented hull, including bow and stern. Small integration
// steps in BoatDrivingControls prevent crossing posts or another vessel.
export function canNavigateBoat(p:BoatPose,id:string,time:number){
  const c=Math.cos(p.yaw),s=Math.sin(p.yaw);
  for(const [lx,lz] of [[0,0],[0,-3.18],[0,2.85],[-1.03,-1.6],[1.03,-1.6],[-1.14,1.5],[1.14,1.5],[-.83,2.75],[.83,2.75]]){
    const x=p.x+c*lx+s*lz,z=p.z-s*lx+c*lz;
    if(!clearWater(x,z)||solid(x,z,id,time))return false;
  }
  return true;
}
export function boatDockDistance(boat:Motorboat,p:BoatPose){
  return Math.hypot(p.x-boat.x,p.z-boat.z);
}
export function boatExit(boat:Motorboat){
  return {x:marinaPier.x+boat.side*1.35,z:boat.z,yaw:boat.yaw};
}
export function boardingBoat(x:number,z:number,dx:number,dz:number):Motorboat|undefined{
  if(!Number.isFinite(x+z+dx+dz))return undefined;
  return motorboats.find(b=>{
    const side=b.side,edge=side*(x-marinaPier.x);
    // Stand on the pier, face the stern, then walk forward over the gangway.
    return edge>=1.12&&edge<=marinaPier.halfWidth-.25&&Math.abs(z-b.z)<1.45
      &&dx*side>.002&&Math.abs(dx)>Math.abs(dz)*.65;
  });
}
