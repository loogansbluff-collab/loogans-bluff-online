"use client";
import { doorMessageId } from "@/data/doorwayJokes";
import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { MathUtils, type Group } from "three";
import { useGameStore } from "@/state/gameStore";
import DoorwayMessage from "@/components/scene/DoorwayMessage";
import type { AutomaticDoorSpec } from "@/lib/automaticDoors";

// Local +Z faces the street; callers rotate the assembly to match the facade.
export default function AutomaticDoor({ door, position, rotation = 0, children }: { door: AutomaticDoorSpec; position: [number, number, number]; rotation?: number; children?: React.ReactNode }) {
  const hinge = useRef<Group>(null);
  const { width, height } = door;
  useFrame((_, delta) => {
    if (!hinge.current) return;
    const { mode, playerPosition, businessEntryLockUntil } = useGameStore.getState();
    const distance = (playerPosition[2] - door.z) * door.direction;
    const open = mode === "street" && Date.now()>=businessEntryLockUntil && Math.abs(playerPosition[0] - door.x) < width / 2 + 0.7 && distance >= 0 && distance < 2.8;
    hinge.current.rotation.y = MathUtils.damp(hinge.current.rotation.y, open ? -Math.PI * 0.48 : 0, 10, delta);
  });
  return <group position={position} rotation={[0, rotation, 0]}>
    <mesh position={[0, height / 2, 0.012]}><boxGeometry args={[width, height, 0.025]} /><meshBasicMaterial color="#080e1b" toneMapped={false} /></mesh>
    <DoorwayMessage buildingId={doorMessageId(door.id, door.unit)} kind={door.id === "LB-TAVERN-001" ? "barEntrance" : "entrance"} position={[0, height * 0.64, 0.03]} rotation={[0, 0, 0]} width={width * 0.89} />
    <group ref={hinge} position={[-width / 2, height / 2, 0.09]}>
      <mesh position={[width / 2, 0, 0]}><boxGeometry args={[width, height, 0.12]} /><meshStandardMaterial color="#171717" /></mesh>
      <mesh position={[width * 0.83, 0, 0.075]}><sphereGeometry args={[0.045, 10, 10]} /><meshStandardMaterial color="#d6b36a" /></mesh>
      {children}
    </group>
  </group>;
}
