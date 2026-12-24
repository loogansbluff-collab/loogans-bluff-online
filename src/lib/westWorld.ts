import { RING_EDGE_X, STREET_WIDTH } from "./streetDimensions";
import { CatmullRomCurve3, Vector3 } from "three";

export const WEST_GROUND_MIN_X = -260;
export const WEST_GROUND_MAX_X = -198;
export const WEST_AERIAL_MIN_X = -550;
export const EAST_AERIAL_MAX_X = 394;
export const WEST_WALK_MIN_X = -550;
export const EAST_WALK_MAX_X = 399;
export const NORTH_WALK_MIN_Z = -355;
export const SOUTH_WALK_MAX_Z = 197;

export const WEST_EXIT_Z = -51;
export const WEST_APPROACH_START_X = -RING_EDGE_X;
export const WEST_APPROACH_END_X = -58.5;
export const WEST_APPROACH_WIDTH = STREET_WIDTH;

export const WEST_BRIDGE_EAST_X = WEST_APPROACH_END_X;
export const WEST_BRIDGE_WEST_X = WEST_BRIDGE_EAST_X - 42;
export const WEST_BRIDGE_WIDTH = STREET_WIDTH;
const WEST_BRIDGE_WALK_HALF_WIDTH = WEST_BRIDGE_WIDTH / 2 - 0.55;
const span = WEST_BRIDGE_EAST_X - WEST_BRIDGE_WEST_X;
const rise = 6.5;

// Match the lake crossing's sin² profile, meeting both trails flush with zero slope.
export function westBridgeRise(x: number) {
  if (x <= WEST_BRIDGE_WEST_X || x >= WEST_BRIDGE_EAST_X) return 0;
  return rise * Math.sin(Math.PI * (x - WEST_BRIDGE_WEST_X) / span) ** 2;
}

export function westBridgePitch(x: number, facingX: number) {
  if (x <= WEST_BRIDGE_WEST_X || x >= WEST_BRIDGE_EAST_X) return 0;
  const slope = rise * Math.PI / span * Math.sin(2 * Math.PI * (x - WEST_BRIDGE_WEST_X) / span);
  return 0.65 * Math.atan(slope * facingX);
}

export const WEST_FAR_TRAIL_START_X = WEST_BRIDGE_WEST_X;
export const WEST_FAR_TRAIL_END_X = -116;
export const WEST_FAR_TRAIL_WIDTH = STREET_WIDTH;

export const COUNTRY_WEST_ROAD_POINTS = [
  [-116, -51], [-126, -51], [-138, -46], [-149, -39],
  [-159, -29], [-168, -18], [-179, -2], [-191, 7],
  [-207, 5], [-220, -14], [-230, -43], [-245, -56],
  [-263, -53], [-281, -31], [-287, -1], [-302, 20],
  [-322, 21], [-338, 6], [-348, -24], [-365, -43],
  [-383, -39], [-397, -17], [-401, 10], [-413, 34],
  [-436, 39], [-454, 23], [-465, -9], [-481, -31],
  [-502, -32], [-523, -15], [-540, -15],
] as const;
export const COUNTRY_WEST_ROAD_WIDTH = STREET_WIDTH;
export const COUNTRY_WEST_ROAD_SAMPLE_COUNT = 720;
export const COUNTRY_WEST_CLEARING_CENTER: [number, number] = [-182, 8];
export const COUNTRY_WEST_CLEARING_RADIUS = 11;

export const COUNTRY_WEST_HOUSE_CENTER: [number, number] = [-183, 7];
export const COUNTRY_WEST_HOUSE_SIZE: [number, number] = [7, 5.5];
export const COUNTRY_WEST_DRIVEWAY_START: [number, number] = [-168, -18];
export const COUNTRY_WEST_DRIVEWAY_END: [number, number] = [-181.2, 3.8];
export const COUNTRY_WEST_DRIVEWAY_WIDTH = 1.45;
const COUNTRY_WEST_HOUSE_COLLISION_PADDING = 0.45;

export const COUNTRY_WEST_ROADBLOCK_T = 0.78;
export const COUNTRY_WEST_ROADBLOCK_WIDTH = 5.2;
export const COUNTRY_WEST_ROADBLOCK_DEPTH = 0.7;
const COUNTRY_WEST_ROADBLOCK_COLLISION_PADDING = 0.55;

// The original reach retains its knot spacing and width phase under the bridge.
const northernReach = [
  [-555, -605], [-488, -577], [-420, -549], [-352, -521],
  [-284, -493], [-220, -468], [-158, -447], [-108, -421],
  [-82, -386], [-80, -347], [-77, -302], [-85, -258],
] as const;
export const WEST_RIVER_POINTS = [
  ...northernReach,
  [-82, -209],
  [-79, -160],
  [-84, -112],
  [-78, -62],
  [-83, -12],
  [-79, 40],
  [-85, 92],
  [-81, 138],
  [-84, 178],
  [-86, 198.4],
] as const;

export const WEST_RIVER_MIN_WIDTH = 9.5;
export const WEST_RIVER_MAX_WIDTH = 12;
export const WEST_RIVER_BANK_WIDTH = 2.4;
export const WEST_RIVER_SAMPLE_COUNT = (WEST_RIVER_POINTS.length - 1) * 12;

const RIVER_COLLISION_PADDING = 0.7;
const WEST_RURAL_CORRIDOR_PADDING = 0.55;

function distanceToSegment(
  x: number,
  z: number,
  startX: number,
  startZ: number,
  endX: number,
  endZ: number,
) {
  const dx = endX - startX;
  const dz = endZ - startZ;
  const lengthSq = dx * dx + dz * dz;
  if (lengthSq === 0) return Math.hypot(x - startX, z - startZ);

  const t = Math.max(0, Math.min(1, ((x - startX) * dx + (z - startZ) * dz) / lengthSq));
  const closestX = startX + dx * t;
  const closestZ = startZ + dz * t;
  return Math.hypot(x - closestX, z - closestZ);
}

export function getCountryWestRoadCurve() {
  return new CatmullRomCurve3(
    COUNTRY_WEST_ROAD_POINTS.map(([x, z]) => new Vector3(x, 0, z)),
    false,
    "centripetal",
  );
}

export function getCountryWestRoadblockPose() {
  const [startX, startZ] = COUNTRY_WEST_DRIVEWAY_START;
  const [endX, endZ] = COUNTRY_WEST_DRIVEWAY_END;
  const x = startX + (endX - startX) * COUNTRY_WEST_ROADBLOCK_T;
  const z = startZ + (endZ - startZ) * COUNTRY_WEST_ROADBLOCK_T;
  const tangent = new Vector3(endX - startX, 0, endZ - startZ).normalize();
  return {
    x,
    z,
    rotationY: Math.atan2(tangent.x, tangent.z),
  };
}

export function getWestRiverCurve() {
  return new CatmullRomCurve3(
    WEST_RIVER_POINTS.map(([x, z]) => new Vector3(x, 0, z)),
    false,
    "catmullrom",
    0.5,
  );
}

export function getWestRiverWidth(t: number) {
  const originalT = (t * (WEST_RIVER_POINTS.length - 1) - northernReach.length) / 8;
  const wave = 0.5 + 0.5 * Math.sin(originalT * Math.PI * 4.2 + 0.65);
  return WEST_RIVER_MIN_WIDTH + (WEST_RIVER_MAX_WIDTH - WEST_RIVER_MIN_WIDTH) * wave;
}

export function isInCountryWestHouse(x: number, z: number) {
  const [houseX, houseZ] = COUNTRY_WEST_HOUSE_CENTER;
  const [width, depth] = COUNTRY_WEST_HOUSE_SIZE;
  return (
    Math.abs(x - houseX) < width / 2 + COUNTRY_WEST_HOUSE_COLLISION_PADDING &&
    Math.abs(z - houseZ) < depth / 2 + COUNTRY_WEST_HOUSE_COLLISION_PADDING
  );
}

export function isInCountryWestRoadblock(x: number, z: number) {
  const pose = getCountryWestRoadblockPose();
  const dx = x - pose.x;
  const dz = z - pose.z;
  const cos = Math.cos(pose.rotationY);
  const sin = Math.sin(pose.rotationY);
  const localX = dx * cos - dz * sin;
  const localZ = dx * sin + dz * cos;

  return (
    Math.abs(localX) < COUNTRY_WEST_ROADBLOCK_WIDTH / 2 + COUNTRY_WEST_ROADBLOCK_COLLISION_PADDING &&
    Math.abs(localZ) < COUNTRY_WEST_ROADBLOCK_DEPTH / 2 + COUNTRY_WEST_ROADBLOCK_COLLISION_PADDING
  );
}

// Cache a single arc-length survey for geometry, collision and tree clearance.
const countryCurve = getCountryWestRoadCurve();
countryCurve.arcLengthDivisions = 2600;
export const countryWestRoadLength = countryCurve.getLength();
export const countryWestRoadSamples = Array.from({length: COUNTRY_WEST_ROAD_SAMPLE_COUNT+1},
  (_,i)=>countryCurve.getPointAt(i/COUNTRY_WEST_ROAD_SAMPLE_COUNT));
export function countryWestRoadPose(distance:number) {
  const t=Math.max(0,Math.min(1,distance/countryWestRoadLength));
  return {point:countryCurve.getPointAt(t),tangent:countryCurve.getTangentAt(t)};
}
export function nearCountryWestRoad(x:number,z:number,padding=0) {
  const radius=COUNTRY_WEST_ROAD_WIDTH/2+padding;
  if(x > -116+radius || x < -540-radius || z < -60-radius || z > 45+radius) return false;
  for(let i=1;i<countryWestRoadSamples.length;i++){
    const a=countryWestRoadSamples[i-1],b=countryWestRoadSamples[i];
    if(x<Math.min(a.x,b.x)-radius || x>Math.max(a.x,b.x)+radius ||
       z<Math.min(a.z,b.z)-radius || z>Math.max(a.z,b.z)+radius)continue;
    if(distanceToSegment(x,z,a.x,a.z,b.x,b.z)<=radius)return true;
  }
  return false;
}
export function isOutsideWestRuralTravelCorridor(x: number, z: number) {
  if (x > WEST_BRIDGE_WEST_X - 0.35) return false;
  const onFarTrail =
    x <= WEST_FAR_TRAIL_START_X + WEST_RURAL_CORRIDOR_PADDING &&
    x >= WEST_FAR_TRAIL_END_X - WEST_RURAL_CORRIDOR_PADDING &&
    Math.abs(z - WEST_EXIT_Z) <= WEST_FAR_TRAIL_WIDTH / 2 + WEST_RURAL_CORRIDOR_PADDING;
  return !onFarTrail && !nearCountryWestRoad(x,z,WEST_RURAL_CORRIDOR_PADDING);
}

export function isOnWestBridgeDeck(x: number, z: number) {
  return (
    x <= WEST_BRIDGE_EAST_X + 0.35 &&
    x >= WEST_BRIDGE_WEST_X - 0.35 &&
    Math.abs(z - WEST_EXIT_Z) <= WEST_BRIDGE_WALK_HALF_WIDTH
  );
}

export function isInWestBridgeRailZone(x: number, z: number) {
  if (x > WEST_BRIDGE_EAST_X + 0.35 || x < WEST_BRIDGE_WEST_X - 0.35) return false;
  const side = Math.abs(z - WEST_EXIT_Z);
  // Keep the existing travel boundary away from the crossing. Extending the
  // ramp into town must not create an invisible wall along the entire bank.
  return side > WEST_BRIDGE_WALK_HALF_WIDTH && (side <= WEST_BRIDGE_WIDTH / 2 + 0.7 || x <= -70.5);
}

// Cache the same centreline samples used to draw the river, including its bend.
const channel = getWestRiverCurve();
export const riverSamples = Array.from({ length: WEST_RIVER_SAMPLE_COUNT + 1 }, (_, i) => {
  const t = i / WEST_RIVER_SAMPLE_COUNT;
  const { x, z } = channel.getPoint(t);
  return { x, z, radius: getWestRiverWidth(t) / 2 };
});

export function nearRiver(x: number, z: number, padding: number) {
  for (let i = 1; i < riverSamples.length; i++) {
    const a = riverSamples[i - 1], b = riverSamples[i];
    const max = Math.max(a.radius, b.radius) + padding;
    if (z < a.z - max || z > b.z + max ||
        x < Math.min(a.x,b.x) - max || x > Math.max(a.x,b.x) + max) continue;
    const dx = b.x - a.x, dz = b.z - a.z;
    const t = Math.max(0, Math.min(1, ((x-a.x)*dx + (z-a.z)*dz) / (dx*dx + dz*dz)));
    const radius = a.radius + (b.radius - a.radius) * t + padding;
    if ((x-a.x-dx*t)**2 + (z-a.z-dz*t)**2 <= radius ** 2) return true;
  }
  return false;
}

export function isInWestRiverChannel(x: number, z: number) {
  return !isOnWestBridgeDeck(x, z) && nearRiver(x, z, RIVER_COLLISION_PADDING);
}
