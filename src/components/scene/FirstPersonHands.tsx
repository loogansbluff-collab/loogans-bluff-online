"use client";

import { Hud } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import { CatmullRomCurve3, DataTexture, Group, MathUtils, PerspectiveCamera, RepeatWrapping, SRGBColorSpace, Vector3 } from "three";

import { useGameStore } from "@/state/gameStore";

function ignoreRaycast() {}

const TAP_DURATION = 0.42;
const TAP_COOLDOWN = 0.12;
function tapAmount(elapsed: number) {
  const t = MathUtils.clamp(elapsed / TAP_DURATION, 0, 1);
  return t < 0.35 ? Math.sin(t / 0.35 * Math.PI / 2) : Math.cos((t - 0.35) / 0.65 * Math.PI / 2);
}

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

// Tool geometry is visual only. Each tool follows its existing walking hand.
function HeldTool({ side }: { side: -1 | 1 }) {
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

function Hand({ side, plaid }: { side: -1 | 1; plaid: DataTexture }) {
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

function Arms() {
  const plaid = useMemo(makePlaid, []);
  const rig = useRef<Group>(null);
  const left = useRef<Group>(null);
  const right = useRef<Group>(null);
  const previousPosition = useRef<Vector3 | null>(null);
  const stride = useRef({ phase: 0, strength: 0 });

  const action = useRef<{ side: -1 | 1; elapsed: number } | null>(null);
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.code !== "KeyQ" && event.code !== "KeyG") return;
      if (event.repeat || event.ctrlKey || event.altKey || event.metaKey || event.defaultPrevented) return;
      const target = event.target;
      if (target instanceof HTMLElement && (target.isContentEditable || target.closest("input,textarea,select,button,[role=dialog]"))) return;
      const { mode, selectedId } = useGameStore.getState();
      if ((mode !== "street" && mode !== "interior") || selectedId !== null || action.current) return;
      if (event.isTrusted && !document.pointerLockElement) return;
      event.preventDefault();
      action.current = { side: event.code === "KeyQ" ? -1 : 1, elapsed: 0 };
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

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

    let leftTap = 0;
    let rightTap = 0;
    if (action.current) {
      action.current.elapsed += Math.min(delta, 0.1);
      const amount = tapAmount(action.current.elapsed);
      if (action.current.side === -1) leftTap = amount;
      else rightTap = amount;
      if (action.current.elapsed >= TAP_DURATION + TAP_COOLDOWN) action.current = null;
    }

    const aspect = camera instanceof PerspectiveCamera ? camera.aspect : 1;
    const widthScale = Math.min(aspect, 1);
    left.current.scale.setScalar(MathUtils.clamp(widthScale, 0.65, 1));
    right.current.scale.copy(left.current.scale);
    left.current.position.set(-0.44 * widthScale, -0.55 + swing * 0.038, -0.91 - swing * 0.055);
    right.current.position.set(0.44 * widthScale, -0.55 - swing * 0.038, -0.91 + swing * 0.055);
    // Same forward tap for either hand; untouched hand keeps walking sway.
    left.current.position.z -= leftTap * 0.27;
    right.current.position.z -= rightTap * 0.27;
    left.current.position.y += leftTap * 0.10;
    right.current.position.y += rightTap * 0.10;
    left.current.position.x += leftTap * 0.09 * widthScale;
    right.current.position.x -= rightTap * 0.09 * widthScale;
    left.current.rotation.x = -leftTap * 0.28;
    right.current.rotation.x = -rightTap * 0.28;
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
