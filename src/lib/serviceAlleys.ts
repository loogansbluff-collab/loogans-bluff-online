import { townData } from "@/data/town";
import { dumpsters } from "./streetJump";
import { RING_EDGE_X,STREET_WIDTH } from "./streetDimensions";

// Separate service-only surveys. Original alley records remain available for
// legacy layout references and dumpster coordinates. Never connect to centre.
export const SERVICE_OUTER_X=RING_EDGE_X-STREET_WIDTH;
export const SERVICE_CURB_WIDTH=.13;
export const serviceAlleys=townData.roads.filter(r=>r.id.startsWith("LB-ALLEY-")).flatMap(r=>{
  const reference=r.position[2];
  return ([-1,1] as const).map(side=>{
    const nearby=dumpsters.filter(b=>b.nx===0&&side*b.x>0&&Math.abs(b.x)<29&&Math.abs(b.z-reference)<9);
    const low=Math.max(...nearby.filter(b=>b.z<reference).map(b=>b.z+b.depth/2));
    const high=Math.min(...nearby.filter(b=>b.z>reference).map(b=>b.z-b.depth/2));
    const clear=Number.isFinite(low)&&Number.isFinite(high)&&high-low>1.8;
    const width=clear?Math.min(4.2,high-low-.9):1.6;
    const z=clear?(low+high)/2:reference;
    const nearest=nearby.length?Math.min(...nearby.map(b=>Math.abs(b.x)-b.width/2))-.45:3.25;
    const inner=Math.max(STREET_WIDTH/2+1.15,nearest);
    return {id:r.id+(side<0?"-W":"-E"),z,width,side,inner,outer:SERVICE_OUTER_X};
  });
});
export function serviceAlleySign(lane:typeof serviceAlleys[number]){
  return {x:lane.side*(lane.outer-1.7),z:lane.z+lane.width/2+.53,yaw:lane.side*Math.PI/2};
}
// Reserved for later disposal jobs, not included in the rental drive surface.
export function onServiceAlley(x:number,z:number,padding=0){
  return serviceAlleys.some(a=>x*a.side>=a.inner-padding&&x*a.side<=a.outer+padding&&Math.abs(z-a.z)<=a.width/2+padding);
}
