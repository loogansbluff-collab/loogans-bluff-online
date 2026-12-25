import { BOAT_BOUNDS,EAST_COAST_HEAD_Z,OCEAN_NORTH_SHORE,isOceanWater } from "./ocean";

export type NavigationBuoy={x:number;z:number;orange:boolean;phase:number;yaw:number};

// Mark the offshore safety envelope only. The new mainland is a natural
// boundary: no markers in the northern forest or behind the airport.
export function navigationBuoys():NavigationBuoy[]{
  const {west,east,south}=BOAT_BOUNDS;
  const result:NavigationBuoy[]=[];
  const corners=[[east,EAST_COAST_HEAD_Z+12],[east,south],[west,south],[west,OCEAN_NORTH_SHORE+12]];
  for(let k=0;k<corners.length-1;k++){
    const a=corners[k],c=corners[k+1],distance=Math.hypot(c[0]-a[0],c[1]-a[1]);
    const count=Math.ceil(distance/42);
    for(let i=0;i<=count;i++){
      if(k>0&&i===0)continue;
      const v=i/count,x=a[0]+(c[0]-a[0])*v,z=a[1]+(c[1]-a[1])*v,index=result.length;
      if(isOceanWater(x,z))result.push({x,z,orange:index%2===1,phase:index*2.39996,yaw:Math.PI/4+(index%4)*Math.PI/2});
    }
  }
  return result;
}
export const oceanNavigationBuoys=navigationBuoys();
