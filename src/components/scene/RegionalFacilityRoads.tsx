"use client";
import { useMemo } from "react";
import { Text } from "@react-three/drei";
import { BufferGeometry, Float32BufferAttribute } from "three";
import { facilityRoads,hospitalJunction } from "@/lib/northFacilities";
import { countryWestRoadLength,countryWestRoadSamples,countryWestRoadPose } from "@/lib/westWorld";
type Route=typeof facilityRoads[number];
function strip(r:Route,width:number,offset:number,y:number,marking=false,dashed=false){
  const vertices:number[]=[],indices:number[]=[];
  r.points.forEach((p,i)=>{
    const a=r.points[Math.max(0,i-1)],b=r.points[Math.min(r.points.length-1,i+1)];
    const dx=b.x-a.x,dz=b.z-a.z,d=Math.hypot(dx,dz),nx=-dz/d,nz=dx/d;
    for(const side of [1,-1])vertices.push(p.x+nx*(offset+side*width/2),y,p.z+nz*(offset+side*width/2));
    const along=i*r.length/(r.points.length-1);
    if(i<r.points.length-1&&(!marking||along>4.5&&along<r.length-2.5&&(!dashed||along%6<3)))indices.push(i*2,i*2+2,i*2+1,i*2+1,i*2+2,i*2+3);
  });
  const g=new BufferGeometry();g.setAttribute("position",new Float32BufferAttribute(vertices,3));g.setIndex(indices);g.computeVertexNormals();return g;
}
function Road({route}:{route:Route}){
  const g=useMemo(()=>[strip(route,route.width,0,.062),strip(route,.085,-route.width/2+.18,.075,true),strip(route,.085,route.width/2-.18,.075,true),strip(route,.095,0,.075,true,true)],[route]);
  return <>{g.map((geometry,i)=><mesh key={i} geometry={geometry}><meshStandardMaterial color={i===0?"#555b5e":i===3?"#e8c64d":"#e8e8db"} roughness={.94}/></mesh>)}</>;
}
const junctionIndex=countryWestRoadSamples.reduce((best,p,i)=>Math.hypot(p.x-hospitalJunction.x,p.z-hospitalJunction.z)<Math.hypot(countryWestRoadSamples[best].x-hospitalJunction.x,countryWestRoadSamples[best].z-hospitalJunction.z)?i:best,0);
const signPose=countryWestRoadPose(junctionIndex/(countryWestRoadSamples.length-1)*countryWestRoadLength-9);
export default function RegionalFacilityRoads(){
  const {point,tangent}=signPose;
  const x=point.x-tangent.z*6.3,z=point.z+tangent.x*6.3;
  return <>
    {facilityRoads.map((route,i)=><Road key={i} route={route}/>)}
    <group position={[x,0,z]} rotation={[0,Math.atan2(-tangent.x,-tangent.z),0]}>
      {[-1.25,1.25].map(dx=><mesh key={dx} position={[dx,1.37,0]}><boxGeometry args={[.13,2.74,.13]}/><meshStandardMaterial color="#7d8586"/></mesh>)}
      <mesh position={[0,2.65,0]}><boxGeometry args={[3.65,1.35,.10]}/><meshStandardMaterial color="#23628d"/></mesh>
      <Text position={[0,2.85,.061]} fontSize={.32} anchorX="center" color="white">GENERAL HOSPITAL</Text>
      <Text position={[0,2.43,.061]} fontSize={.36} anchorX="center" color="white">H  →</Text>
    </group>
  </>;
}
