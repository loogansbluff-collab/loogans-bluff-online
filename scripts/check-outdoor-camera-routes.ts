// Survey-based camera regression. It tests the same clearance calculation as
// ThirdPersonView against real terrain and statically indexed scenery.
// Mounted scene meshes/trees and visual transitions still need a live playtest.
import assert from "node:assert/strict";
import { townData } from "../src/data/town";
import { clearWalkBoom, needsEyeView, WALK_BOOM } from "../src/lib/thirdPersonCamera";
import { flightAreaBlocked } from "../src/lib/flightSceneObstacles";
import { flightGroundHeight } from "../src/lib/flightObstacles";
import { hospitalCameraBlocked } from "../src/lib/hospitalCamera";
import { isStreetBlocked } from "../src/lib/streetCollision";
import { trailPaths } from "../src/lib/riverTrail";
import { southRoute, southAdventureHeight } from "../src/lib/southAdventure";
import { airportTrailSections } from "../src/lib/airportFootpath";
import { goldWalkHeight, goldPath, goldFeature, GOLD_COUNT, goldDen } from "../src/lib/westGoldTrail";
import { westGroundHeight, westLots } from "../src/lib/westHighway";
import { gorgeHeight } from "../src/lib/northGorge";
import { bridgeWalkLift } from "../src/lib/bridgePedestrian";
import { BRIDGE_WALK_CENTER } from "../src/lib/bridgeWalkDimensions";
import { getEastBridgeDeckHeight, EAST_BRIDGE_EAST_X, EAST_BRIDGE_WEST_X, EAST_BRIDGE_Z } from "../src/lib/eastLake";
import { WEST_BRIDGE_EAST_X, WEST_BRIDGE_WEST_X, WEST_EXIT_Z, isOnWestBridgeDeck, westBridgeRise } from "../src/lib/westWorld";
import { golfHeight } from "../src/lib/golf";
import { marinaHeight } from "../src/lib/marina";
import { hospitalRampHeight } from "../src/lib/northFacilities";
import { hospitalGroundHeight } from "../src/lib/hospitalInterior";

type Point = { x: number; z: number };
function eyeY(x: number, z: number) {
  // Match the stationary StreetControls eye height, including raised decks.
  return goldWalkHeight(x,z) + westGroundHeight(x,z)
    + (isOnWestBridgeDeck(x,z) ? westBridgeRise(x) : 0)
    + southAdventureHeight(x,z) + gorgeHeight(x,z) + townData.streetSpawn[1]
    + bridgeWalkLift(x,z) + golfHeight(x,z) + marinaHeight(x,z)
    + hospitalRampHeight(x,z) + hospitalGroundHeight(x,z) + getEastBridgeDeckHeight(x,z);
}
let tested = 0, terrainFallbacks = 0;
function scan(name: string, points: readonly Point[], steepTerrainAllowed = false) {
  let count = 0, fallbackCount = 0, oldBoundaryFallbacks = 0, skipped = 0;
  for (const {x,z} of points) {
    if (isStreetBlocked(x,z)) { skipped++; continue; }
    const y = eyeY(x,z);
    for (let direction = 0; direction < 8; direction++) {
      const yaw = direction * Math.PI / 4;
      const boom = clearWalkBoom(x,z,yaw,(px,pz,distance) => {
        const h = y + 1.45 * distance / WALK_BOOM;
        return flightAreaBlocked(px,pz,.24,h-.24,h+.24,true) || hospitalCameraBlocked(px,pz,.24,h-.24,h+.24,x,y,z,true) || flightGroundHeight(px,pz)>h-.24;
      });
      const oldBoom = clearWalkBoom(x,z,yaw,(px,pz)=>isStreetBlocked(px,pz));
      if (needsEyeView(oldBoom,false)) oldBoundaryFallbacks++;
      if (needsEyeView(boom,false)) {
        fallbackCount++;
        assert.ok(steepTerrainAllowed, name + ": unexpected fallback at " + x + "," + z);
        const terrainOnly = clearWalkBoom(x,z,yaw,(px,pz,distance)=>
          flightGroundHeight(px,pz)>y+1.45*distance/WALK_BOOM-.24);
        assert.ok(needsEyeView(terrainOnly,false), name + ": fallback must be due to real terrain");
      }
      count++;
    }
  }
  assert.ok(count>0,name + ": no walkable samples");
  tested+=count;terrainFallbacks+=fallbackCount;
  console.log(name,{count,skipped,oldBoundaryFallbacks,fallbackCount});
}
function sample<T>(points: readonly T[], target=80) {
  return points.filter((_,i)=>i%Math.max(1,Math.floor(points.length/target))===0);
}
trailPaths.forEach((p,i)=>scan("river walk "+i,sample(p)));
scan("skywalk and storm trail",sample(southRoute,100));
airportTrailSections.forEach((p,i)=>scan("airport/hospital path "+i,sample(p,40)));
for(const b of [
  {name:"west bridge",a:WEST_BRIDGE_WEST_X,b:WEST_BRIDGE_EAST_X,z:WEST_EXIT_Z},
  {name:"east bridge",a:EAST_BRIDGE_WEST_X,b:EAST_BRIDGE_EAST_X,z:EAST_BRIDGE_Z},
]) scan(b.name,Array.from({length:41},(_,i)=>({x:b.a+(b.b-b.a)*i/40,z:b.z+BRIDGE_WALK_CENTER})));
const gold: Point[] = [], dens: Point[] = [];
for(let i=0;i<GOLD_COUNT;i+=Math.max(1,Math.floor(GOLD_COUNT/80))) {
  const f=goldFeature(i);
  for(const x of [f.x-16,f.x,f.x+16]) gold.push({x,z:goldPath(x).z});
  const den=goldDen(i);
  if(den) dens.push(...sample(den.samples,5));
}
scan("Gold Rush Trail and footbridges",gold);
scan("animal den side trails",dens,true);
scan("West Highway",sample(westLots,80).map(p=>({x:p.roadX,z:p.roadZ})));
console.log({tested,terrainFallbacks,thirdPerson:tested-terrainFallbacks});
