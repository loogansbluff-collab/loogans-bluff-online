import {bullSignPoses,countryWestRoadPose} from "./westWorld";

// Shared by both instanced forests. Only the returning warning sign's
// approach is cleared; the rest of their deterministic placements remain.
const sign=bullSignPoses[1];
const rays=Array.from({length:13},(_,i)=>4+i*4).flatMap(distance=>{
  const {point,tangent}=countryWestRoadPose(sign.distance+distance);
  return [-4.4,-1.05,0,1.05].flatMap(lane=>{
    const x=point.x-tangent.z*lane,z=point.z+tangent.x*lane;
    return [-4.8,-2.4,0,2.4,4.8].map(edge=>({
      x,z,tx:sign.x+Math.cos(sign.yaw)*edge,tz:sign.z-Math.sin(sign.yaw)*edge,
    }));
  });
});
export function returnSignTreeBlocked(x:number,z:number,radius:number){
  const d=Math.hypot(x-sign.x,z-sign.z);
  if(d>67+radius)return false;
  // Ensure even the taller backdrop canopy cannot touch the sign's frame.
  if(d<8.5+radius)return true;
  const canopy=radius+1.35;
  return rays.some(r=>{
    const dx=r.tx-r.x,dz=r.tz-r.z,lengthSq=dx*dx+dz*dz;
    const t=Math.max(0,Math.min(1,((x-r.x)*dx+(z-r.z)*dz)/lengthSq));
    return Math.hypot(x-r.x-t*dx,z-r.z-t*dz)<canopy;
  });
}
