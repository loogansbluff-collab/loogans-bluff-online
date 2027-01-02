import {westRoadPose,westHighwayWater,westFuelStations,WEST_ROADBLOCK_D,WEST_UNITS_PER_KM} from "./westHighway";
import {wildlifeRoute} from "./wildlife";

// Keep the entire patrol and animal body clear of the forecourt, entrances
// and opposite warning sign. Preserve every other existing crossing.
export const FUEL_WILDLIFE_BUFFER=100;
export function roadsideWildlifeRoute(id:number){
 const d=id*WEST_UNITS_PER_KM+85;
 if(id<0||d>=WEST_ROADBLOCK_D)return null;
 const side=id%2===0?1:-1,base=westRoadPose(d),nx=-base.tz,nz=base.tx;
 const points=Array.from({length:17},(_,i)=>{
  const u=i/16,offset=side*(19-38*u),along=Math.sin(u*Math.PI)*3;
  return {x:base.x+nx*offset+base.tx*along,z:base.z+nz*offset+base.tz*along};
 });
 if(points.some(p=>westHighwayWater(p.x,p.z)||westFuelStations.some(s=>Math.hypot(p.x-s.x,p.z-s.z)<FUEL_WILDLIFE_BUFFER+4)))return null;
 return wildlifeRoute(points);
}
