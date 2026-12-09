"use client";

import { Hud } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { useRef } from "react";
import { Group, MathUtils, PerspectiveCamera, Vector3 } from "three";

function ignoreRaycast() {}

function Hand({ side }: { side: -1 | 1 }) {
  return (
    <group rotation={[-0.65, side * 0.1, side * -0.18]}>
      <mesh position={[0, -0.125, 0]} raycast={ignoreRaycast}>
        <capsuleGeometry args={[0.066, 0.21, 4, 8]} />
        <meshStandardMaterial color="#305569" />
      </mesh>
      <mesh position={[0, -0.016, 0]} raycast={ignoreRaycast}>
        <cylinderGeometry args={[0.069, 0.073, 0.038, 8]} />
        <meshStandardMaterial color="#233b49" />
      </mesh>
      <mesh position={[0, 0.048, 0]} scale={[1, 1, 0.75]} raycast={ignoreRaycast}>
        <capsuleGeometry args={[0.051, 0.045, 4, 8]} />
        <meshStandardMaterial color="#aa7658" />
      </mesh>
      <mesh position={[-side * 0.042, 0.05, 0.025]} rotation={[0, 0, side * -0.35]} raycast={ignoreRaycast}>
        <capsuleGeometry args={[0.021, 0.042, 4, 8]} />
        <meshStandardMaterial color="#aa7658" />
      </mesh>
    </group>
  );
}

function Arms() {
  const rig = useRef<Group>(null);
  const left = useRef<Group>(null);
  const right = useRef<Group>(null);
  const previousPosition = useRef<Vector3 | null>(null);
  const stride = useRef({ phase: 0, strength: 0 });

  useFrame(({ camera }, delta) => {
    if (!rig.current || !left.current || !right.current) return;

    camera.getWorldPosition(rig.current.position);
    camera.getWorldQuaternion(rig.current.quaternion);
    const position = rig.current.position;
    const previous = previousPosition.current ?? (previousPosition.current = position.clone());
    const distance = Math.hypot(position.x - previous.x, position.z - previous.z);
    previous.copy(position);

    const speed = delta > 0 ? distance / delta : 0;
    const gait = stride.current;
    gait.strength = MathUtils.damp(gait.strength, MathUtils.clamp(speed / 8, 0, 1), 10, delta);
    gait.phase = (gait.phase + Math.min(distance, 0.5) * 1.45) % (2 * Math.PI);
    const swing = Math.sin(gait.phase) * gait.strength;

    const aspect = camera instanceof PerspectiveCamera ? camera.aspect : 1;
    const widthScale = Math.min(aspect, 1);
    left.current.scale.setScalar(MathUtils.clamp(widthScale, 0.65, 1));
    right.current.scale.copy(left.current.scale);
    left.current.position.set(-0.41 * widthScale, -0.53 + swing * 0.038, -0.91 - swing * 0.055);
    right.current.position.set(0.41 * widthScale, -0.53 - swing * 0.038, -0.91 + swing * 0.055);
  });

  return (
    <group ref={rig}>
      <group ref={left}>
        <Hand side={-1} />
      </group>
      <group ref={right}>
        <Hand side={1} />
      </group>
    </group>
  );
}

export default function FirstPersonHands() {
  return (
    <Hud>
      <ambientLight intensity={1.5} />
      <directionalLight position={[2, 4, 3]} intensity={1.5} />
      <Arms />
    </Hud>
  );
}
