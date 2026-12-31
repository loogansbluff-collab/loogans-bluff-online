"use client";

import { captureEntryMouse } from "@/lib/gameMouseLock";
import { bluffTunes, townData, tunesFront } from "@/data/town";
import { isSouthTreeLotId } from "@/lib/southDecor";
import { useGameStore } from "@/state/gameStore";
import { MAIN_STREET_IDS,MOTEL_DEPTH,MOTEL_UNIT_XS,rowFacesNorth,standardDoorX } from "./buildingFacing";
import { crossStreets,sidewalkCentre,townTrafficDepth } from "./streetLayout";
import { STREET_WIDTH,RING_EDGE_X } from "./streetDimensions";
import { PERIMETER_WALK_INNER,PERIMETER_WALK_OUTER } from "./perimeterSidewalks";
import { entryDoorways, doorwayOpenAt } from "./businessDoorSpecs";
import { pickBusinessExit } from "./businessExitPlacement";
import { PROPS } from "@/data/exteriorProps";
import { isStreetBlocked } from "./streetCollision";

// Shared by aerial/directory entry and every interior exit. Use the same
// door alignment and street survey as DoorWalkway, not a fixed street offset.
export function enterStreetInFront(propertyId:string,source:"directory"|"exit"="directory",event?:MouseEvent,unit?:number,exitYaw?:number|null){
  if(isSouthTreeLotId(propertyId))return false;
  const building=townData.buildings.find(b=>b.id===propertyId);
  if(!building)return false;
  const [x,,z]=building.position,[width,,depth]=building.size;
  const main=MAIN_STREET_IDS.has(propertyId),motel=propertyId==="LB-HOME-004";
  const pool=propertyId==="LB-COMMUNITY-001",tunes=propertyId===bluffTunes.id;
  const remote=propertyId==="LB-HOSPITAL-001"||propertyId==="LB-SOCKFACTORY-001";
  const dir=main||pool||remote||!rowFacesNorth(z)?1:-1;
  const frontZ=z+dir*(motel?MOTEL_DEPTH:depth)/2;
  const road=crossStreets.filter(r=>dir*(r-frontZ)>0).sort((a,b)=>dir*(a-b))[0];
  const offset=motel?(MOTEL_UNIT_XS[Math.max(0,Math.min(5,(unit??3)-1))]):main||propertyId==="LB-THEATER-001"?0:standardDoorX(width);
  let sx=x+dir*offset,sz=frontZ+dir*1.3,yaw=dir===1?0:Math.PI;
  if(tunes){sx=tunesFront-2.0;sz=z;yaw=-Math.PI/2;}
  else if(pool||remote){sx=x;sz=frontZ+1.3;}
  else if(road!==undefined){
    const sidewalkZ=road-dir*(STREET_WIDTH/2+sidewalkCentre);
    // A close doorway can leave only a narrow apron; never cross the facade.
    sz=dir*(sidewalkZ-frontZ)>.45?sidewalkZ:frontZ+dir*.65;
  }
  // Directory arrivals face the entrance; returning pedestrians instead face
  // along the walkway, using their last parallel travel before entering.
  if(source==="exit"){
    if(tunes){sx=RING_EDGE_X+(PERIMETER_WALK_INNER+PERIMETER_WALK_OUTER)/2;yaw=exitYaw??0;}
    else if(pool||remote)yaw=Math.PI; // Central pedestrian aisle runs away from the building.
    else yaw=exitYaw??(dir===1?Math.PI/2:-Math.PI/2);
  }
  const usable=(px:number,pz:number)=>townTrafficDepth(px,pz)<=.015&&!isStreetBlocked(px,pz);
  if(source==="exit"){
    const doorway=entryDoorways.find(door=>door.id===propertyId&&(door.unit===undefined||door.unit===(unit??3)));
    if(doorway){
      const preferred=doorway.axis==="z"?-Math.sin(yaw):-Math.cos(yaw);
      const clear=pickBusinessExit(sx,sz,doorway,preferred,
        (px,pz)=>usable(px,pz)&&!PROPS.some(prop=>Math.hypot(prop.x-px,prop.z-pz)<1.05),
        (px,pz)=>entryDoorways.some(door=>doorwayOpenAt(door,px,pz,.3)));
      if(clear){sx=clear.x;sz=clear.z;}
      // If unusual obstacles leave no farther safe position, retain the old
      // safe sidewalk fallback; the entry lock still closes the door on exit.
    }
  }
  if(!usable(sx,sz)){
    // Parked rentals or street fixtures can obstruct one point. Try nearby
    // positions on the same sidewalk, then the building's paved approach.
    const options=[.6,-.6,1.2,-1.2,2,-2].map(d=>tunes?{x:sx,z:sz+d}:{x:sx+d,z:sz});
    if(!tunes)options.push({x:sx,z:frontZ+dir*.8},{x:x,z:frontZ+dir*1.3});
    const clear=options.find(p=>usable(p.x,p.z));
    if(clear){sx=clear.x;sz=clear.z;}else return false;
  }
  if(typeof document!=="undefined"&&document.pointerLockElement&&document.pointerLockElement.id!=="loogans-game-root")document.exitPointerLock();
  const state=useGameStore.getState();
  state.setSelectedId(null);
  state.setStreetEntry([sx,townData.streetSpawn[1],sz]);
  state.setStreetEntryYaw(yaw);
  if(event)captureEntryMouse(event);
  if(source==="exit"){
    // Publish pose and view before street/door meshes remount. The selected
    // character is deliberately untouched. A held movement key cannot reopen
    // a door in the immediate transition.
    useGameStore.setState({walkingView:"third",businessEntryLockUntil:Date.now()+1200,playerPosition:[sx,townData.streetSpawn[1],sz],mode:"street"});
  }else state.setMode("street");
  return true;
}
