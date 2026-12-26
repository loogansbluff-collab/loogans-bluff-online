"use client";

import { memo,useLayoutEffect,useRef } from "react";
import { useWorldFrame } from "@/lib/useWorldFrame";
import { Color,InstancedMesh,Object3D } from "three";
import { OCEAN_LEVEL } from "@/lib/ocean";
import { oceanNavigationBuoys } from "@/lib/navigationBuoys";

// A single instanced batch per part: all buoys share four draw calls,
// with purely cosmetic bobbing and no new textures, shadows or physics.
const parts=[
  {y:.29,x:0,color:true},
  {y:.88,x:0,color:true},
  {y:2.04,x:0,color:false},
  {y:2.91,x:.67,color:true},
] as const;
const RED=new Color("#f04438"),ORANGE=new Color("#ff9c2b"),POLE=new Color("#d8dad1");
const count=oceanNavigationBuoys.length;
export default memo(function OceanNavigationBuoys(){
  const body=useRef<InstancedMesh>(null),cap=useRef<InstancedMesh>(null),pole=useRef<InstancedMesh>(null),flag=useRef<InstancedMesh>(null);
  const temp=useRef(new Object3D()),last=useRef(-1);
  function place(t:number,initialize=false){
    const meshes=[body.current,cap.current,pole.current,flag.current];
    for(let j=0;j<meshes.length;j++){
      const mesh=meshes[j];if(!mesh)continue;
      const part=parts[j],o=temp.current;
      for(let i=0;i<count;i++){
        const b=oceanNavigationBuoys[i],bob=.13*Math.sin(t*1.28+b.phase)+.045*Math.sin(t*2.1+b.phase*.63);
        // The small fixed pole and coloured pennant ride the same vertical
        // bob as the floating body. Flags alternate orientation, not shape.
        o.position.set(b.x+Math.cos(b.yaw)*part.x,OCEAN_LEVEL+part.y+bob,b.z-Math.sin(b.yaw)*part.x);
        o.rotation.set(0,b.yaw,0);o.updateMatrix();mesh.setMatrixAt(i,o.matrix);
        if(initialize)mesh.setColorAt(i,part.color?(b.orange?ORANGE:RED):POLE);
      }
      mesh.instanceMatrix.needsUpdate=true;
      if(initialize&&mesh.instanceColor)mesh.instanceColor.needsUpdate=true;
    }
  }
  useLayoutEffect(()=>{place(0,true);},[]);
  useWorldFrame(({clock})=>{
    const t=clock.elapsedTime;
    // 30 Hz is plenty for gentle wave movement. No React state updates.
    if(t>=last.current&&t-last.current<1/30)return;last.current=t;place(t);
  });
  return <group>
    <instancedMesh ref={body} args={[undefined,undefined,count]} frustumCulled={false} raycast={()=>null}>
      <cylinderGeometry args={[.77,1.08,1.1,12]}/><meshStandardMaterial color="#ffffff" roughness={.69}/>
    </instancedMesh>
    <instancedMesh ref={cap} args={[undefined,undefined,count]} frustumCulled={false} raycast={()=>null}>
      <cylinderGeometry args={[.43,.77,.48,12]}/><meshStandardMaterial color="#ffffff" roughness={.64}/>
    </instancedMesh>
    <instancedMesh ref={pole} args={[undefined,undefined,count]} frustumCulled={false} raycast={()=>null}>
      <cylinderGeometry args={[.052,.071,2.50,6]}/><meshStandardMaterial color="#ffffff" roughness={.85}/>
    </instancedMesh>
    <instancedMesh ref={flag} args={[undefined,undefined,count]} frustumCulled={false} raycast={()=>null}>
      <boxGeometry args={[1.34,.72,.055]}/><meshStandardMaterial color="#ffffff" roughness={.85}/>
    </instancedMesh>
  </group>;
});
