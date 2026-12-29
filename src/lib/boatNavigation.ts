import { marinaBerths,marinaPier,motorboats,type Motorboat } from "./marina";
import { OCEAN_LEVEL,insideBoatBounds,isOceanWater,scenicVesselFootprints } from "./ocean";
import { routeAtZ,SKY_END_Z,southLandHeight } from "./southAdventure";
import { forestMountainHeight } from "./forestTerrain";
import { inletDockSolid } from "./inletDock";

export type BoatPose={x:number;z:number;yaw:number};
export const knotsPerMetreSecond=1.943844;
const pierSupports=Array.from({length:Math.ceil((SKY_END_Z-8-190)/29)},(_,i)=>routeAtZ(190+29*i));
const inBox=(x:number,z:number,cx:number,cz:number,hx:number,hz:number,yaw=0)=>{
  const dx=x-cx,dz=z-cz,c=Math.cos(yaw),s=Math.sin(yaw);
  return Math.abs(dx*c-dz*s)<hx&&Math.abs(dx*s+dz*c)<hz;
};
function clearWater(x:number,z:number){
  if(!insideBoatBounds(x,z)||!isOceanWater(x,z))return false;
  // Restrict boats to the actual wet side of both mountain meshes. A small
  // buffer also compensates for the renderer's triangulated shoreline.
  if(z>221&&z<855&&x>-650&&x<185&&southLandHeight(x,z)>OCEAN_LEVEL-.05)return false;
  if(forestMountainHeight(x,z)>.07)return false;
  return true;
}
function fixedSolid(x:number,z:number){
  if(inletDockSolid(x,z))return true;
  const p=marinaPier;
  // The dock is too low to pass beneath; the elevated Skywalk is not.
  if(inBox(x,z,p.x,(198+234)/2,p.halfWidth+.20,(234-198)/2+.15)
     ||inBox(x,z,334,237,16.2,3.2))return true;
  return pierSupports.some(q=>Math.hypot(x-q.x,z-q.z)<1.08);
}
type Footprint={x:number;z:number;yaw:number;hx:number;hz:number};
const berthFootprints=marinaBerths.map(b=>({id:b.id,x:b.x,z:b.z,yaw:b.yaw,hx:b.sail?1.55:1.36,hz:b.sail?4.48:3.62}));

// Separating-axis overlap for oriented rectangles. Unlike a handful of
// point probes, this also catches side-to-side and corner intersections.
function footprintsOverlap(a:Footprint,b:Footprint){
  const dx=b.x-a.x,dz=b.z-a.z;
  if(Math.abs(dx)>a.hx+a.hz+b.hx+b.hz||Math.abs(dz)>a.hx+a.hz+b.hx+b.hz)return false;
  const ac=Math.cos(a.yaw),as=Math.sin(a.yaw),bc=Math.cos(b.yaw),bs=Math.sin(b.yaw);
  const axes=[[ac,-as],[as,ac],[bc,-bs],[bs,bc]];
  for(const [x,z] of axes){
    const ra=a.hx*Math.abs(x*ac-z*as)+a.hz*Math.abs(x*as+z*ac);
    const rb=b.hx*Math.abs(x*bc-z*bs)+b.hz*Math.abs(x*bs+z*bc);
    if(Math.abs(dx*x+dz*z)>=ra+rb)return false;
  }
  return true;
}

// Sample the full cockpit bow, beam and stern. Test the four corners of
// its safety envelope against the exact outside buoy boundary, too.
// All other vessels have fixed collision envelopes; their cosmetic motion
// cannot cross into the player's hull between physics updates.
export type BoatCollision="watercraft"|"obstacle"|null;
export function boatCollision(p:BoatPose,id:string):BoatCollision{
  const c=Math.cos(p.yaw),s=Math.sin(p.yaw);
  const hull={x:p.x-s*.60,z:p.z-c*.60,yaw:p.yaw,hx:1.40,hz:3.65};
  // Classify vessel contact before fixed terrain so hull-on-hull impact
  // is recognized even alongside a dock. The driven boat is excluded.
  if(berthFootprints.some(b=>b.id!==id&&footprintsOverlap(hull,b))||scenicVesselFootprints.some(b=>footprintsOverlap(hull,b)))return "watercraft";
  for(const lx of [-hull.hx,hull.hx])for(const lz of [-hull.hz,hull.hz]){
    if(!insideBoatBounds(hull.x+c*lx+s*lz,hull.z-s*lx+c*lz))return "obstacle";
  }
  for(const [lx,lz] of [[0,0],[0,-4.25],[0,3.05],[-.85,-3.2],[.85,-3.2],[-1.4,-1.4],[1.4,-1.4],[-1.4,1.5],[1.4,1.5],[-1.15,2.9],[1.15,2.9]]){
    const x=p.x+c*lx+s*lz,z=p.z-s*lx+c*lz;
    if(!clearWater(x,z)||fixedSolid(x,z))return "obstacle";
  }
  return null;
}
export function canNavigateBoat(p:BoatPose,id:string,_time:number){
  return boatCollision(p,id)===null;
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
