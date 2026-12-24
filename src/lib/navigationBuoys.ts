import { BOAT_BOUNDS } from "./ocean";

export type NavigationBuoy={x:number;z:number;orange:boolean;phase:number;yaw:number};

// One closed outer loop, with no channel, inner rows or duplicate corners.
// Every buoy centre lies on the exact same boundary used by boat navigation.
export function navigationBuoys():NavigationBuoy[]{
  const {west,east,north,south}=BOAT_BOUNDS;
  const result:NavigationBuoy[]=[];
  const corners=[[west,north],[east,north],[east,south],[west,south],[west,north]];
  for(let k=0;k<4;k++){
    const a=corners[k],c=corners[k+1],distance=Math.hypot(c[0]-a[0],c[1]-a[1]);
    // An even count on each edge maintains alternating red/orange all the way
    // around, including the final corner. Each corner is placed only once.
    const count=2*Math.ceil(distance/84);
    for(let i=0;i<count;i++){
      const v=i/count,index=result.length;
      result.push({x:a[0]+(c[0]-a[0])*v,z:a[1]+(c[1]-a[1])*v,orange:index%2===1,phase:index*2.39996,yaw:Math.PI/4+(index%4)*Math.PI/2});
    }
  }
  return result;
}
export const oceanNavigationBuoys=navigationBuoys();
