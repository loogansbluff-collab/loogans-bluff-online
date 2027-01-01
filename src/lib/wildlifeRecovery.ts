import {westRecoveryStations,westFuelGaragePose,westFuelPoint,westRoadPose,westHighwayWater,westHighwayDrive,westFuelSolid,WEST_ROADBLOCK_D,WEST_UNITS_PER_KM,westFuelStations,type WestFuelStation} from "./westHighway";
import {roadsideKinds,type WildlifeKind} from "./wildlife";
import type {CarPose} from "./carRentals";

const jokes:Record<WildlifeKind,string>={
 moose:"Thanks for hitting that moose. Business has been slow lately!",
 deer:"Oh deer! Thanks for keeping us in business.",
 fox:"You weren't quite as clever as the fox, were you?",
 rabbit:"Congratulations. You just lost a race against a rabbit.",
 bear:"That bear didn't need a lift. Thanks for the repair work!",
 wolf:"The wolf was crossing the road, not calling a taxi.",
 elk:"That elk had the right of way. Your bumper disagreed.",
 goat:"That goat wasn't kidding. Thanks for the business!",
 coyote:"That coyote isn't paying your repair bill. Drive carefully!"
};
export function wildlifeRecoveryMessage(kind:WildlifeKind){
 return jokes[kind]+" Watch for wildlife on the highway.";
}
export function chooseWildlifeRecovery(point:{x:number;z:number},clear:(pose:CarPose)=>boolean){
 // The tow destination is fixed by distance, not by parked vehicles.
 const station=westRecoveryStations(point.x,point.z)[0];
 if(!station)return null;
 const bay=westFuelGaragePose(station);
 if(clear(bay))return {station,pose:bay};
 // In this single-player world an earlier rental might have been left
 // parked here. Try the other bay positions and then the SAME forecourt.
 const localSlots=[[16.65,28.55],[12.35,28.55],
  [14,21],[-14,21],[-7,21.5],[0,21.5],[7,21.5],
  [-15,10.5],[-7.5,10.5],[0,10.5],[7.5,10.5],[15,10.5]] as const;
 const poses=localSlots.map(([a,b])=>({...westFuelPoint(station,a,b),yaw:bay.yaw}));
 // Never send a player to a different station, even if all positions
 // are reported blocked. The recovery bay is the authoritative destination.
 return {station,pose:poses.find(clear)??bay};
}
// Preview spawn only: start before an existing, dry roadside animal patrol.
// The real moving animal and the normal collision detector still decide impact.
export function wildlifeRecoveryTestPose(station:WestFuelStation,kind?:string,after=false){
 const crossingIds=Array.from({length:Math.ceil(WEST_ROADBLOCK_D/WEST_UNITS_PER_KM)},(_,id)=>id)
  .filter(id=>id*WEST_UNITS_PER_KM+85<WEST_ROADBLOCK_D&&(!after||id*WEST_UNITS_PER_KM+85-12>station.d)&&(!kind||roadsideKinds[id%roadsideKinds.length]===kind))
  .sort((a,b)=>Math.abs(a*WEST_UNITS_PER_KM+85-station.d)-Math.abs(b*WEST_UNITS_PER_KM+85-station.d));
 for(const id of crossingIds){
  const d=id*WEST_UNITS_PER_KM+85,base=westRoadPose(d),side=id%2===0?1:-1,nx=-base.tz,nz=base.tx;
  if(Array.from({length:17},(_,i)=>{const u=i/16,offset=side*(19-38*u),along=Math.sin(u*Math.PI)*3;return {x:base.x+nx*offset+base.tx*along,z:base.z+nz*offset+base.tz*along};}).some(q=>westHighwayWater(q.x,q.z)))continue;
  const r=westRoadPose(d-12),pose={x:r.x-r.tz*.97,z:r.z+r.tx*.97,yaw:Math.atan2(-r.tx,-r.tz)};
  if(westHighwayDrive(pose.x,pose.z)&&!westFuelSolid(pose.x,pose.z,1)&&westRecoveryStations(pose.x,pose.z)[0]?.id===station.id)return {pose,kind:roadsideKinds[id%roadsideKinds.length],crossingId:id};
 }
 return null;
}
export const wildlifeRecoveryTestStation=(number:number)=>westFuelStations[number-1];
