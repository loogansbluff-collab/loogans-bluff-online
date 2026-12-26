import { westAirportAircraft,getWestAirportAircraftPose } from "./westWorld";
import { useGameStore } from "@/state/gameStore";

type OriginalGyro=Extract<typeof westAirportAircraft[number],{kind:"gyro"}>;
export type GyroCraft=Omit<OriginalGyro,"x"|"z"|"yaw">&{x:number;z:number;yaw:number};
export const gyros=westAirportAircraft.filter((craft):craft is OriginalGyro=>craft.kind==="gyro");
export type GyroDoorSide=-1|1;
const doors=new Map<string,number>();
const doorKey=(id:string,side:GyroDoorSide)=>`${id}:${side}`;
export function gyroLocal(craft:GyroCraft,x:number,z:number){
  const dx=x-craft.x,dz=z-craft.z,c=Math.cos(craft.yaw),s=Math.sin(craft.yaw);
  return {x:c*dx-s*dz,z:s*dx+c*dz};
}
export function gyroDoorWanted(craft:GyroCraft,x:number,z:number,_side:GyroDoorSide=-1){
  // Both doors open as a player approaches the aircraft, regardless of
  // whether they first arrive from the nose, tail, or either side.
  return Math.hypot(x-craft.x,z-craft.z)<6.3;
}
export function setGyroDoorProgress(id:string,value:number,side:GyroDoorSide=-1){doors.set(doorKey(id,side),value);}
export function tryBoardGyro(x:number,z:number,dx:number,dz:number){
  if(useGameStore.getState().mode!=="street")return false;
  for(const original of gyros){
    const craft=getWestAirportAircraftPose(original);
    const p=gyroLocal(craft,x,z),side:GyroDoorSide=p.x<0?-1:1;
    const distance=p.x*side,inward=-side*(Math.cos(craft.yaw)*dx-Math.sin(craft.yaw)*dz);
    // Board before the solid fuselage collision, but only on the open door side.
    if(distance>=1.20&&distance<=2.30&&Math.abs(p.z-.47)<1.25&&inward>.003&&(doors.get(doorKey(craft.id,side))??0)>.62){
      useGameStore.setState({flightId:craft.id,mode:"flight",medicalExcursion:false,selectedId:null,streetEntry:null,streetEntryYaw:null,fuelOutNotice:false,flightCrashNotice:false});return true;
    }
  }
  return false;
}
export function gyroExitPoint(craft:Pick<GyroCraft,"x"|"z"|"yaw">){
  const c=Math.cos(craft.yaw),s=Math.sin(craft.yaw);
  return {x:craft.x-2.85*c+.47*s,z:craft.z+2.85*s+.47*c,yaw:Math.atan2(c,-s)};
}
