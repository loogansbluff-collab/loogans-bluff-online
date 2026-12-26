"use client";
import { useLayoutEffect,useRef,type ReactNode } from "react";
import { Group,Mesh,Quaternion,Vector3,Euler } from "three";
import { registerFlightBoxes,type FlightBox } from "@/lib/flightSceneObstacles";
// Attach to static physical props only. Their real mesh bounds are captured
// once, with yaw retained, and cleaned up when the world unmounts.
export default function FlightObstacleGroup({children}:{children:ReactNode}){
  const ref=useRef<Group>(null);
  useLayoutEffect(()=>{
    const g=ref.current;if(!g)return;
    g.updateWorldMatrix(true,true);
    const boxes:FlightBox[]=[],p=new Vector3(),q=new Quaternion(),scale=new Vector3(),point=new Vector3(),euler=new Euler();
    g.traverse(o=>{
      if(!(o instanceof Mesh)||!o.visible||!o.geometry||o.geometry.type==="PlaneGeometry")return;
      const materials=Array.isArray(o.material)?o.material:[o.material];
      if(materials.every(m=>!m.visible||(m.transparent&&m.opacity===0)))return;
      o.geometry.computeBoundingBox();const b=o.geometry.boundingBox;if(!b||b.isEmpty())return;
      o.matrixWorld.decompose(p,q,scale);euler.setFromQuaternion(q,"YXZ");const yaw=euler.y,c=Math.cos(yaw),s=Math.sin(yaw);
      let minX=Infinity,maxX=-Infinity,minZ=Infinity,maxZ=-Infinity,low=Infinity,high=-Infinity;
      for(const x of [b.min.x,b.max.x])for(const y of [b.min.y,b.max.y])for(const z of [b.min.z,b.max.z]){
        point.set(x,y,z).applyMatrix4(o.matrixWorld);
        const lx=c*point.x-s*point.z,lz=s*point.x+c*point.z;
        minX=Math.min(minX,lx);maxX=Math.max(maxX,lx);minZ=Math.min(minZ,lz);maxZ=Math.max(maxZ,lz);low=Math.min(low,point.y);high=Math.max(high,point.y);
      }
      const x=(minX+maxX)/2,z=(minZ+maxZ)/2;
      if([x,z,low,high].every(Number.isFinite))boxes.push({x:c*x+s*z,z:-s*x+c*z,low,high,hx:Math.max(.025,(maxX-minX)/2),hz:Math.max(.025,(maxZ-minZ)/2),yaw});
    });
    return registerFlightBoxes(boxes);
  },[]);
  return <group ref={ref}>{children}</group>;
}
