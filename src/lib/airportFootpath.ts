import { WEST_WALK_FAR_X } from "./bridgePedestrian";
import { BRIDGE_WALK_CENTER } from "./bridgeWalkDimensions";
import { WEST_EXIT_Z, WEST_FAR_TRAIL_END_X, WEST_AIRPORT_JUNCTION_DISTANCE, COUNTRY_WEST_ROAD_WIDTH, countryWestRoadPose, countryWestRoadLength, westAirport, WEST_BRIDGE_WEST_X, nearestCountryWestRoad } from "./westWorld";
import { hospitalJunction,facilityRoads,offsetFacilityRoadFootpath,onHospitalAccessRoad,northFacilityLots,FACILITY_FOOTPATH_WIDTH } from "./northFacilities";
export type FootPoint={x:number;z:number};
export const AIRPORT_PATH_WIDTH=FACILITY_FOOTPATH_WIDTH;
const half=COUNTRY_WEST_ROAD_WIDTH/2;
const pathOffset=(d:number)=>BRIDGE_WALK_CENTER+(4.4-BRIDGE_WALK_CENTER)*Math.min(1,d/15);
// Stay on the same side as the bridge footway using the negative road normal.
function shoulder(d:number,offset:number):FootPoint{
  const {point,tangent}=countryWestRoadPose(d);
  const nx=d===0?0:-tangent.z,nz=d===0?-1:tangent.x;
  return {x:point.x+nx*offset,z:point.z+nz*offset};
}
// Cross on the town side of the T-junction, not through its turning area.
const crossDistance=WEST_AIRPORT_JUNCTION_DISTANCE-7.5;
const survey=countryWestRoadPose(crossDistance);
export const airportPathCrossing={
  x:survey.point.x,z:survey.point.z,tx:survey.tangent.x,tz:survey.tangent.z,
  nx:-survey.tangent.z,nz:survey.tangent.x,distance:crossDistance,halfWidth:half,
};
const southEdge=shoulder(crossDistance,-half),northEdge=shoulder(crossDistance,half),north=shoulder(crossDistance,4.4);
const count=Math.ceil(crossDistance/.85);
const primary:FootPoint[]=[
  {x:WEST_WALK_FAR_X,z:WEST_EXIT_Z+BRIDGE_WALK_CENTER},
  {x:WEST_FAR_TRAIL_END_X,z:WEST_EXIT_Z+BRIDGE_WALK_CENTER},
  ...Array.from({length:count},(_,i)=>{const d=(i+1)*crossDistance/count;return shoulder(d,-pathOffset(d));}),
  southEdge,
];
const a=westAirport,accessX=a.junctionX+4.6;
const approach:FootPoint[]=[
  northEdge,north,{x:accessX+.7,z:Math.min(north.z-2,a.junctionZ-5.2)},
  {x:accessX,z:a.junctionZ-8.2},{x:accessX,z:a.maxZ},
];
// Keep pedestrian access to the hospital turnoff via a separate crossing.
const hospitalHit=nearestCountryWestRoad(hospitalJunction.x,hospitalJunction.z,8);
const hospitalDistance=Math.max(5,(hospitalHit?.along??35)-13);
const hs=countryWestRoadPose(hospitalDistance);
export const hospitalPathCrossing={x:hs.point.x,z:hs.point.z,tx:hs.tangent.x,tz:hs.tangent.z,
  nx:-hs.tangent.z,nz:hs.tangent.x,distance:hospitalDistance,halfWidth:half};
const hSouth=shoulder(hospitalDistance,-half),hNorth=shoulder(hospitalDistance,half);
const hospitalSouth=[shoulder(hospitalDistance,-pathOffset(hospitalDistance)),hSouth];
// The crossing lands on the east side of the hospital turnoff, away from
// turning traffic. Follow the same surveyed centreline at a safe offset.
const hospitalShoulder=offsetFacilityRoadFootpath(facilityRoads[0],1,12);
const hospitalTrailEnd=hospitalShoulder[hospitalShoulder.length-1];
const hospitalNorth=[hNorth,shoulder(hospitalDistance,4.4),...hospitalShoulder,
  {x:hospitalTrailEnd.x,z:Math.min(hospitalTrailEnd.z,northFacilityLots[0].maxZ)-1}];
export const airportPathCrossings=[airportPathCrossing,hospitalPathCrossing];
const westShoulder=Array.from({length:32},(_,i)=>{const d=crossDistance+(countryWestRoadLength-crossDistance)*i/31;return shoulder(d,-4.4);});
export const airportTrailSections=[primary,approach,hospitalSouth,hospitalNorth,westShoulder] as const;
const sections=[...airportTrailSections,[southEdge,northEdge],[hSouth,hNorth]];
type Segment={a:FootPoint;b:FootPoint};
const buckets=new Map<number,Segment[]>(),cell=12;
const trailPoints=sections.flat();
const minX=Math.min(...trailPoints.map(p=>p.x)),maxX=Math.max(...trailPoints.map(p=>p.x));
const minZ=Math.min(...trailPoints.map(p=>p.z)),maxZ=Math.max(...trailPoints.map(p=>p.z));
for(const path of sections)for(let i=1;i<path.length;i++){
  const a=path[i-1],b=path[i];
  for(let key=Math.floor(Math.min(a.x,b.x)/cell);key<=Math.floor(Math.max(a.x,b.x)/cell);key++){
    const list=buckets.get(key)??[];list.push({a,b});buckets.set(key,list);
  }
}
export function nearAirportFootpath(x:number,z:number,padding=0){
  const r=AIRPORT_PATH_WIDTH/2+padding;
  if(r<0||x>maxX+r||x<minX-r||z<minZ-r||z>maxZ+r)return false;
  for(let key=Math.floor((x-r)/cell);key<=Math.floor((x+r)/cell);key++){
    for(const {a,b} of buckets.get(key)??[]){
      if(z<Math.min(a.z,b.z)-r||z>Math.max(a.z,b.z)+r)continue;
      const dx=b.x-a.x,dz=b.z-a.z,l=dx*dx+dz*dz;
      const t=l?Math.max(0,Math.min(1,((x-a.x)*dx+(z-a.z)*dz)/l)):0;
      if(Math.hypot(x-a.x-t*dx,z-a.z-t*dz)<=r)return true;
    }
  }
  return false;
}
export function onAirportFootpath(x:number,z:number){return nearAirportFootpath(x,z,-.13)}

// The main highway, hospital access road and airport access road are traffic-only.
// The surveyed trails, marked crossings and destination lots are separately walkable.
export function airportHighwayRestricted(x:number,z:number){
  if(x>=WEST_FAR_TRAIL_END_X-.8&&x<=WEST_BRIDGE_WEST_X+.05&&Math.abs(z-WEST_EXIT_Z)<=6.5)return true;
  if(nearestCountryWestRoad(x,z,7.0)||onHospitalAccessRoad(x,z,2.5))return true;
  return z>a.maxZ&&z<=a.junctionZ+2.7&&Math.abs(x-a.junctionX)<=7;
}
export function airportHighwaySafeExit(x:number,z:number):FootPoint|null{
  if(!airportHighwayRestricted(x,z))return null;
  let best:FootPoint|null=null,min=Infinity;
  for(const points of airportTrailSections)for(let i=1;i<points.length;i++){
    const a=points[i-1],b=points[i],dx=b.x-a.x,dz=b.z-a.z,l=dx*dx+dz*dz;
    const t=l?Math.max(0,Math.min(1,((x-a.x)*dx+(z-a.z)*dz)/l)):0;
    const p={x:a.x+t*dx,z:a.z+t*dz},d=(x-p.x)**2+(z-p.z)**2;
    if(d<min){min=d;best=p;}
  }
  return best;
}
