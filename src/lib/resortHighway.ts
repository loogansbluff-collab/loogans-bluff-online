import { CatmullRomCurve3, Vector3 } from "three";
import { EAST_BRIDGE_EAST_X,EAST_BRIDGE_Z } from "./eastLake";
import { junctionX,GOLF_ROAD_END_Z,casinoEnd } from "./resort";
import { marinaLot,marinaCars } from "./marina";

// All road positions are shared by the meshes, drive corridor and walk corridor.
// Existing golf access and front casino door are retained.
export const casinoParking={minX:170,maxX:225,minZ:-8,maxZ:31};
export const casinoParkedCars=[
 {x:176,z:0,color:"#b4c4ce",yaw:0},
 {x:182,z:0,color:"#5b6678",yaw:0},
 {x:194,z:0,color:"#a63b36",yaw:0},
 {x:212,z:0,color:"#e5e0d3",yaw:0},
 {x:176,z:24,color:"#47685a",yaw:Math.PI},
 {x:188,z:24,color:"#b4a676",yaw:Math.PI},
 {x:200,z:24,color:"#555560",yaw:Math.PI},
 {x:218,z:24,color:"#597d96",yaw:Math.PI},
] as const;
export type ResortRoadPoint={x:number;z:number;nx:number;nz:number;half:number;distance:number};
const mainKnots=[[EAST_BRIDGE_EAST_X,EAST_BRIDGE_Z],[162,EAST_BRIDGE_Z],[181,EAST_BRIDGE_Z],[218,EAST_BRIDGE_Z],[260,EAST_BRIDGE_Z],[274,-61],[282,-44],[279,-12],[273,34],[275,74],[280,115],[282,136],[288,147],[294,150],[297,150]];
function sample(knots:number[][],main=false){
 const c=new CatmullRomCurve3(knots.map(([x,z])=>new Vector3(x,0,z)),false,"centripetal");
 const len=c.getLength(),n=Math.ceil(len/.66);
 return Array.from({length:n+1},(_,i):ResortRoadPoint=>{
  const t=i/n,p=c.getPointAt(t),d=c.getTangentAt(t).normalize();
  const half=main?2.1+1.0*Math.min(1,Math.max(0,(p.x-EAST_BRIDGE_EAST_X)/15)):3.1;
  return {x:p.x,z:p.z,nx:-d.z,nz:d.x,half,distance:t*len};
 });
}
export const resortMain=sample(mainKnots,true);
// Keep the golf access and the separate casino parking lane. The casino
// front entrance is a pedestrian connection, never a vehicle spur.
export const resortSpurs=[
 sample([[junctionX,GOLF_ROAD_END_Z],[junctionX,-70.0]]),
 sample([[218,-64.0],[218,-7.6]]),
];
export const resortRoads=[resortMain,...resortSpurs];
const inRect=(x:number,z:number,a:{minX:number;maxX:number;minZ:number;maxZ:number},pad=0)=>x>=a.minX-pad&&x<=a.maxX+pad&&z>=a.minZ-pad&&z<=a.maxZ+pad;
// The old abrupt golf-road tip is a finished curb and pedestrian connector.
const golfA={minX:junctionX-1.4,maxX:junctionX+1.4,minZ:-103.4,maxZ:GOLF_ROAD_END_Z};
const golfB={minX:golfA.maxX,maxX:175.35,minZ:golfA.minZ,maxZ:-100.6};
export const golfEndWalkway=[golfA,golfB] as const;
export const golfEndBollards=[-1.05,1.05].map(o=>({x:junctionX+o,z:GOLF_ROAD_END_Z-.65}));
export function nearGolfEndWalkway(x:number,z:number){
 return inRect(x,z,{...golfA,maxZ:golfA.maxZ+.35},-.12)
  ||inRect(x,z,{...golfB,minX:golfB.minX-.3,maxX:golfB.maxX+.45},-.12);
}
export function golfEndBollardObstacle(x:number,z:number){
 return golfEndBollards.some(p=>Math.hypot(x-p.x,z-p.z)<.48);
}
// Car nose/tail checks stop at the curb even though people can walk through.
export function golfRoadEndVehicleObstacle(x:number,z:number,margin=0){
 return Math.abs(x-junctionX)<3.22+margin&&z<=GOLF_ROAD_END_Z+.12+margin&&z>=GOLF_ROAD_END_Z-.5-margin;
}
// Match the visible walkway rectangles with the pedestrian-only corridor.
export const casinoCrosswalk={x:junctionX,z:EAST_BRIDGE_Z,halfWidth:1.4,roadHalfWidth:3.1};
const walkA={minX:junctionX-casinoCrosswalk.halfWidth,maxX:junctionX+casinoCrosswalk.halfWidth,minZ:EAST_BRIDGE_Z+3.1,maxZ:casinoEnd+6};
const walkB={minX:walkA.maxX,maxX:193,minZ:casinoEnd+3.2,maxZ:casinoEnd+6};
export const casinoFrontWalkway=[walkA,walkB] as const;
// The side sidewalk begins at the east edge of the casino forecourt and
// joins the rear parking lot. Both slabs meet at one edge, never overlap.
const rearA={minX:196.5,maxX:210.4,minZ:-36.4,maxZ:-33.6};
const rearB={minX:207.6,maxX:rearA.maxX,minZ:rearA.maxZ,maxZ:casinoParking.minZ};
export const casinoRearWalkway=[rearA,rearB] as const;
export function nearCasinoRearWalkway(x:number,z:number){
 // Join the forecourt, elbow and parking slab without collision gaps.
 return inRect(x,z,{...rearA,minX:rearA.minX-.45},-.18)
  ||inRect(x,z,{...rearB,minZ:rearB.minZ-.55,maxZ:rearB.maxZ+.7},-.18);
}
export const casinoWalkwayBollards=[-1.04,1.04].map(offset=>({x:junctionX+offset,z:walkA.minZ+.9}));
export function nearCasinoFrontWalkway(x:number,z:number){
 // Overlap the internal elbow and the paved road/forecourt seams by a small
 // amount so the collision corridor cannot leave invisible gaps.
 return inRect(x,z,{...walkA,minZ:walkA.minZ-.6,maxZ:walkA.maxZ+.40},-.18)
  ||inRect(x,z,{...walkB,minX:walkB.minX-.45,maxZ:walkB.maxZ+.4},-.18);
}
export function casinoWalkwayObstacle(x:number,z:number){
 return casinoWalkwayBollards.some(p=>Math.hypot(x-p.x,z-p.z)<.47);
}
export function nearResortRoad(x:number,z:number,pad=0){
 if(x<144-pad||x>301+pad||z<-107-pad||z>154+pad)return false;
 for(const [roadIndex,road] of resortRoads.entries())for(let i=1;i<road.length;i++){
  if(roadIndex===1&&z<GOLF_ROAD_END_Z-Math.max(pad,0))continue;
  const a=road[i-1],b=road[i],r=Math.max(a.half,b.half)+pad;
  if(Math.abs(x-a.x)>r+1.2||Math.abs(z-a.z)>r+1.2)continue;
  const dx=b.x-a.x,dz=b.z-a.z,l=dx*dx+dz*dz;
  const u=Math.max(0,Math.min(1,((x-a.x)*dx+(z-a.z)*dz)/l));
  if(Math.hypot(x-a.x-dx*u,z-a.z-dz*u)<=a.half+(b.half-a.half)*u+pad)return true;
 }
 return false;
}
export function onResortDriveSurface(x:number,z:number){
 return (x>=EAST_BRIDGE_EAST_X&&nearResortRoad(x,z,-.55))||inRect(x,z,casinoParking,-.45)||inRect(x,z,marinaLot,-.45);
}
export function onResortRoadWalk(x:number,z:number){
 return (x>=EAST_BRIDGE_EAST_X&&nearResortRoad(x,z,-.24))||inRect(x,z,casinoParking,-.34)||nearCasinoFrontWalkway(x,z)||nearCasinoRearWalkway(x,z)||nearGolfEndWalkway(x,z);
}
export function resortParkingObstacle(x:number,z:number,margin=0){
 if(x<165||x>360||z<-11||z>178)return false;
 return [...casinoParkedCars,...marinaCars].some(c=>Math.abs(x-c.x)<1.38+margin&&Math.abs(z-c.z)<2.80+margin)
  ||[217.02,220.98].some(sx=>Math.hypot(x-sx,z-28.8)<.48+margin);
}
export function resortRoadSceneryClear(x:number,z:number,pad=0){
 return nearResortRoad(x,z,pad+.7)||[...casinoFrontWalkway,...casinoRearWalkway,...golfEndWalkway].some(a=>inRect(x,z,a,pad+1.0))||inRect(x,z,casinoParking,pad+1.0)||Math.hypot(x-213,z+73.6)<4+pad||Math.hypot(x-187,z+60.2)<3.7+pad;
}
