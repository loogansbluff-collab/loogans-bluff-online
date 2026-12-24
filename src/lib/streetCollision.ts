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
import { isInEastBridgeRailZone, isInEastLake } from "./eastLake";
import { SOUTH_WALK_MAX_Z, westAirportAircraftBlocked, westHighwayEndBlocked, isInWestBridgeRailZone, isInWestRiverChannel, isOutsideWestRuralTravelCorridor } from "./westWorld";
import { rentalSolidsBlocked } from "./carRentals";
import { onMarinaSurface,marinaObstacle } from "./marina";
import { onResortRoadWalk,resortParkingObstacle } from "./resortHighway";

const PLAYER_RADIUS=.4;
export function isStreetBlocked(x: number, z: number, ignoreRentalId?: string) {
  if (rentalSolidsBlocked(x,z,PLAYER_RADIUS,ignoreRentalId)) return true;
  if (onMarinaSurface(x,z)) return marinaObstacle(x,z)||resortParkingObstacle(x,z,.05);
  if (onResortRoadWalk(x,z)) return casinoBlocked(x,z)||resortParkingObstacle(x,z,.05);
  if (onSouthAdventure(x,z)) return skywalkBenchBlocked(x,z);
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
