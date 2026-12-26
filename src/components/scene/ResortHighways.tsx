"use client";
import FlightObstacleGroup from "./FlightObstacleGroup";

import { memo,useMemo,useEffect } from "react";
import { BufferGeometry,Float32BufferAttribute,DoubleSide } from "three";
import { Text } from "@react-three/drei";
import { EAST_BRIDGE_EAST_X,EAST_BRIDGE_DECK_BASE_Y } from "@/lib/eastLake";
import { casinoParking,resortRoads,casinoCrosswalk,casinoFrontWalkway,casinoRearWalkway,casinoWalkwayBollards,golfEndWalkway,golfEndBollards,type ResortRoadPoint } from "@/lib/resortHighway";
import { junctionX,GOLF_ROAD_END_Z } from "@/lib/resort";

const asphalt="#53575a";
const roadY=(x:number)=>.06+(EAST_BRIDGE_DECK_BASE_Y-.06)*Math.max(0,1-Math.max(0,x-EAST_BRIDGE_EAST_X)/4);
function meshGeometry(pos:number[],idx:number[]){
 const g=new BufferGeometry();g.setAttribute("position",new Float32BufferAttribute(pos,3));g.setIndex(idx);g.computeVertexNormals();return g;
}
function roadGeometry(kind:"road"|"edge"|"center"){
 const positions:number[]=[],idx:number[]=[];
 const strip=(a:ResortRoadPoint,b:ResortRoadPoint,side:number,width:number,road:boolean)=>{
  const offset=(p:ResortRoadPoint)=>road?0:kind==="edge"?side*(p.half-.12-.26*Math.max(0,1-Math.max(0,p.x-EAST_BRIDGE_EAST_X)/15)):side;
  const half=(p:ResortRoadPoint)=>road?p.half:width/2;
  const vertex=(p:ResortRoadPoint,sign:number)=>{
   const u=offset(p)+half(p)*sign;
   return [p.x+p.nx*u,roadY(p.x)+(road?0:.012),p.z+p.nz*u];
  };
  let polygon=[vertex(a,-1),vertex(a,1),vertex(b,1),vertex(b,-1)];
  // Terminate asphalt exactly at the parking slab; no overlapping coplanar tops.
  const clip=(axis:number,limit:number)=>{
    const next:number[][]=[];
    polygon.forEach((v,i)=>{
      const w=polygon[(i+1)%polygon.length],inside=v[axis]<=limit,other=w[axis]<=limit;
      if(inside)next.push(v);
      if(inside!==other){const t=(limit-v[axis])/(w[axis]-v[axis]);next.push(v.map((value,j)=>value+(w[j]-value)*t));}
    });
    polygon=next;
  };
  if(a.z>135&&b.z>135&&Math.max(a.x,b.x)>285)clip(0,291);
  if(Math.abs(a.x-218)<.1&&Math.abs(b.x-218)<.1&&a.z>-12&&b.z>-12)clip(2,-8);
  const n=positions.length/3;
  for(const v of polygon)positions.push(...v);
  for(let i=1;i+1<polygon.length;i++)idx.push(n,n+i,n+i+1);
 };
 resortRoads.forEach((points,roadIndex)=>{
  for(let i=1;i<points.length;i++){
   const a=points[i-1],b=points[i],x=(a.x+b.x)/2,z=(a.z+b.z)/2,d=(a.distance+b.distance)/2;
   if(kind==="road"){strip(a,b,0,0,true);continue;}
   // Clear junction mouths and the parking lot entry of road paint.
   if(roadIndex===0){
    if((Math.abs(x-junctionX)<4.1&&z<-62)||(Math.abs(x-218)<4.1&&z<-62)||x>289&&z>139)continue;
   }else if((roadIndex===1&&z>-74)||(roadIndex===2&&(z<-60||z>-11)))continue;
   if(kind==="edge"){strip(a,b,-1,.065,false);strip(a,b,1,.065,false);}
   else if(roadIndex===0&&x>258&&z>-64&&z<137){strip(a,b,-.085,.07,false);strip(a,b,.085,.07,false);}
   else if(d%9<4.6)strip(a,b,0,.085,false);
  }
 });
 return meshGeometry(positions,idx);
}
type Vec=[number,number,number];
function Box({at,size,color}:{at:Vec;size:Vec;color:string}){
 return <mesh position={at} raycast={()=>null}><boxGeometry args={size}/><meshStandardMaterial color={color} roughness={.94}/></mesh>;
}
function CasinoSidewalk({rear=false}:{rear?:boolean}){
 const walkway=rear?casinoRearWalkway:casinoFrontWalkway;
 const [a,b]=walkway;
 const tint=["#c5c2b9","#c2bfb6","#c8c5bc"];
 const sidewalkSlabs=walkway.flatMap((p,i)=>{
   const alongX=rear?i===0:i===1,len=alongX?p.maxX-p.minX:p.maxZ-p.minZ,n=Math.ceil(len/1.25),step=len/n;
   return Array.from({length:n},(_,j)=>{
     const start=(alongX?p.minX:p.minZ)+j*step+.009;
     // When an exterior curb closes this run, stop the final slab at the
     // curb face instead of leaving two almost-coplanar concrete tops.
     const end=(alongX?p.minX:p.minZ)+(j+1)*step-((!rear||i===0)&&j===n-1?.07:.009);
     const at=(start+end)/2, slabLength=end-start;
     return {at:[alongX?at:(p.minX+p.maxX)/2,.078,alongX?(p.minZ+p.maxZ)/2:at] as Vec,
       size:[alongX?slabLength:p.maxX-p.minX-.14,.045,alongX?p.maxZ-p.minZ-.14:slabLength] as Vec,tint:tint[(j+i)%tint.length]};
   });
 });
 // Low concrete edging follows the outside only, leaving the corner and
 // casino forecourt junction open. The crossing meets the sidewalk flush.
 const edge=(x:number,z:number,w:number,d:number,key:string)=><Box key={key} at={[x,.055,z]} size={[w,.11,d]} color="#d2cfc5"/>;
 return <group>
   {walkway.map((p,i)=><Box key={i} at={[(p.minX+p.maxX)/2,.035,(p.minZ+p.maxZ)/2]} size={[p.maxX-p.minX,.07,p.maxZ-p.minZ]} color="#96958c"/>)}
   {sidewalkSlabs.map((p,i)=><Box key={i} at={p.at} size={p.size} color={p.tint}/>)}
   {rear?<>
     {/* Each border ends at the next one, with no stacked corner faces. */}
     {edge((a.minX+a.maxX-.07)/2,a.minZ+.035,a.maxX-a.minX-.07,.07,"north")}
     {edge((a.minX+b.minX)/2,a.maxZ-.035,b.minX-a.minX,.07,"south")}
     {edge(a.maxX-.035,(a.minZ+b.maxZ)/2,.07,b.maxZ-a.minZ,"east")}
     {edge(b.minX+.035,(b.minZ+b.maxZ)/2,.07,b.maxZ-b.minZ,"west")}
   </>:<>
     {edge(a.minX+.035,(a.minZ+a.maxZ)/2,.07,a.maxZ-a.minZ,"west")}
     {edge(a.maxX-.035,(a.minZ+b.minZ)/2,.07,b.minZ-a.minZ,"east")}
     {edge((b.minX+b.maxX-.07)/2,b.minZ+.035,b.maxX-b.minX-.07,.07,"north")}
     {edge((a.minX+.07+183.5)/2,a.maxZ-.035,183.5-a.minX-.07,.07,"south")}
     {edge(b.maxX-.035,(b.minZ+b.maxZ)/2,.07,b.maxZ-b.minZ,"end")}
   </>}
 </group>;
}
function GolfRoadEnd(){
 const [a,b]=golfEndWalkway;
 const concrete="#c5c2b9",curb="#a8aaa5";
 return <group>
   {/* Two curb shoulders finish the asphalt, leaving an accessible central opening. */}
   {[-1,1].map(s=><Box key={s} at={[junctionX+s*2.25,.105,GOLF_ROAD_END_Z]} size={[1.7,.21,.24]} color={curb}/>)}
   {golfEndWalkway.map((p,i)=>{
     const alongX=i===1,len=alongX?p.maxX-p.minX:p.maxZ-p.minZ,n=Math.ceil(len/1.2),step=len/n;
     return <group key={i}>
       <Box at={[(p.minX+p.maxX)/2,.039,(p.minZ+p.maxZ)/2]} size={[p.maxX-p.minX,.078,p.maxZ-p.minZ]} color="#98968c"/>
       {Array.from({length:n},(_,j)=><Box key={j} at={[alongX?p.minX+(j+.5)*step:(p.minX+p.maxX)/2,.083,alongX?(p.minZ+p.maxZ)/2:p.minZ+(j+.5)*step]} size={[alongX?step-.016:p.maxX-p.minX-.10,.026,alongX?p.maxZ-p.minZ-.10:step-.016]} color={j%2?concrete:"#c8c5bc"}/>)}
     </group>;
   })}
   {/* Low outside edges only, no stacked curb at the internal corner. */}
   <Box at={[a.minX+.04,.066,(a.minZ+a.maxZ)/2]} size={[.08,.132,a.maxZ-a.minZ]} color="#cfccc2"/>
   <Box at={[a.maxX-.04,.066,(b.maxZ+a.maxZ)/2]} size={[.08,.132,a.maxZ-b.maxZ]} color="#cfccc2"/>
   <Box at={[(a.minX+b.maxX)/2,.066,a.minZ+.04]} size={[b.maxX-a.minX,.132,.08]} color="#cfccc2"/>
   <Box at={[(b.minX+b.maxX)/2,.066,b.maxZ-.04]} size={[b.maxX-b.minX,.132,.08]} color="#cfccc2"/>
   {golfEndBollards.map((p,i)=><group key={i} position={[p.x,.10,p.z]}>
     <mesh position={[0,.46,0]} raycast={()=>null}><cylinderGeometry args={[.12,.14,.92,12]}/><meshStandardMaterial color="#eec037" roughness={.76}/></mesh>
     <mesh position={[0,.76,0]} raycast={()=>null}><cylinderGeometry args={[.124,.124,.16,12]}/><meshStandardMaterial color="#3b413d" roughness={.8}/></mesh>
     <mesh position={[0,.93,0]} raycast={()=>null}><sphereGeometry args={[.12,10,6]}/><meshStandardMaterial color="#eec037"/></mesh>
   </group>)}
 </group>;
}
function Sign({at,yaw,heading,sub,width=5.8}:{at:Vec;yaw:number;heading:string;sub:string;width?:number}){
 return <FlightObstacleGroup><group position={at} rotation={[0,yaw,0]}>
  {[-1,1].map(s=><Box key={s} at={[s*width*.36,1,0]} size={[.12,2,.12]} color="#76817e"/>)}
  <Box at={[0,1.90,0]} size={[width,1.24,.14]} color="#244538"/>
  <Text position={[0,2.08,.08]} fontSize={.36} color="#f3f1e2" anchorX="center" anchorY="middle" maxWidth={width-.24}>{heading}</Text>
  <Text position={[0,1.63,.08]} fontSize={.23} color="#f5d889" anchorX="center" anchorY="middle">{sub}</Text>
 </group></FlightObstacleGroup>;
}
export default memo(function ResortHighways(){
 const geometries=useMemo(()=>({road:roadGeometry("road"),edge:roadGeometry("edge"),center:roadGeometry("center")}),[]);
 useEffect(()=>()=>Object.values(geometries).forEach(g=>g.dispose()),[geometries]);
 const a=casinoParking,c=casinoCrosswalk,walk=casinoRearWalkway[1];
 return <group>
  <mesh geometry={geometries.road} raycast={()=>null}><meshStandardMaterial color={asphalt} side={DoubleSide} roughness={.96}/></mesh>
  <mesh geometry={geometries.edge} raycast={()=>null}><meshBasicMaterial color="#fff3dc" side={DoubleSide} toneMapped={false}/></mesh>
  <mesh geometry={geometries.center} raycast={()=>null}><meshBasicMaterial color="#ffc548" side={DoubleSide} toneMapped={false}/></mesh>
  {/* Zebra crossing links the golf-side junction to a concrete-only casino footpath. */}
  {Array.from({length:8},(_,i)=><Box key={i} at={[c.x,.077,c.z-2.8+i*.8]} size={[c.halfWidth*2-.24,.012,.42]} color="#f5f3e6"/>)}
  <CasinoSidewalk/>
  <GolfRoadEnd/>
  {casinoWalkwayBollards.map((p,i)=><group key={i} position={[p.x,0,p.z]}>
   <mesh position={[0,.41,0]} raycast={()=>null}><cylinderGeometry args={[.12,.14,.82,10]}/><meshStandardMaterial color="#535a5c" roughness={.8}/></mesh>
   <mesh position={[0,.63,0]} raycast={()=>null}><cylinderGeometry args={[.125,.125,.15,10]}/><meshStandardMaterial color="#e5b948" roughness={.8}/></mesh>
   <mesh position={[0,.84,0]} raycast={()=>null}><sphereGeometry args={[.12,10,6]}/><meshStandardMaterial color="#535a5c"/></mesh>
  </group>)}
  <Sign at={[171.5,0,-61.6]} yaw={-Math.PI/2} heading="CASINO WALKWAY" sub="Pedestrians only" width={3.5}/>
  <Box at={[(a.minX+a.maxX)/2,.031,(a.minZ+a.maxZ)/2]} size={[a.maxX-a.minX,.062,a.maxZ-a.minZ]} color={asphalt}/>
  {[0,24].map(z=><group key={z}>
    {Array.from({length:9},(_,i)=><Box key={i} at={[173+i*6,.078,z]} size={[.09,.015,6.9]} color="#e8e6db"/>)}
    <Box at={[197,.078,z+(z===0?-3.45:3.45)]} size={[48,.015,.10]} color="#e8e6db"/>
  </group>)}
  <Box at={[170,.095,11.5]} size={[.24,.19,39]} color="#a8aaa5"/>
  {[[-8,10.4],[13.6,31]].map(([lo,hi])=><Box key={lo} at={[225,.095,(lo+hi)/2]} size={[.24,.19,hi-lo]} color="#a8aaa5"/>)}
  <Box at={[197.5,.095,31]} size={[54.76,.19,.24]} color="#a8aaa5"/>
  {/* Cut an exact sidewalk-width opening in the parking curb; the vehicle
      driveway remains unchanged. The curb ends butt against the side curbs. */}
  <Box at={[(a.minX+.12+walk.minX)/2,.095,a.minZ]} size={[walk.minX-a.minX-.12,.19,.24]} color="#a8aaa5"/>
  <Box at={[(walk.maxX+215)/2,.095,a.minZ]} size={[215-walk.maxX,.19,.24]} color="#a8aaa5"/>
  <Box at={[(222+a.maxX-.12)/2,.095,a.minZ]} size={[a.maxX-.12-222,.19,.24]} color="#a8aaa5"/>
  <CasinoSidewalk rear/>
  <Sign at={[187,0,-60.2]} yaw={-Math.PI/2} heading="BLUFF MARINA  ↑" sub="Boat launch & parking ahead"/>
  <Sign at={[213,0,-73.6]} yaw={-Math.PI/2} heading="CASINO PARKING  →" sub="Your wallet won't need a parking space." width={6.9}/>
  <Sign at={[219,0,28.8]} yaw={Math.PI} heading="CASINO PARKING" sub="Good luck finding your car." width={5.5}/>
 </group>;
});
