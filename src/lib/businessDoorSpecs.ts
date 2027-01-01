import { rowFacesNorth, MOTEL_DEPTH, MOTEL_UNIT_XS, MAIN_STREET_IDS, standardDoorX } from "./buildingFacing";
import { bluffTunes, townData, tunesDoorWidth, tunesFront } from "@/data/town";

export type AutomaticDoorSpec = { id: string; x: number; z: number; direction: 1 | -1; width: number; height: number; unit?: number };
const MAIN_STREET = new Set([...MAIN_STREET_IDS].filter(id=>id!=="LB-BARBER-001"));
const STANDARD_BUSINESSES = new Set([
  "LB-COPSHOP-001",
  "LB-JAIL-001",
  "LB-MEDICAL-001",
  "LB-TOWNHALL-001",
  "LB-HOME-001",
  "LB-HOME-002",
  "LB-DUMPHOUSE-001",
  "LB-BARN-001",
  "LB-BARN-002",
  "LB-HOME-003",
  "LB-GROCERY-001",
  "LB-PHARMACY-001",
  "LB-FIREHALL-001",
  "LB-POST-001",
  "LB-DENTIST-001",
  "LB-VET-001",
  "LB-FUNERAL-001",
  "LB-LAUNDRY-001",
  "LB-BAKERY-001",
  "LB-COFFEE-001",
  "LB-PIZZA-001",
  "LB-BURGER-001",
  "LB-ICECREAM-001",
  "LB-CHINESE-001",
  "LB-BUTCHER-001",
  "LB-CLOTHING-001",
  "LB-SHOE-001",
  "LB-FURNITURE-001",
  "LB-APPLIANCE-001",
  "LB-ELECTRONICS-001",
  "LB-OUTDOOR-001",
  "LB-AUTOPARTS-001",
  "LB-TIRE-001",
  "LB-CARWASH-001",
  "LB-USEDCAR-001",
  "LB-TAXI-001",
  "LB-BUSDEPOT-001",
  "LB-HOTEL-001",
  "LB-INSURANCE-001",
  "LB-ACCOUNTANT-001",
  "LB-LAWYER-001",
  "LB-NEWSPAPER-001",
  "LB-RADIO-001",
  "LB-JEWELRY-001",
  "LB-FLORIST-001",
  "LB-PHOTO-001",
  "LB-PRINT-001",
  "LB-BUILDSUPPLY-001",
  "LB-PLUMBING-001",
  "LB-ELECTRICAL-001",
  "LB-GARDEN-001",
  "LB-PET-001",
  "LB-SMOKE-001",
  "LB-ARCADE-001",
  "LB-BOWLING-001",
  "LB-POOL-001",
  "LB-THEATER-001",
  "LB-BINGO-001",
  "LB-GYM-001",
  "LB-TATTOO-001",
  "LB-SPA-001",
  "LB-TRAVEL-001",
  "LB-STORAGE-001",
  "LB-DONUTS-001",
  "LB-CHICKEN-001",
  "LB-FISH-001"
]);
export const automaticDoors: AutomaticDoorSpec[] = townData.buildings.filter(b => (MAIN_STREET.has(b.id) || STANDARD_BUSINESSES.has(b.id))).map(b => {
  const main = MAIN_STREET.has(b.id);
  const direction: 1 | -1 = main || !rowFacesNorth(b.position[2]) ? 1 : -1;
  if (b.id === "LB-THEATER-001") {
    return { id: b.id, x: b.position[0], z: b.position[2] + direction * b.size[2] / 2, direction, width: 1.9, height: 2.3 };
  }
  return { id: b.id, x: b.position[0] + (main ? 0 : direction * standardDoorX(b.size[0])), z: b.position[2] + direction * b.size[2] / 2, direction, width: main ? 1.1 : 0.92, height: 2.3 };
});

const motel = townData.buildings.find(b => b.id === "LB-HOME-004");
if (motel) {
  const direction: 1 | -1 = rowFacesNorth(motel.position[2]) ? -1 : 1;
  MOTEL_UNIT_XS.forEach((offset, index) => automaticDoors.push({
    id: motel.id, unit: index + 1, x: motel.position[0] + direction * offset,
    z: motel.position[2] + direction * MOTEL_DEPTH / 2, direction, width: 0.9, height: 2.15,
  }));
}
const aquatics = townData.buildings.find(b => b.id === "LB-COMMUNITY-001");
if (aquatics) automaticDoors.push({
  id: aquatics.id, x: aquatics.position[0], z: aquatics.position[2] + aquatics.size[2] / 2,
  direction: 1, width: 2.4, height: 2.9,
});

// The barber and Tunes use dedicated door meshes, but share the same
// proximity rule for intentional interaction and exit placement.
export type EntryDoorway=AutomaticDoorSpec & {axis:"x"|"z";openDistance:number;openHalfWidth:number};
const barber=townData.buildings.find(b=>b.id==="LB-BARBER-001");
export const entryDoorways:EntryDoorway[]=[
  ...automaticDoors.map(door=>({...door,axis:"z" as const,openDistance:2.8,openHalfWidth:door.width/2+0.7})),
  ...(barber?[{id:barber.id,x:barber.position[0],z:barber.position[2]+barber.size[2]/2,direction:1 as const,width:1.1,height:2.3,axis:"z" as const,openDistance:2.8,openHalfWidth:1.25}]:[]),
  {id:bluffTunes.id,x:tunesFront,z:bluffTunes.position[2],direction:-1,width:tunesDoorWidth,height:3.2,axis:"x",openDistance:3.6,openHalfWidth:tunesDoorWidth/2+0.5},
];
export function doorwayOpenAt(door:EntryDoorway,x:number,z:number,margin=0){
  const distance=(door.axis==="z"?z-door.z:x-door.x)*door.direction;
  const lateral=Math.abs(door.axis==="z"?x-door.x:z-door.z);
  return distance>=-margin&&distance<door.openDistance+margin&&lateral<door.openHalfWidth+margin;
}
export function openBusinessDoorAt(x:number,z:number){
  return entryDoorways.filter(door=>doorwayOpenAt(door,x,z)).sort((a,b)=>Math.hypot(a.x-x,a.z-z)-Math.hypot(b.x-x,b.z-z))[0];
}

// Pilot: deliberate doorway look/approach only at the barber, never other shops.
export const barberDoor=entryDoorways.find(d=>d.id==="LB-BARBER-001")!;
export function barberDoorIntent(x:number,z:number,fx:number,fz:number){
 const side=x-barberDoor.x,depth=z-barberDoor.z;
 if(depth<.39||depth>2.8||Math.abs(side)>1.1)return false;
 const length=Math.hypot(fx,fz);
 if(length<.01||-fz/length<.72)return false;
 return (-side*fx-depth*fz)/(Math.hypot(side,depth)*length)>.88;
}
// Updated by the walking controller; the optional F shortcut obeys the same intent.
export const barberDoorFocus={active:false};
export function barberWalkEntry(x:number,z:number,dx:number,dz:number,fx:number,fz:number){
 return dz<-.001&&barberDoorIntent(x,z,fx,fz)&&z>=barberDoor.z+.39&&z+dz<=barberDoor.z+.75&&Math.abs(x+dx-barberDoor.x)<=barberDoor.width/2;
}
