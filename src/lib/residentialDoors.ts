import { residentialId,residentialPilotEnabled,residentialPilots } from "../data/residentialPreview";
import { firstFarmhouseYaw,westLotById,westGroundHeight,westHighwayWalk,westHighwaySignBlocked } from "./westHighway";
import { ruralHomeSpec } from "./westRuralHomes";
export function residentialDoor(number:number){
  if(!residentialPilots.some(p=>p.lot===number))return;
  const lot=westLotById(number);if(!lot)return;
  const spec=ruralHomeSpec(number);
  const x=number===1?-1.55:spec!.cx;
  const z=number===1?2.19:spec!.cz+spec!.depth/2+.17;
  const porch=number===1?3.92:spec!.cz+spec!.depth/2+spec!.porchDepth+.22;
  const yaw=firstFarmhouseYaw(lot),c=Math.cos(yaw),s=Math.sin(yaw);
  const world=(lx:number,lz:number)=>({x:lot.x+c*lx+s*lz,z:lot.z-s*lx+c*lz});
  const local=(wx:number,wz:number)=>({x:c*(wx-lot.x)-s*(wz-lot.z),z:s*(wx-lot.x)+c*(wz-lot.z)});
  const outside=world(x,porch+1.05);
  return {number,id:residentialId(number),lot,x,z,yaw,world,local,outside,
    entry:world(x,z+.95),door:world(x,z),spawnYaw:yaw,
    exitYaw:yaw+Math.PI};
}
export function residentialEntryAt(x:number,z:number,dx:number,dz:number){
  if(!residentialPilotEnabled())return;
  for(const p of residentialPilots){
    const door=residentialDoor(p.lot)!;
    if(Math.hypot(x-door.door.x,z-door.door.z)>3.0)continue;
    const a=door.local(x,z),b=door.local(x+dx,z+dz);
    if(b.z<a.z-.001&&a.z>=door.z+.39&&b.z<=door.z+.82&&Math.abs(b.x-door.x)<=.55)return door;
  }
}
export function residentialExitPose(lot:number){
  const d=residentialDoor(lot);if(!d)return;
  const {x,z}=d.outside;
  if(!westHighwayWalk(x,z)||westHighwaySignBlocked(x,z))return;
  return {x,z,y:westGroundHeight(x,z),yaw:d.exitYaw};
}
