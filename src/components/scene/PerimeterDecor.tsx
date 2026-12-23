"use client";

import { useEffect,useMemo } from "react";
import { BufferGeometry,Color,Float32BufferAttribute } from "three";
import { TREES, BENCHES, type BenchSpec } from "@/lib/townDecor";
import TreeScenery, { type TreePlacement } from "./TreeScenery";

function ParkBench({ spec }: { spec: BenchSpec }) {
  return (
    <group position={spec.position} rotation={[0, spec.rotationY, 0]}>
      <mesh position={[-0.48, 0.22, 0]}>
        <boxGeometry args={[0.14, 0.44, 0.18]} />
        <meshStandardMaterial color="#4a3424" />
      </mesh>
      <mesh position={[0.48, 0.22, 0]}>
        <boxGeometry args={[0.14, 0.44, 0.18]} />
        <meshStandardMaterial color="#4a3424" />
      </mesh>
      <mesh position={[0, 0.45, 0]}>
        <boxGeometry args={[1.45, 0.14, 0.42]} />
        <meshStandardMaterial color="#6b4f32" />
      </mesh>
      <mesh position={[0, 0.84, 0.24]}>
        <boxGeometry args={[1.45, 0.48, 0.12]} />
        <meshStandardMaterial color="#6b4f32" />
      </mesh>
    </group>
  );
}

// Maintained grass verge outside the west sidewalk. Taper into the
// surrounding grass before intersections and trail entrances.
function westVerge(){
  const positions:number[]=[],colors:number[]=[],indices:number[]=[];
  const base=new Color("#314a35"),grass=new Color("#557849"),tint=new Color();
  for(const [start,end] of [[-187,-57.5],[-44.5,34.0]]){
    const rows=Math.ceil((end-start)/1.0),offset=positions.length/3;
    for(let i=0;i<=rows;i++){
      const z=start+(end-start)*i/rows,fade=Math.min(1,i/2,(rows-i)/2);
      for(let j=0;j<=6;j++){
        const x=-41.0+j*.49,edge=Math.min(1,j/1.3,(6-j)/1.3);
        tint.copy(base).lerp(grass,fade*edge*(.83+.1*Math.sin(z*.87+j*1.5)));
        positions.push(x,.012,z);colors.push(tint.r,tint.g,tint.b);
        if(i&&j){const d=offset+i*7+j,c=d-1,b=d-7,a=b-1;indices.push(a,c,b,b,c,d);}
      }
    }
  }
  const geometry=new BufferGeometry();
  geometry.setAttribute("position",new Float32BufferAttribute(positions,3));
  geometry.setAttribute("color",new Float32BufferAttribute(colors,3));
  geometry.setIndex(indices);geometry.computeVertexNormals();return geometry;
}

export default function PerimeterDecor() {
  const trees=useMemo<TreePlacement[]>(()=>TREES.map(({position:[x,y,z],variant})=>({
    x,y,z,kind:"linden",height:4.65+(variant%4)*.19,radius:1.26+(variant%3)*.13,variant,
  })),[]);
  const verge=useMemo(westVerge,[]);
  useEffect(()=>()=>verge.dispose(),[verge]);
  return (
    <group>
      <mesh geometry={verge} raycast={()=>null}><meshStandardMaterial vertexColors roughness={1}/></mesh>
      <TreeScenery trees={trees} groundShade/>
      {BENCHES.map((spec) => (
        <ParkBench key={spec.key} spec={spec} />
      ))}
    </group>
  );
}
