"use client";

import { useMemo } from "react";
import { BufferGeometry, DataTexture, DoubleSide, Shape, SRGBColorSpace, Vector3 } from "three";

function ignoreRaycast() {}
const GARRY_SKIN = "#d99a72";

export function makeGreenShirt() {
  const texture = new DataTexture(new Uint8Array([57, 149, 65, 255]), 1, 1);
  texture.colorSpace = SRGBColorSpace;
  texture.needsUpdate = true;
  return texture;
}

function HeldTool({ side }: { side: -1 | 1 }) {
  const blade = useMemo(() => {
    const s = new Shape();
    s.moveTo(-0.024, 0.16);
    s.quadraticCurveTo(-0.075, 0.18, -0.07, 0.245);
    s.quadraticCurveTo(-0.06, 0.295, 0, 0.335);
    s.quadraticCurveTo(0.06, 0.295, 0.07, 0.245);
    s.quadraticCurveTo(0.075, 0.18, 0.024, 0.16);
    s.closePath();
    return s;
  }, []);
  // A shallow bag-shaped mesh made from converging strands and circular rows.
  const net = useMemo(() => {
    const pts: Vector3[] = [];
    const point = (a: number, t: number) => new Vector3(
      Math.cos(a) * 0.115 * (1 - 0.88 * t),
      0.345 + Math.sin(a) * 0.135 * (1 - 0.88 * t),
      -0.19 * t
    );
    for (let i = 0; i < 20; i++) {
      const a = i / 20 * Math.PI * 2;
      for (let j = 0; j < 6; j++) {
        pts.push(point(a, j / 6), point(a, (j + 1) / 6));
        pts.push(point(a, (j + 1) / 6), point(a + Math.PI / 10, (j + 1) / 6));
      }
    }
    return new BufferGeometry().setFromPoints(pts);
  }, []);
  return (
    <group position={[0, 0.072, -0.018]} rotation={[0.70, 0, side * 0.65]}>
      {side === -1 ? (
        <>
          <mesh position={[0, 0.055, 0]} raycast={ignoreRaycast}>
            <cylinderGeometry args={[0.025, 0.028, 0.17, 12]} />
            <meshStandardMaterial color="#9d6e40" roughness={0.85} />
          </mesh>
          <mesh position={[0, 0.15, 0]} raycast={ignoreRaycast}>
            <cylinderGeometry args={[0.015, 0.019, 0.065, 12]} />
            <meshStandardMaterial color="#a9b5bd" metalness={0.3} roughness={0.45} />
          </mesh>
          <mesh position={[0, 0, -0.009]} raycast={ignoreRaycast}>
            <extrudeGeometry args={[blade, { depth: 0.018, bevelEnabled: true, bevelSize: 0.004, bevelThickness: 0.004, bevelSegments: 2, steps: 1 }]} />
            <meshStandardMaterial color="#b6bfc5" metalness={0.3} roughness={0.43} side={DoubleSide} />
          </mesh>
          <mesh position={[0, 0.235, 0.013]} raycast={ignoreRaycast}>
            <boxGeometry args={[0.012, 0.11, 0.009]} />
            <meshStandardMaterial color="#8997a0" roughness={0.5} />
          </mesh>
        </>
      ) : (
        <>
          <mesh position={[0, 0.09, 0]} raycast={ignoreRaycast}>
            <cylinderGeometry args={[0.018, 0.022, 0.26, 12]} />
            <meshStandardMaterial color="#ad7949" roughness={0.85} />
          </mesh>
          <mesh position={[0, 0.345, 0]} scale={[1, 1.174, 1]} raycast={ignoreRaycast}>
            <torusGeometry args={[0.115, 0.009, 10, 32]} />
            <meshStandardMaterial color="#929da7" metalness={0.3} roughness={0.45} />
          </mesh>
          <lineSegments geometry={net} raycast={ignoreRaycast}>
            <lineBasicMaterial color="#e6dfc9" transparent opacity={0.85} />
          </lineSegments>
        </>
      )}
    </group>
  );
}

export function GarryHand({ side, plaid }: { side: -1 | 1; plaid: DataTexture }) {
  return (
    <group rotation={[-0.85, side * 0.12, side * -0.20]}>
      <mesh position={[0, -0.14, 0]} raycast={ignoreRaycast}>
        <cylinderGeometry args={[0.055, 0.073, 0.28, 16]} />
        <meshStandardMaterial color={GARRY_SKIN} roughness={0.88} />
      </mesh>
      <mesh position={[0, -0.35, 0]} raycast={ignoreRaycast}>
        <cylinderGeometry args={[0.079, 0.091, 0.18, 16]} />
        <meshStandardMaterial map={plaid} roughness={0.95} />
      </mesh>
      <mesh position={[0, -0.265, 0]} raycast={ignoreRaycast}>
        <cylinderGeometry args={[0.081, 0.081, 0.024, 16]} />
        <meshStandardMaterial color="#286e38" roughness={0.95} />
      </mesh>
      <mesh position={[0, 0.022, 0]} scale={[1, 1, 0.9]} raycast={ignoreRaycast}>
        <capsuleGeometry args={[0.044, 0.045, 6, 16]} />
        <meshStandardMaterial color={GARRY_SKIN} />
      </mesh>
      <HeldTool side={side} />
      {/* Rounded closed grip hides the handle end and the thumb. */}
      <group position={[0, 0.072, 0.008]} rotation={[0.35, 0, side * 0.28]}>
        <mesh scale={[1.13, 0.90, 0.94]} raycast={ignoreRaycast}>
          <sphereGeometry args={[0.059, 20, 16]} />
          <meshStandardMaterial color={GARRY_SKIN} />
        </mesh>
        {[-0.033, -0.011, 0.011, 0.033].map((x, i) => (
          <mesh key={i} position={[x, 0.032 - Math.abs(x) * 0.22, 0.022]} rotation={[1.25, 0, -x]} raycast={ignoreRaycast}>
            <capsuleGeometry args={[0.015, 0.018, 6, 12]} />
            <meshStandardMaterial color={GARRY_SKIN} />
          </mesh>
        ))}
      </group>
    </group>
  );
}

