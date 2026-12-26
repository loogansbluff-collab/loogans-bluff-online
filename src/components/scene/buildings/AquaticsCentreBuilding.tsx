"use client";

import AutomaticDoor from "@/components/scene/AutomaticDoor";
import { automaticDoors } from "@/lib/automaticDoors";

import { Text } from "@react-three/drei";
import { useWorldFrame } from "@/lib/useWorldFrame";
import type { ThreeEvent } from "@react-three/fiber";
import { useRef } from "react";
import type { Group } from "three";
import { townData, type BuildingData } from "@/data/town";

type Handler = (event: ThreeEvent<PointerEvent>) => void;

const WINDOW_X = [-6.4, -4.25, -2.1, 2.1, 4.25, 6.4];
const WINDOW_Y = [2.5, 5.25, 8.0];
const STALL_X = [-11.5, -8.2, -4.9, 4.9, 8.2, 11.5];
const STALL_ROW_Z = [9.7, 18.9];

export default function AquaticsCentreBuilding({
  building,
  onPointerDown,
  onPointerUp,
}: {
  building: BuildingData;
  onPointerDown: Handler;
  onPointerUp: Handler;
}) {
  const [x, , z] = building.position;
  const [width, height, depth] = building.size;
  const access = townData.roads.find(r => r.id === "LB-ROAD-NS-NORTH-001")!;
  const exitZ = access.position[2] - access.size[2] / 2 - z;
  const apronZ = depth / 2 + 0.3;
  const frontZ = depth / 2 + 0.055;
  const automaticDoor = automaticDoors.find(door => door.id === building.id);
  const warningTextRef = useRef<Group>(null);

  useWorldFrame(({ clock }) => {
    if (!warningTextRef.current) return;
    const pulse = 1 + Math.sin(clock.elapsedTime * 3.2) * 0.035;
    warningTextRef.current.scale.set(pulse, pulse, 1);
  });

  return (
    <group>
      <group position={[x, 0, z]} onPointerDown={onPointerDown} onPointerUp={onPointerUp}>
        <mesh position={[0, height / 2, 0]}>
          <boxGeometry args={[width, height, depth]} />
          <meshStandardMaterial color={building.color} />
        </mesh>

        <mesh position={[0, height + 0.12, 0]}>
          <boxGeometry args={[width + 0.4, 0.24, depth + 0.4]} />
          <meshStandardMaterial color="#111111" />
        </mesh>

        {WINDOW_Y.flatMap((windowY) =>
          WINDOW_X.map((windowX) => (
            <group key={`${windowX}-${windowY}`} position={[windowX, windowY, frontZ]}>
              <mesh>
                <boxGeometry args={[1.55, 1.55, 0.09]} />
                <meshStandardMaterial color="#91c9df" emissive="#6aa9c2" emissiveIntensity={0.28} />
              </mesh>
              <mesh position={[0, 0, 0.06]}>
                <boxGeometry args={[0.055, 1.55, 0.035]} />
                <meshStandardMaterial color="#d9dde0" />
              </mesh>
              <mesh position={[0, 0, 0.06]}>
                <boxGeometry args={[1.55, 0.055, 0.035]} />
                <meshStandardMaterial color="#d9dde0" />
              </mesh>
            </group>
          )),
        )}

        {automaticDoor ? <AutomaticDoor door={automaticDoor} position={[0, 0, frontZ + 0.09]} /> : null}

        <group position={[0, 9.75, frontZ + 0.16]}>
          <mesh>
            <boxGeometry args={[16.8, 1.05, 0.07]} />
            <meshStandardMaterial color="#101820" emissive="#0b3d91" emissiveIntensity={0.22} />
          </mesh>
          <group ref={warningTextRef} position={[0, 0, 0.06]}>
            <Text
              fontSize={0.46}
              maxWidth={15.9}
              textAlign="center"
              anchorX="center"
              anchorY="middle"
              color="#38bdf8"
              outlineWidth={0.025}
              outlineColor="#0b3d91"
            >
              BLUFF AQUATICS CENTER - SWIM & PLAY AT OWN RISK
            </Text>
          </group>
        </group>
      </group>

      <group position={[x, 0, z]}>
        {/* Separate parking bays meet the pedestrian aisle without buried faces. */}
        {[-1, 1].map(side => (
          <mesh key={side} position={[side * 7.75, 0.035, 14.5]}>
            <boxGeometry args={[12.5, 0.07, 16]} />
            <meshStandardMaterial color="#55585b" />
          </mesh>
        ))}
        <mesh position={[0, 0.055, (apronZ + exitZ) / 2]}>
          <boxGeometry args={[3, 0.11, exitZ - apronZ]} />
          <meshStandardMaterial color="#abaea6" />
        </mesh>

        {STALL_ROW_Z.flatMap((rowZ) =>
          STALL_X.map((stallX) => (
            <mesh key={`${rowZ}-${stallX}`} position={[stallX, 0.085, rowZ]}>
              <boxGeometry args={[0.08, 0.025, 4.2]} />
              <meshStandardMaterial color="#eee8d6" />
            </mesh>
          )),
        )}

        {[-13.2, -3.2, 3.2, 13.2].map((lineX) => (
          <mesh key={lineX} position={[lineX, 0.085, 14.5]}>
            <boxGeometry args={[0.08, 0.025, 14.4]} />
            <meshStandardMaterial color="#eee8d6" />
          </mesh>
        ))}

        {[7.6, 11.8, 17.1, 21.3].flatMap(lineZ => [-1, 1].map(side => (
          <mesh key={lineZ * side} position={[side * 7.35, 0.086, lineZ]}>
            <boxGeometry args={[11.7, 0.025, 0.08]} />
            <meshStandardMaterial color="#eee8d6" />
          </mesh>
        )))}
      </group>
    </group>
  );
}
