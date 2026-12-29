"use client";

import { useMemo } from "react";
import { CatmullRomCurve3, DataTexture, RepeatWrapping, SRGBColorSpace, Vector3 } from "three";

function ignoreRaycast() {}

// Larry visual assets. Keep movement and input in the shared first-person rig.
const LARRY = { skin: "#d99a72", cuff: "#791d24", button: "#342326" };

export function makePlaid() {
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

// Tool geometry is visual only. Each tool follows its existing walking hand.
export function HeldTool({ side }: { side: -1 | 1 }) {
  const crowbar = useMemo(() => new CatmullRomCurve3([
    new Vector3(0, -0.018, 0),
    new Vector3(0, 0.10, 0),
    new Vector3(0, 0.22, 0),
    new Vector3(0.018, 0.265, 0),
    new Vector3(0.061, 0.268, 0),
    new Vector3(0.082, 0.235, 0),
  ]), []);
  return (
    <group position={[0, 0.072, -0.018]} rotation={[0.70, 0, side * 0.65]}>
      {side === 1 ? (
        <>
          <mesh position={[0, 0.1135, 0]} raycast={ignoreRaycast}>
            <cylinderGeometry args={[0.019, 0.022, 0.263, 10]} />
            <meshStandardMaterial color="#aa7544" roughness={0.85} />
          </mesh>
          <mesh position={[0, 0.233, 0]} raycast={ignoreRaycast}>
            <boxGeometry args={[0.145, 0.055, 0.055]} />
            <meshStandardMaterial color="#66717b" metalness={0.25} roughness={0.5} />
          </mesh>
          <mesh position={[-0.075, 0.233, 0]} rotation={[0, 0, Math.PI / 2]} raycast={ignoreRaycast}>
            <cylinderGeometry args={[0.036, 0.036, 0.035, 12]} />
            <meshStandardMaterial color="#a6afb5" metalness={0.3} roughness={0.5} />
          </mesh>
          {[-0.017, 0.017].map((z) => (
            <mesh key={z} position={[0.078, 0.215, z]} rotation={[0, 0, -0.55]} raycast={ignoreRaycast}>
              <boxGeometry args={[0.07, 0.018, 0.018]} />
              <meshStandardMaterial color="#66717b" metalness={0.25} roughness={0.5} />
            </mesh>
          ))}
        </>
      ) : (
        <>
          <mesh raycast={ignoreRaycast}>
            <tubeGeometry args={[crowbar, 24, 0.017, 8, false]} />
            <meshStandardMaterial color="#a52b32" metalness={0.15} roughness={0.55} />
          </mesh>
          <mesh position={[0.082, 0.229, 0]} rotation={[0, 0, 0.45]} raycast={ignoreRaycast}>
            <boxGeometry args={[0.04, 0.035, 0.022]} />
            <meshStandardMaterial color="#a6afb5" metalness={0.3} roughness={0.5} />
          </mesh>
        </>
      )}
    </group>
  );
}

export function LarryHand({ side, plaid }: { side: -1 | 1; plaid: DataTexture }) {
  return (
    <group rotation={[-0.85, side * 0.12, side * -0.20]}>
      <mesh position={[0, -0.23, 0]} raycast={ignoreRaycast}>
        <cylinderGeometry args={[0.065, 0.091, 0.42, 16]} />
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
      <mesh position={[0, 0.022, 0]} scale={[1, 1, 0.9]} raycast={ignoreRaycast}>
        <capsuleGeometry args={[0.044, 0.045, 6, 16]} />
        <meshStandardMaterial color={LARRY.skin} />
      </mesh>
      <HeldTool side={side} />
      {/* Rounded closed grip hides the handle end and the thumb. */}
      <group position={[0, 0.072, 0.008]} rotation={[0.35, 0, side * 0.28]}>
        <mesh scale={[1.13, 0.90, 0.94]} raycast={ignoreRaycast}>
          <sphereGeometry args={[0.059, 20, 16]} />
          <meshStandardMaterial color={LARRY.skin} />
        </mesh>
        {[-0.033, -0.011, 0.011, 0.033].map((x, i) => (
          <mesh key={i} position={[x, 0.032 - Math.abs(x) * 0.22, 0.022]} rotation={[1.25, 0, -x]} raycast={ignoreRaycast}>
            <capsuleGeometry args={[0.015, 0.018, 6, 12]} />
            <meshStandardMaterial color={LARRY.skin} />
          </mesh>
        ))}
      </group>
    </group>
  );
}

