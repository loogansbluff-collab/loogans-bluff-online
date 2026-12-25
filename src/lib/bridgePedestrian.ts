import { WEST_BRIDGE_WEST_X, WEST_BRIDGE_EAST_X, WEST_EXIT_Z } from "./westWorld";
import { EAST_BRIDGE_WEST_X, EAST_BRIDGE_EAST_X, EAST_BRIDGE_PATH_WEST_X, EAST_BRIDGE_Z } from "./eastLake";
import { BRIDGE_WALK_CENTER, BRIDGE_WALK_LIFT, bridgeWalkOffset } from "./bridgeWalkDimensions";
export const WEST_WALK_FAR_X=WEST_BRIDGE_WEST_X-11.5;
export const WEST_WALK_TOWN_X=WEST_BRIDGE_EAST_X+6.65;
export const EAST_WALK_FAR_X=EAST_BRIDGE_EAST_X+4;
export function onBridgePedestrianRoute(x:number,z:number){
  const west=z-WEST_EXIT_Z,east=z-EAST_BRIDGE_Z;
  if(x>=WEST_WALK_FAR_X-.06&&x<=WEST_WALK_TOWN_X+.06&&bridgeWalkOffset(west))return true;
  if(x>=EAST_BRIDGE_PATH_WEST_X&&x<=EAST_WALK_FAR_X+.06&&
    (bridgeWalkOffset(east)||(x>EAST_BRIDGE_EAST_X+.45&&east>=1.7&&east<=3.6)))return true;
  return false;
}
export function onBridgeTrafficSpan(x:number,z:number){
  return (x>=WEST_BRIDGE_WEST_X&&x<=WEST_BRIDGE_EAST_X&&Math.abs(z-WEST_EXIT_Z)<=2.25)||
    (x>=EAST_BRIDGE_WEST_X&&x<=EAST_BRIDGE_EAST_X&&Math.abs(z-EAST_BRIDGE_Z)<=2.25);
}
export function bridgeSafeExit(x:number,z:number){
  if(!onBridgeTrafficSpan(x,z))return null;
  return {x,z:(x<0?WEST_EXIT_Z:EAST_BRIDGE_Z)+BRIDGE_WALK_CENTER};
}
export function bridgeWalkLift(x:number,z:number){
  return onBridgePedestrianRoute(x,z)?BRIDGE_WALK_LIFT:0;
}
