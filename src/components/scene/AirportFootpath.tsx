"use client";
import { useEffect,useMemo } from "react";
import { BufferGeometry,Float32BufferAttribute,DoubleSide } from "three";
import { AIRPORT_PATH_WIDTH,airportTrailSections,airportPathCrossings } from "@/lib/airportFootpath";
function makeTrail(){
  const pos:number[]=[],idx:number[]=[];
  for(const points of airportTrailSections){
    const base=pos.length/3;
    for(let i=0;i<points.length;i++){
      const p=points[i],a=points[Math.max(0,i-1)],b=points[Math.min(points.length-1,i+1)];
      const dx=b.x-a.x,dz=b.z-a.z,len=Math.hypot(dx,dz)||1;
      const nx=-dz/len*AIRPORT_PATH_WIDTH/2,nz=dx/len*AIRPORT_PATH_WIDTH/2;
      // Keep the bridge seam at its original elevation. Give the gravel
      // its own depth layer above road asphalt and shoulder markings.
      const hospitalBranch=points===airportTrailSections[2]||points===airportTrailSections[3];
      const y=points===airportTrailSections[0]&&i===0?.1665:hospitalBranch?.105:.095;
      pos.push(p.x+nx,y,p.z+nz,p.x-nx,y,p.z-nz);
      if(i){const q=base+(i-1)*2;idx.push(q,q+2,q+1,q+1,q+2,q+3);}
    }
  }
  const g=new BufferGeometry();g.setAttribute("position",new Float32BufferAttribute(pos,3));g.setIndex(idx);g.computeVertexNormals();return g;
}
function makeCrossing(){
  const pos:number[]=[];
  for(const c of airportPathCrossings){
  const point=(u:number,v:number)=>[c.x+c.tx*u+c.nx*v,.122,c.z+c.tz*u+c.nz*v];
  for(let v=-c.halfWidth+.27;v<=c.halfWidth-.1;v+=.55){
    const a=point(-.87,v-.15),b=point(-.87,v+.15),d=point(.87,v-.15),e=point(.87,v+.15);
    pos.push(...a,...b,...d,...b,...e,...d);
  }
  }
  const g=new BufferGeometry();g.setAttribute("position",new Float32BufferAttribute(pos,3));g.computeVertexNormals();return g;
}
export default function AirportFootpath(){
  const trail=useMemo(makeTrail,[]),crossing=useMemo(makeCrossing,[]);
  useEffect(()=>()=>{trail.dispose();crossing.dispose()},[trail,crossing]);
  return <group>
    <mesh geometry={trail}><meshStandardMaterial color="#aa9b79" roughness={1} side={DoubleSide} polygonOffset polygonOffsetFactor={-1} polygonOffsetUnits={-2}/></mesh>
    <mesh geometry={crossing}><meshBasicMaterial color="#fff4db" side={DoubleSide} polygonOffset polygonOffsetFactor={-2} polygonOffsetUnits={-4}/></mesh>
  </group>;
}
