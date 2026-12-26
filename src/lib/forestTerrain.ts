import { gorgeHeight } from "./northGorge";
import { countryWestMountainClearance } from "./westWorld";
const clamp=(v:number)=>Math.max(0,Math.min(1,v));
type Peak=[number,number,number,number,number];
export type Range={bounds:[number,number,number,number];peaks:Peak[];south?:boolean};
export const ranges:Range[]=[
  {bounds:[-625,-280,-488,-185],peaks:[[-478,-382,145,135,118],[-402,-330,108,100,92],[-543,-278,115,89,70],[-380,-240,78,65,60]]},
  {bounds:[-605,-270,-35,245],peaks:[[-492,90,132,105,97],[-408,157,90,72,73],[-535,175,64,65,62],[-374,36,51,64,63]]},
  {bounds:[-151,235,-735,-470],peaks:[[-65,-603,145,84,103],[12,-640,172,112,90],[105,-584,116,88,101],[181,-648,123,69,80]]},

];
// Height-field silhouettes with broad slopes, broken ridges and natural rock
// colours. All ranges stand outside the current walking bounds and river.
export function rangeHeight(range:Range,x:number,z:number){
    const [xmin,xmax,zmin,zmax]=range.bounds;
    if(x<=xmin||x>=xmax||z<=zmin||z>=zmax)return 0;
    let y=0;
    for(const [px,pz,h,rx,rz] of range.peaks){
      const dx=(x-px)/rx,dz=(z-pz)/rz;
      const angle=Math.atan2(dz,dx),noise=1+.11*Math.sin(angle*5+px)+.065*Math.sin(angle*9+pz);
      const fall=Math.max(0,1-(dx*dx+dz*dz)*noise);
      y=Math.max(y,h*Math.pow(fall,1.38));
    }
    if(y<=0)return 0;
    const border=clamp(Math.min(x-xmin,xmax-x,z-zmin,zmax-z)/20);
    return y*border*countryWestMountainClearance(x,z)*(.94+.045*Math.sin(x*.093+z*.061)+.035*Math.sin(x*.20-z*.13)+.022*Math.cos(x*.43+z*.29));
}
// Shared flight clearance samples exactly the same mountain height function.
export function forestMountainHeight(x:number,z:number){
  return Math.max(gorgeHeight(x,z),...ranges.map(range=>rangeHeight(range,x,z)));
}
