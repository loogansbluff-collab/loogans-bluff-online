import { ranges,rangeHeight,forestMountainHeight } from "./forestTerrain";
import { mainlandSurfaceHeight } from "./mainlandTerrain";
import { gorgeHeight,gorgeCoordinates,gorgeWaterHeight,inGorgeBounds,nearGorgeChannel,GORGE_RIVER_END } from "./northGorge";
import { southLandHeight,nearestSouthRoute,SKY_START_Z,SKY_END_Z } from "./southAdventure";
import { WEST_BRIDGE_WEST_X,WEST_BRIDGE_EAST_X,WEST_BRIDGE_WIDTH,WEST_EXIT_Z,westBridgeRise } from "./westWorld";
import { EAST_BRIDGE_WEST_X,EAST_BRIDGE_EAST_X,EAST_BRIDGE_WIDTH,EAST_BRIDGE_Z,EAST_BRIDGE_DECK_BASE_Y,EAST_BRIDGE_ARCH_HEIGHT } from "./eastLake";
import { BRIDGE_WALK_OUTER } from "./bridgeWalkDimensions";
import { townData } from "@/data/town";

type Point={x:number;y:number;z:number};
// Camera/aircraft clearance above protected buildings is independent of terrain
// collision. The canyon is intentionally flyable below the town's ground level.
const buildings=townData.buildings.map(b=>({x:b.position[0],z:b.position[2],hx:b.size[0]/2+13,hz:b.size[2]/2+13,top:b.position[1]+b.size[1]+(b.id==="LB-HOSPITAL-001"?4:0)+10}));
export function protectedFlightFloor(x:number,z:number){
  let floor=x>=-55&&x<=55&&z>=-210&&z<=50?22:8;
  if(inGorgeBounds(x,z)){
    const {s}=gorgeCoordinates(x,z);
    if(s>=31&&s<=GORGE_RIVER_END)floor=Math.min(floor,gorgeWaterHeight(s)+8);
  }
  for(const b of buildings)if(Math.abs(x-b.x)<=b.hx&&Math.abs(z-b.z)<=b.hz)floor=Math.max(floor,b.top);
  return floor;
}
function surface(x:number,z:number){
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
  if(surface(x,z)>=low-margin)return true;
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
export function flightObstacleAt(p:Point,heading:number,margin=0){
  const fx=-Math.sin(heading),fz=-Math.cos(heading),rx=fz,rz=-fx;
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
export function sweptFlightObstacle(from:Point,to:Point,heading:number){
  const dx=to.x-from.x,dy=to.y-from.y,dz=to.z-from.z;
  const steps=Math.max(1,Math.ceil(Math.hypot(dx,dy,dz)/1));
  for(let i=1;i<=steps;i++){
    const t=i/steps;
    if(flightObstacleAt({x:from.x+dx*t,y:from.y+dy*t,z:from.z+dz*t},heading))return true;
  }
  return false;
}
export function approachingFlightObstacle(p:Point,velocity:Point,heading:number){
  const speed=Math.hypot(velocity.x,velocity.y,velocity.z);
  // Nearby clearance and two seconds of projected travel; samples overlap
  // to avoid skipping thin bridge decks when flying at maximum speed.
  if(flightObstacleAt(p,heading,3))return true;
  if(speed<.1)return false;
  const steps=Math.max(1,Math.ceil(speed*2/5));
  for(let i=1;i<=steps;i++){
    const t=2*i/steps,x=p.x+velocity.x*t,z=p.z+velocity.z*t;
    const y=Math.max(p.y+velocity.y*t,protectedFlightFloor(x,z));
    if(flightObstacleAt({x,y,z},heading,3))return true;
  }
  return false;
}
