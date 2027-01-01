import {westFuelStations,westFuelPoint,westFuelLocal,westGroundHeight,westHighwayWalk,westHighwaySignBlocked,type WestFuelStation} from "./westHighway";

// Station facade and the interior portal share these dimensions.
export const FUEL_SHOP_DOOR={a:0,b:25,width:1.8,height:2.3,openRange:3.6,readRange:3.35} as const;
// A full 5.4-unit chase camera must fit between the player and facade.
// Keep all exit candidates on the clear centre forecourt, away from pumps.
export const FUEL_SHOP_EXIT_OFFSETS=[[0,18],[1.6,18],[-1.6,18],[0,17],[1.6,17],[-1.6,17]] as const;
export function fuelStationDoorOpen(a:number,b:number){
 return Math.abs(a)<1.7&&b>FUEL_SHOP_DOOR.b-FUEL_SHOP_DOOR.openRange&&b<FUEL_SHOP_DOOR.b;
}
export const FUEL_SHOP_ROOM={halfWidth:8.8,halfDepth:3.35,spawnZ:2.25} as const;
export const fuelShopId=(s:WestFuelStation)=>s.id+"-SHOP";
export function fuelShopStation(id:string|null|undefined){return westFuelStations.find(s=>fuelShopId(s)===id);}
export function fuelStationEntryAt(x:number,z:number,dx:number,dz:number){
 for(const station of westFuelStations){
  if(Math.hypot(x-station.x,z-station.z)>35)continue;
  const a=westFuelLocal(station,x,z),b=westFuelLocal(station,x+dx,z+dz);
  if(b.b>a.b+.001&&a.b<=24.48&&b.b>=24.14&&a.b>=23.85&&Math.abs(b.a)<.67)return station;
 }
}
export function fuelStationExitPose(station:WestFuelStation,blocked?:(x:number,z:number)=>boolean){
 const p=FUEL_SHOP_EXIT_OFFSETS.map(([a,b])=>westFuelPoint(station,a,b)).find(q=>westHighwayWalk(q.x,q.z)&&!westHighwaySignBlocked(q.x,q.z)&&!blocked?.(q.x,q.z));
 if(!p)return;
 return {...p,y:westGroundHeight(p.x,p.z),yaw:Math.atan2(station.nx,station.nz)};
}
const jokes={
 entrance:[
 ["WELCOME TO SAMMY'S","Our fuel is faster","than our service."],
 ["COME INSIDE","The coffee is older","than the highway."],
 ["PULL UP A PUMP","Our prices are low.","So are our standards."],
 ],
 exit:[
 ["THANKS FOR STOPPING","If the coffee rattles,","it isn't decaf."],
 ["DRIVE SAFELY","We're not coming","to tow you home."],
 ["COME BACK SOON","Preferably with","a full wallet."],
 ],
} as const;
const nextIndex={entrance:-1,exit:-1};
export function nextFuelDoorJoke(kind:keyof typeof jokes):readonly string[]{
 const lines=jokes[kind];nextIndex[kind]=nextIndex[kind]<0?Math.floor(Math.random()*lines.length):(nextIndex[kind]+1)%lines.length;
 return lines[nextIndex[kind]];
}

// Deliberate look into the doorway, not merely passing within opening range.
// Use a render-only eye view; keep the player's selected V mode unchanged.
export function fuelStationDoorEye(x:number,z:number,forwardX:number,forwardZ:number){
 for(const s of westFuelStations){
  if(Math.hypot(x-s.x,z-s.z)>35)continue;
  const p=westFuelLocal(s,x,z),distance=FUEL_SHOP_DOOR.b-p.b;
  if(distance<.4||distance>FUEL_SHOP_DOOR.readRange||Math.abs(p.a)>.9)continue;
  const length=Math.hypot(p.a,distance),lookLength=Math.hypot(forwardX,forwardZ);
  if(lookLength<.01)continue;
  const inward=(-p.a*(forwardX*s.tx+forwardZ*s.tz)+distance*(forwardX*s.nx+forwardZ*s.nz))/(length*lookLength);
  if(inward>.88)return true;
 }
 return false;
}
