import { townData } from "@/data/town";
import { onRiverTrail, trailBlocked } from "./riverTrail";
import { onSouthAdventure, skywalkBenchBlocked } from "./southAdventure";
import { RING_EDGE_X } from "./streetDimensions";
import { stopPostBlocked } from "./streetLayout";
import { townDecorBlocked } from "./townDecor";
import { offResortPath } from "./resortPaths";
import { casinoBlocked } from "./casino";
import { golfBlocked } from "./golf";
import { inResortPlanting } from "./resort";
import { EAST_BRIDGE_EAST_X, EAST_BRIDGE_Z, EAST_BRIDGE_WALK_HALF_WIDTH, isInEastBridgeRailZone, isInEastLake } from "./eastLake";
import { SOUTH_WALK_MAX_Z, westAirportAircraftBlocked, westHighwayEndBlocked, isInWestBridgeRailZone, isInWestRiverChannel, isOutsideWestRuralTravelCorridor } from "./westWorld";
import { rentalLot, rentalSolidsBlocked } from "./carRentals";
import { onMarinaSurface,marinaObstacle } from "./marina";
import { onResortRoadWalk,resortParkingObstacle,casinoWalkwayObstacle } from "./resortHighway";

import { onNorthFacilityWalk } from "./northFacilities";
import { onGyroPedestrianSurface } from "./gyroPads";
import { onBridgePedestrianRoute, onBridgeTrafficSpan } from "./bridgePedestrian";
import { onAirportFootpath, airportHighwayRestricted } from "./airportFootpath";
import { onPerimeterFootpath, PERIMETER_WALK_OUTER, PERIMETER_NORTH, PERIMETER_SOUTH } from "./perimeterSidewalks";

const PLAYER_RADIUS=.4;
// Include the east boulevard and the west-facing Bluff Tunes doorway,
// but never allow a pedestrian to shortcut across the eastern countryside.
const EAST_TOWN_WALK_EDGE=RING_EDGE_X+4.5;
// The only pedestrian opening in the existing curbs is the west driveway.
function onRentalPedestrianSurface(x:number,z:number) {
  const a=rentalLot, inset=.25;
  return (x>=a.minX+inset&&x<=a.maxX-inset&&z>=a.minZ+inset&&z<=a.maxZ-inset) ||
    (x>=37.55&&x<=a.minX+.5&&Math.abs(z-a.entranceZ)<=2.1-inset);
}
function offEastTownFootpath(x:number,z:number) {
  if(x>=EAST_BRIDGE_EAST_X)return false;
  if(x<=EAST_TOWN_WALK_EDGE){
    if(x<=RING_EDGE_X+PERIMETER_WALK_OUTER||z<PERIMETER_NORTH||z>PERIMETER_SOUTH)return false;
    if(onPerimeterFootpath(x,z)||Math.abs(z+157)<2.0||onRentalPedestrianSurface(x,z))return false;
    return Math.abs(z-EAST_BRIDGE_Z)>EAST_BRIDGE_WALK_HALF_WIDTH;
  }
  if(onRentalPedestrianSurface(x,z))return false;
  return Math.abs(z-EAST_BRIDGE_Z)>EAST_BRIDGE_WALK_HALF_WIDTH;
}
export function isStreetBlocked(x: number, z: number, ignoreRentalId?: string) {
  if (rentalSolidsBlocked(x,z,PLAYER_RADIUS,ignoreRentalId)||westAirportAircraftBlocked(x,z)) return true;
  if(ignoreRentalId===undefined){
    if(onBridgePedestrianRoute(x,z)||onAirportFootpath(x,z))return false;
    if(onBridgeTrafficSpan(x,z)||airportHighwayRestricted(x,z))return true;
  }
  if (onNorthFacilityWalk(x,z)||onGyroPedestrianSurface(x,z,.10)) return false;
  if (onMarinaSurface(x,z)) return marinaObstacle(x,z)||resortParkingObstacle(x,z,.05);
  if (onResortRoadWalk(x,z)) return casinoBlocked(x,z)||resortParkingObstacle(x,z,.05)||casinoWalkwayObstacle(x,z);
  if (onSouthAdventure(x,z)) return skywalkBenchBlocked(x,z);
  if (ignoreRentalId===undefined && offEastTownFootpath(x,z)) return true;
  // Extending the global walk bounds must never unlock the lake or mountains.
  if (z > SOUTH_WALK_MAX_Z) return true;
  if (trailBlocked(x,z)) return true;
  if (townDecorBlocked(x, z, PLAYER_RADIUS) || stopPostBlocked(x, z, PLAYER_RADIUS)) return true;
  if (offResortPath(x,z) || casinoBlocked(x,z)) return true;
  if (inResortPlanting(x,z) || golfBlocked(x,z)) return true;
  if (isInEastBridgeRailZone(x, z)) return true;
  if (isInEastLake(x, z)) return true;
  if (isInWestRiverChannel(x, z)||westAirportAircraftBlocked(x,z)||westHighwayEndBlocked(x,z)) return true;
  // A surveyed bank trail is outside the old bridge rail and rural travel
  // envelopes; actual river water, buildings and fixtures were checked above.
  if (x < -RING_EDGE_X && onRiverTrail(x,z)) return false;
  if (isInWestBridgeRailZone(x, z)) return true;
  if (isOutsideWestRuralTravelCorridor(x, z)) return true;

  return townData.buildings.some((building) => {
    const [buildingX, , buildingZ] = building.position;
    // The redesigned motel is wider than its original residential lot data.
    // Match its rendered solid body without changing property or doorway logic.
    const [width, , depth] =
      building.id === "LB-HOME-004" ? [12, 3.9, 4.8] : building.size;
    return (
      Math.abs(x - buildingX) < width / 2 + PLAYER_RADIUS &&
      Math.abs(z - buildingZ) < depth / 2 + PLAYER_RADIUS
    );
  });
}
