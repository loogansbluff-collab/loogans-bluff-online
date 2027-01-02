import { ranges,rangeHeight,forestMountainHeight } from "./forestTerrain";
import { mainlandSurfaceHeight } from "./mainlandTerrain";
import { goldFlightHeight,inGoldTerrain,goldFootDry,goldRiver } from "./westGoldTrail";
import { inWestTerrain,westTerrainSurface,westHighwayWater,westMedicalRefuelSurfaceHeight } from "./westHighway";
import { gorgeHeight,gorgeCoordinates,gorgeWaterHeight,inGorgeBounds,nearGorgeChannel,GORGE_RIVER_END } from "./northGorge";
import { southLandHeight,nearestSouthRoute,SKY_START_Z,SKY_END_Z } from "./southAdventure";
import { WEST_BRIDGE_WEST_X,WEST_BRIDGE_EAST_X,WEST_BRIDGE_WIDTH,WEST_EXIT_Z,westBridgeRise } from "./westWorld";
import { EAST_BRIDGE_WEST_X,EAST_BRIDGE_EAST_X,EAST_BRIDGE_WIDTH,EAST_BRIDGE_Z,EAST_BRIDGE_DECK_BASE_Y,EAST_BRIDGE_ARCH_HEIGHT } from "./eastLake";
import { BRIDGE_WALK_OUTER } from "./bridgeWalkDimensions";
import { townData } from "@/data/town";
import { sceneFlightObstacleAt,registerFlightBoxes,flightAreaBlocked,type FlightBox,type FlightObstacleKind } from "./flightSceneObstacles";
import { scenicSailboats,scenicMotorboats,isOceanWater,WORLD_SCENERY_EDGE } from "./ocean";
import { marinaBerths } from "./marina";
import { oceanNavigationBuoys } from "./navigationBuoys";
import { getEastLakeField } from "./eastLake";
import { nearRiver } from "./westWorld";
import { HOSPITAL_ROOF_Y } from "./hospitalInterior";

type Point={x:number;y:number;z:number};
// Anchored vessels and navigation buoys use the rendered survey. Vertical
// allowances absorb their small visual bob. Sails are narrow above the hull.
const marineBoxes:FlightBox[]=[];
for(const b of scenicSailboats){
  marineBoxes.push({x:b.x,z:b.z,yaw:b.yaw,hx:4.52*b.scale,hz:1.42*b.scale,low:-.7,high:1.05*b.scale},
    {x:b.x,z:b.z,yaw:b.yaw,hx:3.55*b.scale,hz:.48*b.scale,low:.8*b.scale,high:6.95*b.scale});
}
for(const b of scenicMotorboats)marineBoxes.push({x:b.x,z:b.z,yaw:b.yaw,hx:4.02*b.scale,hz:1.43*b.scale,low:-.6,high:1.45*b.scale});
for(const b of marinaBerths){
  marineBoxes.push({x:b.x,z:b.z,yaw:b.yaw,hx:b.sail?1.5:1.4,hz:b.sail?4.5:3.7,low:-.65,high:b.sail?1.1:1.65});
  if(b.sail)marineBoxes.push({x:b.x,z:b.z,yaw:b.yaw,hx:.5,hz:3.75,low:.8,high:7.55});
}
for(const b of oceanNavigationBuoys)marineBoxes.push({x:b.x,z:b.z,hx:1.14,hz:1.14,low:-.5,high:3.5});
registerFlightBoxes(marineBoxes);

// Ordinary building collision, independent of the special rooftop landing.
registerFlightBoxes(townData.buildings.map(b=>({x:b.position[0],z:b.position[2],hx:(b.id==="LB-HOME-004"?12:b.size[0])/2,hz:(b.id==="LB-HOME-004"?4.8:b.size[2])/2,low:b.position[1],high:b.position[1]+(b.id==="LB-HOSPITAL-001"?HOSPITAL_ROOF_Y:b.size[1]+.35),walkCameraIgnore:b.id==="LB-HOSPITAL-001"})));
export function protectedFlightFloor(x:number,z:number){
  let floor=2.6;
  if(inGoldTerrain(x,z))floor=Math.min(floor,goldRiver(x).y+8);
  if(inGorgeBounds(x,z)){const {s}=gorgeCoordinates(x,z);if(s>=31&&s<=GORGE_RIVER_END)floor=Math.min(floor,gorgeWaterHeight(s)+8);}
  return floor;
}
export function flightGroundHeight(x:number,z:number){
  if(inWestTerrain(x,z))return westMedicalRefuelSurfaceHeight(x,z)??westTerrainSurface(x,z);
  if(inGoldTerrain(x,z))return goldFlightHeight(x,z);
  if(inGorgeBounds(x,z)){
    // Do not fill the excavated gorge with sea-level or original mainland terrain.
    let h=gorgeHeight(x,z);
    for(const r of ranges){const v=rangeHeight(r,x,z);if(v>0)h=Math.max(h,v);}
    if(nearGorgeChannel(x,z,.4))h=Math.max(h,gorgeWaterHeight(gorgeCoordinates(x,z).s));
    return h;
  }
  return Math.max(0,forestMountainHeight(x,z),southLandHeight(x,z),mainlandSurfaceHeight(x,z));
}
function overlaps(yMin:number,yMax:number,deck:number,margin:number,rail=1.45){
  return yMin<=deck+rail+margin&&yMax>=deck-.45-margin;
}
function probe(x:number,z:number,low:number,high:number,margin:number){
  if(flightGroundHeight(x,z)>=low-Math.min(margin,.8))return true;
  if(x>=WEST_BRIDGE_WEST_X-margin&&x<=WEST_BRIDGE_EAST_X+margin&&Math.abs(z-WEST_EXIT_Z)<=Math.max(WEST_BRIDGE_WIDTH/2,BRIDGE_WALK_OUTER)+margin&&overlaps(low,high,.22+westBridgeRise(x),margin))return true;
  if(x>=EAST_BRIDGE_WEST_X-margin&&x<=EAST_BRIDGE_EAST_X+margin&&Math.abs(z-EAST_BRIDGE_Z)<=Math.max(EAST_BRIDGE_WIDTH/2,BRIDGE_WALK_OUTER)+margin){
    const t=Math.max(0,Math.min(1,(x-EAST_BRIDGE_WEST_X)/(EAST_BRIDGE_EAST_X-EAST_BRIDGE_WEST_X)));
    if(overlaps(low,high,EAST_BRIDGE_DECK_BASE_Y+EAST_BRIDGE_ARCH_HEIGHT*Math.sin(Math.PI*t)**2,margin))return true;
  }
  if(z>=SKY_START_Z-margin&&z<=SKY_END_Z+margin){
    const hit=nearestSouthRoute(x,z,8+margin);
    if(hit&&hit.z<=SKY_END_Z+margin&&hit.distance<=hit.width+margin&&overlaps(low,high,hit.y,margin))return true;
  }
  return false;
}
// Conservative body, tail and rotor probes, shared with future gyro templates.
export function flightObstacleAt(p:Point,heading:number,margin=0,kind:FlightObstacleKind="helicopter"){
  if(sceneFlightObstacleAt(p,heading,margin,kind))return true;
  const fx=-Math.sin(heading),fz=-Math.cos(heading),rx=fz,rz=-fx;
  if(kind==="gyro"){
    if(probe(p.x,p.z,p.y-1.72,p.y+.65,margin))return true;
    for(const [forward,side,low,high] of [[1.57,0,-1.72,.6],[-.5,1,-1.72,.55],[-.5,-1,-1.72,.55],[-2.03,0,-1.3,.55],[-3.65,.8,-1.1,.45],[-3.65,-.8,-1.1,.45]]){
      if(probe(p.x+fx*forward+rx*side,p.z+fz*forward+rz*side,p.y+low,p.y+high,margin))return true;
    }
    // Rotor disk has a different height and radius from the helicopter.
    for(let i=0;i<12;i++){
      const a=i*Math.PI/6;
      if(probe(p.x-fx*.35+Math.cos(a)*3.95,p.z-fz*.35+Math.sin(a)*3.95,p.y+1.12,p.y+1.38,margin))return true;
    }
    return false;
  }
  if(probe(p.x,p.z,p.y-1.35,p.y+1.35,margin))return true;
  for(const [forward,side] of [[3,0],[-2,0],[0,1.45],[0,-1.45],[-6.5,0]]){
    if(probe(p.x+fx*forward+rx*side,p.z+fz*forward+rz*side,p.y-(forward===-6.5?.35:1.1),p.y+1.1,margin))return true;
  }
  // Rotors are swept through a disk, not just checked at a blade's current angle.
  for(let i=0;i<8;i++){
    const angle=i*Math.PI/4;
    if(probe(p.x+Math.cos(angle)*5.8,p.z+Math.sin(angle)*5.8,p.y+1.5,p.y+2.2,margin))return true;
  }
  return false;
}
export function sweptFlightObstacle(from:Point,to:Point,heading:number,kind:FlightObstacleKind="helicopter"){
  const dx=to.x-from.x,dy=to.y-from.y,dz=to.z-from.z;
  const steps=Math.max(1,Math.ceil(Math.hypot(dx,dy,dz)/1));
  for(let i=1;i<=steps;i++){
    const t=i/steps;
    if(flightObstacleAt({x:from.x+dx*t,y:from.y+dy*t,z:from.z+dz*t},heading,0,kind))return true;
  }
  return false;
}
// The exact same projected samples, but the warning-only scan can be spread
// across several rendered frames. Actual swept crash detection remains above.
export type FlightWarningScan={p:Point;velocity:Point;heading:number;kind:FlightObstacleKind;steps:number;next:number};
export function beginFlightWarningScan(p:Point,velocity:Point,heading:number,kind:FlightObstacleKind="helicopter"):FlightWarningScan{
  const speed=Math.hypot(velocity.x,velocity.y,velocity.z);
  return {p:{x:p.x,y:p.y,z:p.z},velocity:{...velocity},heading,kind,steps:speed<.1?0:Math.max(1,Math.ceil(speed*2/5)),next:0};
}
export function advanceFlightWarningScan(scan:FlightWarningScan,budget=12):boolean|null{
  const {p,velocity,heading,kind,steps}=scan;
  for(let count=0;count<budget&&scan.next<=steps;count++){
    const i=scan.next++;
    if(i===0){if(flightObstacleAt(p,heading,3,kind))return true;continue;}
    const t=2*i/steps,x=p.x+velocity.x*t,z=p.z+velocity.z*t;
    const y=Math.max(p.y+velocity.y*t,protectedFlightFloor(x,z));
    if(flightObstacleAt({x,y,z},heading,3,kind))return true;
  }
  return scan.next>steps?false:null;
}
export function approachingFlightObstacle(p:Point,velocity:Point,heading:number,kind:FlightObstacleKind="helicopter"){
  const scan=beginFlightWarningScan(p,velocity,heading,kind);
  return advanceFlightWarningScan(scan,scan.steps+1)===true;
}

export function dryFlightGround(x:number,z:number){
  if(inWestTerrain(x,z))return !westHighwayWater(x,z);
  if(inGoldTerrain(x,z))return goldFootDry(x,z);
  if(Math.abs(x)>WORLD_SCENERY_EDGE-10||Math.abs(z)>WORLD_SCENERY_EDGE-10)return false;
  const y=flightGroundHeight(x,z);
  // Water masks describe the shoreline, not an invisible column rising above
  // it. Dry ledges and the graded ridge trail can safely overhang the gorge.
  if(inGorgeBounds(x,z)&&nearGorgeChannel(x,z,.65)&&gorgeHeight(x,z)<=gorgeWaterHeight(gorgeCoordinates(x,z).s)+.30)return false;
  if((nearRiver(x,z,.35)||getEastLakeField(x,z,.35)<=1)&&y<=.22)return false;
  return !isOceanWater(x,z)||y>.20;
}
export function clearMedicalLanding(x:number,z:number,altitude:number,heading=0):number|null{
  const center=flightGroundHeight(x,z);
  if(!dryFlightGround(x,z))return null;
  // Natural high mountain faces and summits are not landing sites until a
  // future surveyed landing platform is added. Low hills and gorge ridges
  // are allowed; the color/material of the ground is irrelevant.
  if(center>65&&(southLandHeight(x,z)>65||ranges.some(r=>rangeHeight(r,x,z)>65)))return null;
  const yaw=heading-Math.PI,c=Math.cos(yaw),s=Math.sin(yaw);
  const at=(side:number,forward:number)=>({x:x+c*side+s*forward,z:z-s*side+c*forward});
  // Only the skid footprint has to be dry and reasonably even. The much
  // wider rotor circle may overhang lower sloping ground or the water's edge.
  const supports=[center];
  for(const side of [-1.2,0,1.2])for(const forward of [-2.1,0,2.1]){
    const p=at(side,forward);if(!dryFlightGround(p.x,p.z))return null;
    supports.push(flightGroundHeight(p.x,p.z));
  }
  const y=Math.max(...supports);
  if(y-Math.min(...supports)>1.35||altitude<y+1.75)return null;
  const exit=at(2.65,1.736);
  if(!dryFlightGround(exit.x,exit.z)||Math.abs(flightGroundHeight(exit.x,exit.z)-y)>1.65)return null;
  // Reject terrain rising into the rotor, not ordinary grass variation
  // beneath it. Check the real tail direction separately.
  for(const r of [3.0,5.9])for(let i=0;i<16;i++){
    const a=i*Math.PI/8;
    if(flightGroundHeight(x+Math.cos(a)*r,z+Math.sin(a)*r)>y+3.0)return null;
  }
  for(const f of [-3.5,-5,-6.5,3]){
    const p=at(0,f);
    if(flightGroundHeight(p.x,p.z)>y+(f===3?.7:1.1))return null;
  }
  // The rotor/airframe must have a clear descent and takeoff column. Trees,
  // signs, vessels and buildings still use the actual registered obstacles.
  const radius=6.05,high=Math.max(altitude+2.2,y+25);
  if(flightAreaBlocked(x,z,radius,y+.12,high))return null;
  const tail=at(0,-6.5);
  if(flightAreaBlocked(tail.x,tail.z,.55,y+.55,high))return null;
  if(flightAreaBlocked(exit.x,exit.z,.38,flightGroundHeight(exit.x,exit.z)+.12,flightGroundHeight(exit.x,exit.z)+1.9))return null;
  if(x>=WEST_BRIDGE_WEST_X-radius&&x<=WEST_BRIDGE_EAST_X+radius&&Math.abs(z-WEST_EXIT_Z)<=WEST_BRIDGE_WIDTH/2+radius)return null;
  if(x>=EAST_BRIDGE_WEST_X-radius&&x<=EAST_BRIDGE_EAST_X+radius&&Math.abs(z-EAST_BRIDGE_Z)<=EAST_BRIDGE_WIDTH/2+radius)return null;
  const sky=nearestSouthRoute(x,z,radius+6);
  if(sky&&sky.z<=SKY_END_Z+radius&&sky.distance<=sky.width+radius)return null;
  return y;
}
export function remoteFootClear(x:number,z:number,fromY:number){
  if(!dryFlightGround(x,z))return false;
  const y=flightGroundHeight(x,z);
  return Math.abs(y-fromY)<.55&&!flightAreaBlocked(x,z,.37,y+.12,y+1.9);
}


