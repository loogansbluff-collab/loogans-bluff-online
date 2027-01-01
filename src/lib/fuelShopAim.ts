import {Box3,Ray,Vector3} from "three";
import type {FuelShopTarget} from "@/data/fuelShopCollectibles";
import {fuelShopFixtures} from "./fuelShopLayout";

export function fuelShopTargetBounds(t:FuelShopTarget){
 const [x,y,z]=t.position,[w,h,d]=t.size;
 const pad=t.model==="coffee"?.10:.045;
 return new Box3(new Vector3(x-w/2-pad,y,z-d/2-pad),new Vector3(x+w/2+pad,y+h+pad,z+d/2+pad));
}
export function fuelShopAimBlockers(){
 return fuelShopFixtures.flatMap(f=>{
  const [x,y,z]=f.p,[w,h,d]=f.s;
  const box=new Box3(new Vector3(x-w/2,y-h/2,z-d/2),new Vector3(x+w/2,y+h/2,z+d/2));
  // Match the visible countertop, not just the cabinet underneath it.
  if(f.kind==="counter"||f.kind==="coffee")return [box,new Box3(new Vector3(x-(w+.07)/2,h,z-(d+.06)/2),new Vector3(x+(w+.07)/2,h+.12,z+(d+.06)/2))];
  return [box];
 });
}
export function aimedFuelShopTarget(ray:Ray,bounds:readonly Box3[],blockers:readonly Box3[],hit:Vector3){
 let closest=3.65,index=-1;
 for(const b of blockers)if(ray.intersectBox(b,hit))closest=Math.min(closest,hit.distanceTo(ray.origin));
 bounds.forEach((b,i)=>{if(ray.intersectBox(b,hit)){const d=hit.distanceTo(ray.origin);if(d<closest){closest=d;index=i;}}});
 return index;
}
