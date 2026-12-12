"use client";

import { Hud } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import { DataTexture, Group, MathUtils, PerspectiveCamera, RepeatWrapping, SRGBColorSpace, Vector3 } from "three";

function ignoreRaycast() {}

// Shared character appearance; additional characters can reuse the same rig.
const LARRY = { skin: "#d99a72", cuff: "#791d24", button: "#342326" };

function makePlaid() {
  const size = 64;
  const pixels = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const i = (y * size + x) * 4;
      const stripe = x % 32 < 12 || y % 32 < 12;
      const cross = x % 32 < 12 && y % 32 < 12;
      const thread = x % 32 === 15 || y % 32 === 15;
      const c = cross ? [48, 22, 26] : stripe ? [100, 25, 31] : thread ? [225, 110, 99] : [184, 39, 45];
      pixels.set([...c, 255], i);
    }
  }
  const texture = new DataTexture(pixels, size, size);
  texture.colorSpace = SRGBColorSpace;
  texture.wrapS = texture.wrapT = RepeatWrapping;
  texture.repeat.set(4, 3);
  texture.needsUpdate = true;
  return texture;
}

function Hand({ side, plaid }: { side: -1 | 1; plaid: DataTexture }) {
  return (
    <group rotation={[-0.85, side * 0.12, side * -0.20]}>
      <mesh position={[0, -0.195, 0]} raycast={ignoreRaycast}>
        <cylinderGeometry args={[0.065, 0.091, 0.35, 16]} />
        <meshStandardMaterial map={plaid} roughness={0.95} />
      </mesh>
      <mesh position={[0, -0.024, 0]} raycast={ignoreRaycast}>
        <cylinderGeometry args={[0.065, 0.072, 0.058, 16]} />
        <meshStandardMaterial color={LARRY.cuff} />
      </mesh>
      <mesh position={[0.045 * side, -0.024, 0.048]} raycast={ignoreRaycast}>
        <sphereGeometry args={[0.009, 8, 8]} />
        <meshStandardMaterial color={LARRY.button} />
      </mesh>
      <mesh position={[0, 0.022, 0]} raycast={ignoreRaycast}>
        <capsuleGeometry args={[0.044, 0.045, 4, 12]} />
        <meshStandardMaterial color={LARRY.skin} />
      </mesh>
      <mesh position={[0, 0.075, 0]} scale={[1.15, 1, 0.72]} raycast={ignoreRaycast}>
        <sphereGeometry args={[0.054, 12, 10]} />
        <meshStandardMaterial color={LARRY.skin} />
      </mesh>
      {[-0.036, -0.012, 0.012, 0.036].map((x, i) => (
        <mesh key={i} position={[x, 0.115 - Math.abs(x) * 0.28, 0.012]} rotation={[0.45, 0, -x * 2]} raycast={ignoreRaycast}>
          <capsuleGeometry args={[0.013, 0.036, 4, 8]} />
          <meshStandardMaterial color={LARRY.skin} />
        </mesh>
      ))}
      <mesh position={[-side * 0.049, 0.065, 0.027]} rotation={[0.3, 0, side * -0.55]} raycast={ignoreRaycast}>
        <capsuleGeometry args={[0.019, 0.042, 4, 8]} />
        <meshStandardMaterial color={LARRY.skin} />
      </mesh>
    </group>
  );
}

function Arms() {
  const plaid = useMemo(makePlaid, []);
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
    left.current.position.set(-0.44 * widthScale, -0.55 + swing * 0.038, -0.91 - swing * 0.055);
    right.current.position.set(0.44 * widthScale, -0.55 - swing * 0.038, -0.91 + swing * 0.055);
  });

  return (
    <group ref={rig}>
      <group ref={left}>
        <Hand side={-1} plaid={plaid} />
      </group>
      <group ref={right}>
        <Hand side={1} plaid={plaid} />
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
