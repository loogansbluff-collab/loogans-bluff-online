"use client";

import { useFrame } from "@react-three/fiber";
import { useRef } from "react";
import type { Group } from "three";
import { treeDimensions, TREES, BENCHES, type TreeSpec, type BenchSpec } from "@/lib/townDecor";

function LeafClump({ position, scale, color }: { position: [number, number, number]; scale: [number, number, number]; color: string }) {
  return (
    <mesh position={position} scale={scale}>
      <sphereGeometry args={[0.7, 8, 6]} />
      <meshStandardMaterial color={color} />
    </mesh>
  );
}

function PerimeterTree({ spec }: { spec: TreeSpec }) {
  const swayRef = useRef<Group>(null);
  const index = spec.variant;
  const height = 2.35 + (index % 4) * 0.22;
  const crownScale = 0.9 + (index % 5) * 0.04;
  const phase = index * 0.71;
  const lean = ((index % 5) - 2) * 0.014;
  const swayAmount = 0.014 + (index % 3) * 0.004;
  const isBroadleaf = index % 6 === 2;
  const foliageColor = ["#2f6b3b", "#356f3d", "#285d34", "#3f7844"][index % 4];
  const { crownY, trunkHeight } = treeDimensions(height, isBroadleaf);

  useFrame(({ clock }) => {
    if (!swayRef.current) return;
    const t = clock.elapsedTime;
    swayRef.current.rotation.z = lean + Math.sin(t * 0.66 + phase) * swayAmount;
    swayRef.current.rotation.x = Math.cos(t * 0.52 + phase * 0.8) * swayAmount * 0.4;
  });

  return (
    <group position={spec.position}>
      <group ref={swayRef}>
        <mesh position={[0, trunkHeight / 2, 0]}>
          <cylinderGeometry args={[0.17, 0.25, trunkHeight, 8]} />
          <meshStandardMaterial color={index % 2 === 0 ? "#5b3a24" : "#654128"} />
        </mesh>

        {isBroadleaf ? (
          <group position={[0, crownY + 0.12, 0]}>
            <LeafClump position={[-0.45, 0, 0]} scale={[1.05, 0.95, 1]} color={foliageColor} />
            <LeafClump position={[0.45, 0.08, 0.04]} scale={[1, 1.05, 0.95]} color="#3f7b46" />
            <LeafClump position={[0, 0.55, -0.04]} scale={[1.08, 1.08, 1]} color="#39743f" />
          </group>
        ) : (
          <group position={[0, crownY, 0]} scale={[crownScale, 1, crownScale]}>
            <mesh>
              <coneGeometry args={[1.02, height, 8]} />
              <meshStandardMaterial color={foliageColor} />
            </mesh>
          </group>
        )}
      </group>
    </group>
  );
}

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

export default function PerimeterDecor() {
  return (
    <group>
      {TREES.map((spec) => (
        <PerimeterTree key={spec.key} spec={spec} />
      ))}
      {BENCHES.map((spec) => (
        <ParkBench key={spec.key} spec={spec} />
      ))}
    </group>
  );
}
