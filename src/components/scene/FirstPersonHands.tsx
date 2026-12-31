"use client";

import { Hud } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import type { ComponentType } from "react";
import { DataTexture, Group, MathUtils, PerspectiveCamera, Vector3 } from "three";

import { thirdPersonVisual } from "@/lib/thirdPersonCamera";
import { useGameStore } from "@/state/gameStore";

import { LarryHand, makePlaid } from "@/components/scene/characters/LarryHands";

import { BarryHand, makeBlueCoveralls } from "@/components/scene/characters/BarryHands";

import { GarryHand, makeGreenShirt } from "@/components/scene/characters/GarryHands";

type HandProps = { side: -1 | 1; plaid: DataTexture };
type CharacterVisuals = { Hand: ComponentType<HandProps>; makeTexture: () => DataTexture };
const LARRY_VISUALS: CharacterVisuals = { Hand: LarryHand, makeTexture: makePlaid };

const BARRY_VISUALS: CharacterVisuals = { Hand: BarryHand, makeTexture: makeBlueCoveralls };

const GARRY_VISUALS: CharacterVisuals = { Hand: GarryHand, makeTexture: makeGreenShirt };

const TAP_DURATION = 0.42;
const TAP_COOLDOWN = 0.12;
function tapAmount(elapsed: number) {
  const t = MathUtils.clamp(elapsed / TAP_DURATION, 0, 1);
  return t < 0.35 ? Math.sin(t / 0.35 * Math.PI / 2) : Math.cos((t - 0.35) / 0.65 * Math.PI / 2);
}

function Arms({ visuals, worldFallback = false }: { visuals: CharacterVisuals; worldFallback?: boolean }) {
  const { Hand, makeTexture } = visuals;
  const plaid = useMemo(makeTexture, [makeTexture]);
  useEffect(() => () => plaid.dispose(), [plaid]);
  const rig = useRef<Group>(null);
  const left = useRef<Group>(null);
  const right = useRef<Group>(null);
  const previousPosition = useRef<Vector3 | null>(null);
  const stride = useRef({ phase: 0, strength: 0 });

  const action = useRef<{ side: -1 | 1; elapsed: number; impactSent: boolean } | null>(null);
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.code !== "KeyQ" && event.code !== "KeyG") return;
      if (event.repeat || event.ctrlKey || event.altKey || event.metaKey || event.defaultPrevented) return;
      const target = event.target;
      if (target instanceof HTMLElement && (target.isContentEditable || target.closest("input,textarea,select,button,[role=dialog]"))) return;
      const { mode } = useGameStore.getState();
      if ((mode !== "street" && mode !== "interior") || action.current) return;
      if (event.isTrusted && !document.pointerLockElement) return;
      event.preventDefault();
      action.current = { side: event.code === "KeyQ" ? -1 : 1, elapsed: 0, impactSent: false };
      if (mode === "street") window.dispatchEvent(new CustomEvent("loogans-tool-swing", { detail: { side: action.current.side } }));
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  useFrame(({ camera }, delta) => {
    if (!rig.current || !left.current || !right.current) return;

    rig.current.visible = !worldFallback || thirdPersonVisual.fallback;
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
      if (!action.current.impactSent && action.current.elapsed >= TAP_DURATION * 0.35) {
        action.current.impactSent = true;
        const { mode, testCharacter } = useGameStore.getState();
        if (mode === "interior") window.dispatchEvent(new CustomEvent("loogans-interior-impact", { detail: { key: action.current.side === -1 ? "Q" : "G", character: testCharacter, side: action.current.side } }));
        if (mode === "street") window.dispatchEvent(new CustomEvent("loogans-tool-impact", { detail: { character: testCharacter, side: action.current.side } }));
      }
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
  const character = useGameStore(state => state.testCharacter);
  const useWorldView = useGameStore(state => state.mode === "street" && state.walkingView === "third");
  useEffect(() => {
    const onSelect = (event: KeyboardEvent) => {
      if (event.code !== "Digit1" && event.code !== "Digit2" && event.code !== "Digit3") return;
      if (event.repeat || event.ctrlKey || event.altKey || event.metaKey || event.defaultPrevented) return;
      const target = event.target;
      if (target instanceof HTMLElement && (target.isContentEditable || target.closest("input,textarea,select,button,[role=dialog]"))) return;
      const state = useGameStore.getState();
      if (state.mode !== "street" && state.mode !== "interior") return;
      if (!document.pointerLockElement) return;
      event.preventDefault();
      state.setTestCharacter(event.code === "Digit1" ? "larry" : event.code === "Digit2" ? "barry" : "garry");
    };
    window.addEventListener("keydown", onSelect);
    return () => window.removeEventListener("keydown", onSelect);
  }, []);
  const visuals = character === "garry" ? GARRY_VISUALS : character === "barry" ? BARRY_VISUALS : LARRY_VISUALS;
  // ThirdPersonView renders the world once; priority 2 draws only this HUD.
  // Preserve the original depth-independent hands during automatic eye fallback.
  return (
    <Hud renderPriority={useWorldView ? 2 : 1}>
      <ambientLight intensity={1.5} />
      <directionalLight position={[2, 4, 3]} intensity={1.5} />
      <Arms key={character} visuals={visuals} worldFallback={useWorldView} />
    </Hud>
  );
}
