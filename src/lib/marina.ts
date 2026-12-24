import { CatmullRomCurve3, Vector3 } from "three";

// Surveyed shore at the south edge of the resort's existing ground, z=198.
export const marinaLot={minX:291,maxX:355,minZ:127,maxZ:174};
export const marinaPier={x:334,halfWidth:2.8,rampStart:186,rampEnd:202,end:240,deckY:.60};
export const marinaLaunch={x:307,halfWidth:5.4,north:174,south:212};
export const marinaCars=[
  {x:298,z:136,color:"#b9c6ce",yaw:0},{x:305,z:136,color:"#395a79",yaw:0},
  {x:319,z:136,color:"#b54437",yaw:0},{x:342,z:136,color:"#e3e1d7",yaw:0},
  {x:298,z:165,color:"#4c5f4c",yaw:Math.PI},{x:319,z:165,color:"#c7a758",yaw:Math.PI},
  {x:347,z:165,color:"#39414a",yaw:Math.PI},
] as const;
// The two motorboats face out from their slips so the first throttle input
// heads into clear water rather than toward a pier or the other boats.
export const marinaBerths=[
  {id:"SAIL-01",x:327.5,z:211,side:-1,sail:true,color:"#254c67",yaw:0},
  {id:"BOAT-01",x:340.5,z:211,side:1,sail:false,color:"#c34f39",yaw:-Math.PI/2,name:"Red Runabout",rentalTier:"standard",maxSpeed:18,maxRpm:5600,acceleration:6.8,sprayIntensity:1},
  {id:"BOAT-02",x:327.5,z:226,side:-1,sail:false,color:"#2e7788",yaw:Math.PI/2,name:"Teal Sport Cruiser",rentalTier:"premium",maxSpeed:29,maxRpm:6900,acceleration:9.4,sprayIntensity:1.55},
  {id:"SAIL-02",x:340.5,z:226,side:1,sail:true,color:"#744b38",yaw:0},
] as const;
export const motorboats=marinaBerths.filter((b): b is Extract<typeof marinaBerths[number],{sail:false}>=>!b.sail);
export type Motorboat=typeof motorboats[number];
export function onMarinaDriveRamp(x:number,z:number){
  return Math.abs(x-marinaLaunch.x)<=marinaLaunch.halfWidth-.45&&z>=marinaLaunch.north-1&&z<=197.55;
}
export function marinaRampSurfaceY(x:number,z:number){
  if(Math.abs(x-marinaLaunch.x)>marinaLaunch.halfWidth||z<174||z>198)return null;
  return .065+(.018-.065)*(z-174)/24;
}
export const marinaTrailHalfWidth=1.85;
const knots=[[315,-76],[315,-62],[303,-22],[307,27],[320,83],[324,115],[324,130]];
const curve=new CatmullRomCurve3(knots.map(([x,z])=>new Vector3(x,0,z)),false,"centripetal");
const count=Math.ceil(curve.getLength()/1.1);
export const marinaTrail=Array.from({length:count+1},(_,i)=>{
  const t=i/count,p=curve.getPointAt(t),d=curve.getTangentAt(t).normalize();
  return {x:p.x,z:p.z,nx:-d.z,nz:d.x};
});
function inRect(x:number,z:number,minX:number,maxX:number,minZ:number,maxZ:number,pad=0){
  return x>=minX-pad&&x<=maxX+pad&&z>=minZ-pad&&z<=maxZ+pad;
}
export function nearMarinaTrail(x:number,z:number,pad=0){
  const r=marinaTrailHalfWidth+pad;
  if(r<=0||!inRect(x,z,300,326,-76,130,r))return false;
  for(let i=1;i<marinaTrail.length;i++){
    const a=marinaTrail[i-1],b=marinaTrail[i],dx=b.x-a.x,dz=b.z-a.z;
    if(z<Math.min(a.z,b.z)-r||z>Math.max(a.z,b.z)+r)continue;
    const v=Math.max(0,Math.min(1,((x-a.x)*dx+(z-a.z)*dz)/(dx*dx+dz*dz)));
    if(Math.hypot(x-a.x-v*dx,z-a.z-v*dz)<=r)return true;
  }
  return false;
}
export function onMarinaSurface(x:number,z:number){
  if(!inRect(x,z,285,361,-86,241))return false;
  if(nearMarinaTrail(x,z,-.35)||inRect(x,z,313.5,316.5,-78.1,-76))return true;
  const a=marinaLot,p=marinaPier,l=marinaLaunch;
  return inRect(x,z,a.minX+.35,a.maxX-.35,a.minZ+.35,a.maxZ-.35)
    ||inRect(x,z,p.x-3.5,p.x+3.5,a.maxZ-.4,p.rampStart)
    ||inRect(x,z,p.x-p.halfWidth+.40,p.x+p.halfWidth-.40,p.rampStart-.35,p.end-.40)
    ||inRect(x,z,318+.4,350-.4,234+.4,p.end-.40)
    ||onMarinaDriveRamp(x,z);
}
export function marinaHeight(x:number,z:number){
  const p=marinaPier;
  if(z>=p.rampStart&&z<=p.rampEnd&&Math.abs(x-p.x)<=p.halfWidth)
    return .06+(p.deckY-.06)*(z-p.rampStart)/(p.rampEnd-p.rampStart);
  if((Math.abs(x-p.x)<=p.halfWidth&&z>=p.rampEnd&&z<=p.end)
    ||inRect(x,z,318,350,234,p.end))return p.deckY;
  return 0;
}
export function marinaObstacle(x:number,z:number){
  return marinaCars.some(c=>Math.abs(x-c.x)<1.43&&Math.abs(z-c.z)<2.83)
    ||[341.9,346.1].some(sx=>Math.hypot(x-sx,z-239.6)<.44);
}
export function marinaSceneryClear(x:number,z:number,pad=0){
  const a=marinaLot,p=marinaPier,l=marinaLaunch;
  return nearMarinaTrail(x,z,pad+1)||inRect(x,z,a.minX,a.maxX,a.minZ,196,pad+3)
    ||inRect(x,z,l.x-l.halfWidth,l.x+l.halfWidth,l.north,198,pad+2)
    ||inRect(x,z,p.x-4,p.x+4,a.maxZ,198,pad+2);
}

