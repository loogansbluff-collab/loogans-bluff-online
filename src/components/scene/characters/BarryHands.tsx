"use client";
import { useMemo } from "react";
import { DataTexture, SRGBColorSpace, Shape } from "three";

function ignoreRaycast() {}
const BARRY = { skin: "#d99a72", cuff: "#203e72", button: "#b5b9c0" };

export function makeBlueCoveralls() {
  const size = 32;
  const pixels = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const shade = (x + y) % 2 === 0 ? 3 : 0;
      pixels.set([38 + shade, 83 + shade, 153 + shade, 255], (y * size + x) * 4);
    }
  }
  const texture = new DataTexture(pixels, size, size);
  texture.colorSpace = SRGBColorSpace;
  texture.needsUpdate = true;
  return texture;
}

export function HeldTool({ side }: { side: -1 | 1 }) {
  const jaw = useMemo(() => {
    const s = new Shape();
    s.moveTo(-0.022, 0.18);
    s.lineTo(-0.052, 0.213);
    s.lineTo(-0.058, 0.267);
    s.lineTo(-0.027, 0.29);
    s.lineTo(-0.024, 0.246);
    s.lineTo(0.024, 0.246);
    s.lineTo(0.027, 0.29);
    s.lineTo(0.058, 0.267);
    s.lineTo(0.052, 0.213);
    s.lineTo(0.022, 0.18);
    s.closePath();
    return s;
  }, []);
  return (
    <group position={[0, 0.072, -0.018]} rotation={[0.70, 0, side * 0.65]}>
      {side === -1 ? (
        <>
          <mesh position={[0, 0.055, 0]} raycast={ignoreRaycast}>
            <cylinderGeometry args={[0.025, 0.027, 0.18, 12]} />
            <meshStandardMaterial color="#e4a52b" roughness={0.7} />
          </mesh>
          {[0.09, 0.12].map(y => (
            <mesh key={y} position={[0, y, 0]} raycast={ignoreRaycast}>
              <cylinderGeometry args={[0.027, 0.027, 0.012, 12]} />
              <meshStandardMaterial color="#252a31" roughness={0.8} />
            </mesh>
          ))}
          <mesh position={[0, 0.21, 0]} raycast={ignoreRaycast}>
            <cylinderGeometry args={[0.009, 0.011, 0.14, 10]} />
            <meshStandardMaterial color="#b6c0ca" metalness={0.35} roughness={0.36} />
          </mesh>
          <mesh position={[0, 0.289, 0]} raycast={ignoreRaycast}>
            <boxGeometry args={[0.021, 0.023, 0.006]} />
            <meshStandardMaterial color="#929da8" metalness={0.35} roughness={0.36} />
          </mesh>
        </>
      ) : (
        <>
          <mesh position={[0, 0.095, 0]} raycast={ignoreRaycast}>
            <boxGeometry args={[0.042, 0.20, 0.025]} />
            <meshStandardMaterial color="#aeb9c4" metalness={0.35} roughness={0.38} />
          </mesh>
          <mesh position={[0, 0, -0.012]} raycast={ignoreRaycast}>
            <extrudeGeometry args={[jaw, { depth: 0.024, bevelEnabled: false }]} />
            <meshStandardMaterial color="#bdc7cf" metalness={0.35} roughness={0.38} />
          </mesh>
          <mesh position={[0, -0.025, 0]} raycast={ignoreRaycast}>
            <torusGeometry args={[0.028, 0.008, 8, 16]} />
            <meshStandardMaterial color="#bdc7cf" metalness={0.35} roughness={0.38} />
          </mesh>
        </>
      )}
    </group>
  );
}

export function BarryHand({ side, plaid }: { side: -1 | 1; plaid: DataTexture }) {
  return (
    <group rotation={[-0.85, side * 0.12, side * -0.20]}>
      <mesh position={[0, -0.23, 0]} raycast={ignoreRaycast}>
        <cylinderGeometry args={[0.065, 0.091, 0.42, 16]} />
        <meshStandardMaterial map={plaid} roughness={0.95} />
      </mesh>
      <mesh position={[0, -0.024, 0]} raycast={ignoreRaycast}>
        <cylinderGeometry args={[0.065, 0.072, 0.058, 16]} />
        <meshStandardMaterial color={BARRY.cuff} />
      </mesh>
      <mesh position={[0.045 * side, -0.024, 0.048]} raycast={ignoreRaycast}>
        <sphereGeometry args={[0.009, 8, 8]} />
        <meshStandardMaterial color={BARRY.button} />
      </mesh>
      <mesh position={[0, 0.022, 0]} scale={[1, 1, 0.9]} raycast={ignoreRaycast}>
        <capsuleGeometry args={[0.044, 0.045, 6, 16]} />
        <meshStandardMaterial color={BARRY.skin} />
      </mesh>
      <HeldTool side={side} />
      {/* Rounded closed grip hides the handle end and the thumb. */}
      <group position={[0, 0.072, 0.008]} rotation={[0.35, 0, side * 0.28]}>
        <mesh scale={[1.13, 0.90, 0.94]} raycast={ignoreRaycast}>
          <sphereGeometry args={[0.059, 20, 16]} />
          <meshStandardMaterial color={BARRY.skin} />
        </mesh>
        {[-0.033, -0.011, 0.011, 0.033].map((x, i) => (
          <mesh key={i} position={[x, 0.032 - Math.abs(x) * 0.22, 0.022]} rotation={[1.25, 0, -x]} raycast={ignoreRaycast}>
            <capsuleGeometry args={[0.015, 0.018, 6, 12]} />
            <meshStandardMaterial color={BARRY.skin} />
          </mesh>
        ))}
      </group>
    </group>
  );
}

