"use client";

import { useMemo } from "react";
import { treeLots, benchPositions } from "@/lib/townDecor";
import TreeScenery, {type TreePlacement} from "./TreeScenery";

function ParkBench({ position }: { position: [number, number, number] }) {
  return (
    <group position={position}>
      <mesh position={[-0.5, 0.23, 0]}>
        <boxGeometry args={[0.14, 0.46, 0.34]} />
        <meshStandardMaterial color="#4a3424" />
      </mesh>
      <mesh position={[0.5, 0.23, 0]}>
        <boxGeometry args={[0.14, 0.46, 0.34]} />
        <meshStandardMaterial color="#4a3424" />
      </mesh>
      <mesh position={[0, 0.45, 0]}>
        <boxGeometry args={[1.5, 0.14, 0.42]} />
        <meshStandardMaterial color="#6b4f32" />
      </mesh>
      <mesh position={[0, 0.82, 0.19]}>
        <boxGeometry args={[1.5, 0.5, 0.12]} />
        <meshStandardMaterial color="#6b4f32" />
      </mesh>
    </group>
  );
}

export default function SouthTrees() {
  const trees=useMemo<TreePlacement[]>(()=>treeLots.map(({position:[x,y,z]},i)=>({
    x,y,z,kind:i%3===0?"birch":"linden",height:4.8+(i%4)*.28,radius:1.5+(i%3)*.14,variant:i,
  })),[]);
  return (
    <group>
      <TreeScenery trees={trees} groundShade/>

      {benchPositions.map((position) => (
        <ParkBench key={`bench-${position[0]}`} position={position} />
      ))}
    </group>
  );
}
