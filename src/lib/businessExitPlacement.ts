import type {EntryDoorway} from "./businessDoorSpecs";

// Pick a clear curbside walking position, never an active traffic lane.
// Search along the pedestrian path first, and away from the exit door if needed.
export function pickBusinessExit(
  x:number,z:number,door:EntryDoorway,preferredDirection:number,
  usable:(x:number,z:number)=>boolean,
  nearOpenDoor:(x:number,z:number)=>boolean,
){
  const sign=preferredDirection<0?-1:1;
  const lateral=[2.2,3.2,4.2,5.2,6.2,7.2,8.2,9.2,10.2,0];
  const outward=[0,.25,.55,1,1.5,2,3,4,5,6];
  for(const d of outward)for(const offset of lateral)for(const side of offset===0?[sign]:[sign,-sign]){
    const px=x+(door.axis==="z"?side*offset:door.direction*d);
    const pz=z+(door.axis==="z"?door.direction*d:side*offset);
    if(Math.hypot(px-door.x,pz-door.z)<3.2||nearOpenDoor(px,pz)||!usable(px,pz))continue;
    return {x:px,z:pz};
  }
  return null;
}
