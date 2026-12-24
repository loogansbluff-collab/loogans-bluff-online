import { westAirportAircraft,getWestAirportAircraftPose } from "./westWorld";
import { useGameStore } from "@/state/gameStore";

type OriginalGyro=Extract<typeof westAirportAircraft[number],{kind:"gyro"}>;
export type GyroCraft=Omit<OriginalGyro,"x"|"z"|"yaw">&{x:number;z:number;yaw:number};
export const gyros=westAirportAircraft.filter((craft):craft is OriginalGyro=>craft.kind==="gyro");
const doors=new Map<string,number>();
export function gyroLocal(craft:GyroCraft,x:number,z:number){
  const dx=x-craft.x,dz=z-craft.z,c=Math.cos(craft.yaw),s=Math.sin(craft.yaw);
  return {x:c*dx-s*dz,z:s*dx+c*dz};
}
export function gyroDoorWanted(craft:GyroCraft,x:number,z:number){
  const p=gyroLocal(craft,x,z);
  return p.x<-.88&&p.x>-4.2&&Math.abs(p.z-.47)<1.8;
}
export function setGyroDoorProgress(id:string,value:number){doors.set(id,value);}
export function tryBoardGyro(x:number,z:number,dx:number,dz:number){
  if(useGameStore.getState().mode!=="street"||x>-450||x<-610||z>-50||z<-175)return false;
  for(const original of gyros){
    const craft=getWestAirportAircraftPose(original);
    const p=gyroLocal(craft,x,z),inward=Math.cos(craft.yaw)*dx-Math.sin(craft.yaw)*dz;
    if(p.x>=-2.10&&p.x<=-1.23&&Math.abs(p.z-.47)<.86&&inward>.006&&(doors.get(craft.id)??0)>.62){
      useGameStore.setState({flightId:craft.id,mode:"flight",selectedId:null,streetEntry:null,streetEntryYaw:null});return true;
    }
  }
  return false;
}
export function gyroExitPoint(craft:GyroCraft){
  const c=Math.cos(craft.yaw),s=Math.sin(craft.yaw);
  return {x:craft.x-2.85*c+.47*s,z:craft.z+2.85*s+.47*c,yaw:Math.atan2(c,-s)};
}
