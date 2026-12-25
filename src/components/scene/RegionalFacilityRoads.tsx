"use client";
import { useMemo } from "react";
import { Text } from "@react-three/drei";
import { BufferGeometry, Float32BufferAttribute, DoubleSide } from "three";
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
// The factory street has continuous curbs and town-style paint. Slice the
// centre survey exactly where it meets the existing ring-road corner.
function slice(r:Route,start:number,end=r.length):Route{
  const step=r.length/(r.points.length-1);
  const point=(d:number)=>{
    const i=Math.min(r.points.length-2,Math.floor(d/step));
    return r.points[i].clone().lerp(r.points[i+1],d/step-i);
  };
  const points=[point(start),...r.points.filter((_,i)=>i*step>start+1e-6&&i*step<end-1e-6),point(end)];
  return {...r,points,length:end-start};
}
function curb(r:Route,side:number){
  const vertices:number[]=[],indices:number[]=[];
  r.points.forEach((p,i)=>{
    const a=r.points[Math.max(0,i-1)],b=r.points[Math.min(r.points.length-1,i+1)];
    const dx=b.x-a.x,dz=b.z-a.z,d=Math.hypot(dx,dz),nx=-dz/d,nz=dx/d;
    for(const [off,y] of [[r.width/2,0],[r.width/2,.117],[r.width/2+.13,.117],[r.width/2+.13,0]]){
      vertices.push(p.x+nx*off*side,y,p.z+nz*off*side);
    }
    if(i<r.points.length-1)for(let j=0;j<3;j++){
      const v=i*4+j;
      indices.push(v,v+4,v+1,v+1,v+4,v+5);
    }
  });
  const last=(r.points.length-1)*4;
  indices.push(0,1,2,0,2,3,last,last+2,last+1,last,last+3,last+2);
  const g=new BufferGeometry();g.setAttribute("position",new Float32BufferAttribute(vertices,3));g.setIndex(indices);g.computeVertexNormals();return g;
}
function Road({route,factory=false}:{route:Route;factory?:boolean}){
  const parts=useMemo(()=>{
    if(!factory)return [
      {g:strip(route,route.width,0,.062),color:"#555b5e"},
      {g:strip(route,.085,-route.width/2+.18,.075,true),color:"#e8e8db"},
      {g:strip(route,.085,route.width/2-.18,.075,true),color:"#e8e8db"},
      {g:strip(route,.095,0,.075,true,true),color:"#e8c64d"},
    ];
    const north=route,south=slice(route,2.1);
    return [
      {g:strip(route,route.width,0,.0465),color:"#53575a"},
      {g:strip(north,.055,-route.width/2+.12,.057),color:"#fff3d5"},
      {g:strip(south,.055,route.width/2-.12,.057),color:"#fff3d5"},
      {g:strip(slice(route,3.0,route.length-1.5),.09,0,.057),color:"#ffc548"},
      {g:curb(north,-1),color:"#d3cfc2"},
      {g:curb(south,1),color:"#d3cfc2"},
    ];
  },[route,factory]);
  return <>{parts.map(({g,color},i)=><mesh key={i} geometry={g}><meshStandardMaterial color={color} roughness={.94} side={DoubleSide}/></mesh>)}</>;
}
const junctionIndex=countryWestRoadSamples.reduce((best,p,i)=>Math.hypot(p.x-hospitalJunction.x,p.z-hospitalJunction.z)<Math.hypot(countryWestRoadSamples[best].x-hospitalJunction.x,countryWestRoadSamples[best].z-hospitalJunction.z)?i:best,0);
const signPose=countryWestRoadPose(junctionIndex/(countryWestRoadSamples.length-1)*countryWestRoadLength-9);
export default function RegionalFacilityRoads(){
  const {point,tangent}=signPose;
  const x=point.x-tangent.z*6.3,z=point.z+tangent.x*6.3;
  return <>
    {facilityRoads.map((route,i)=><Road key={i} route={route} factory={i===1}/>)}
    <group position={[x,0,z]} rotation={[0,Math.atan2(-tangent.x,-tangent.z),0]}>
      {[-1.25,1.25].map(dx=><mesh key={dx} position={[dx,1.37,0]}><boxGeometry args={[.13,2.74,.13]}/><meshStandardMaterial color="#7d8586"/></mesh>)}
      <mesh position={[0,2.65,0]}><boxGeometry args={[3.65,1.35,.10]}/><meshStandardMaterial color="#23628d"/></mesh>
      <Text position={[0,2.85,.061]} fontSize={.32} anchorX="center" color="white">GENERAL HOSPITAL</Text>
      <Text position={[0,2.43,.061]} fontSize={.36} anchorX="center" color="white">H  →</Text>
    </group>
  </>;
}
