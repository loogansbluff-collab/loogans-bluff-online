"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { Group, Raycaster, Vector2, Vector3 } from "three";
import { useGameStore } from "@/state/gameStore";

import { COLLECTIBLE_SHAKE_MS, collectibleShakeOffset } from "@/lib/collectibleShake";
import { exteriorSource } from "@/lib/playerInventory";
import { PROPS } from "@/data/exteriorProps";
import { buildExterior } from "./exteriorModels";
import { Text } from "@react-three/drei";

function ExteriorModel({ kind }: { kind: string }) {
  const { geometry, labels, scale, floor } = useMemo(() => buildExterior(kind), [kind]);
  useEffect(() => () => geometry.dispose(), [geometry]);
  return (
    <>
      <mesh geometry={geometry}>
        <meshStandardMaterial vertexColors roughness={0.84} />
      </mesh>
      {labels.map(({ text, y, z, size }, index) => (
        <Text
          key={index}
          position={[0, (y - floor) * scale, z * scale]}
          fontSize={size * scale}
          color={
            ["ambulance", "wanted", "taxi", "battery", "headstone", "bingo", "eight", "parcels", "posters"].includes(
              kind,
            )
              ? "#172036"
              : "#fff9df"
          }
          anchorX="center"
          anchorY="middle"
        >
          {text}
        </Text>
      ))}
    </>
  );
}

function Box({ p, s, color }: { p: [number, number, number]; s: [number, number, number]; color: string }) {
  return (
    <mesh position={p}>
      <boxGeometry args={s} />
      <meshStandardMaterial color={color} roughness={0.85} />
    </mesh>
  );
}
function Cylinder({
  p,
  top,
  bottom,
  h,
  color,
}: {
  p: [number, number, number];
  top: number;
  bottom: number;
  h: number;
  color: string;
}) {
  return (
    <mesh position={p}>
      <cylinderGeometry args={[top, bottom, h, 16]} />
      <meshStandardMaterial color={color} roughness={0.85} />
    </mesh>
  );
}
export function ExteriorPropShape({ kind }: { kind: string }) {
  switch (kind) {
    case "pot":
      return (
        <>
          <Cylinder p={[0, 0.22, 0]} top={0.29} bottom={0.19} h={0.44} color="#a65d3e" />
          <Cylinder p={[0, 0.43, 0]} top={0.3} bottom={0.3} h={0.08} color="#b76b48" />
          <Cylinder p={[0, 0.48, 0]} top={0.25} bottom={0.25} h={0.02} color="#48362b" />
          {[-0.15, 0, 0.15].map((x, i) => (
            <group key={x} position={[x, 0, (i % 2) * 0.09]}>
              <Cylinder p={[0, 0.65, 0]} top={0.014} bottom={0.018} h={0.34} color="#427347" />
              <mesh position={[0, 0.84, 0]}>
                <sphereGeometry args={[0.105, 10, 8]} />
                <meshStandardMaterial color={["#f0bd46", "#b94b7c", "#f1e0cb"][i]} />
              </mesh>
            </group>
          ))}
        </>
      );
    case "feeder":
      return (
        <>
          <Cylinder p={[0, 0.09, 0]} top={0.23} bottom={0.28} h={0.18} color="#66645d" />
          <Cylinder p={[0, 0.77, 0]} top={0.045} bottom={0.055} h={1.5} color="#694b35" />
          <Box p={[0, 1.45, 0]} s={[0.58, 0.07, 0.46]} color="#a47b4b" />
          <Box p={[0, 1.62, 0]} s={[0.32, 0.32, 0.28]} color="#bd9a65" />
          <mesh position={[0, 1.88, 0]} rotation={[0, Math.PI / 4, 0]}>
            <coneGeometry args={[0.43, 0.29, 4]} />
            <meshStandardMaterial color="#654032" />
          </mesh>
        </>
      );
    case "bin":
      return (
        <>
          <Cylinder p={[0, 0.37, 0]} top={0.28} bottom={0.23} h={0.74} color="#47534e" />
          <Cylinder p={[0, 0.76, 0]} top={0.31} bottom={0.31} h={0.08} color="#343e3a" />
          <Box p={[0, 0.83, 0]} s={[0.18, 0.06, 0.07]} color="#262c29" />
        </>
      );
    case "crate":
      return (
        <>
          <Box p={[0, 0.3, 0]} s={[0.64, 0.6, 0.57]} color="#987047" />
          {[-0.22, 0, 0.22].map((y) => (
            <Box key={y} p={[0, 0.3 + y, 0.291]} s={[0.64, 0.035, 0.025]} color="#65472e" />
          ))}
          {[-0.26, 0.26].map((x) => (
            <Box key={x} p={[x, 0.3, 0.315]} s={[0.075, 0.6, 0.05]} color="#b18b5c" />
          ))}
        </>
      );
    case "barrel":
      return (
        <>
          <Cylinder p={[0, 0.39, 0]} top={0.29} bottom={0.29} h={0.78} color="#80563b" />
          {[0.12, 0.64].map((y) => (
            <Cylinder key={y} p={[0, y, 0]} top={0.31} bottom={0.31} h={0.065} color="#454a49" />
          ))}
          <Cylinder p={[0, 0.79, 0]} top={0.27} bottom={0.27} h={0.035} color="#a47b53" />
        </>
      );
    case "utility":
      return (
        <>
          <Box p={[0, 0.07, 0]} s={[0.55, 0.14, 0.45]} color="#6e726c" />
          <Box p={[0, 0.48, 0]} s={[0.44, 0.8, 0.34]} color="#697b70" />
          <Box p={[0.12, 0.55, 0.18]} s={[0.055, 0.12, 0.035]} color="#303b36" />
        </>
      );
    case "bench":
      return (
        <>
          {[-0.29, 0.29].map((z) => (
            <Box key={z} p={[0, 0.22, z]} s={[0.32, 0.44, 0.07]} color="#454947" />
          ))}
          <Box p={[0, 0.45, 0]} s={[0.34, 0.09, 0.85]} color="#a27a50" />
          <Box p={[-0.17, 0.69, 0]} s={[0.075, 0.27, 0.85]} color="#a27a50" />
          {[-0.33, 0.33].map((z) => (
            <Box key={z} p={[-0.17, 0.55, z]} s={[0.055, 0.48, 0.055]} color="#454947" />
          ))}
        </>
      );
    case "newspaper":
      return (
        <>
          <Box p={[0, 0.4, 0]} s={[0.46, 0.8, 0.38]} color="#b18b38" />
          <Box p={[0, 0.54, 0.2]} s={[0.35, 0.25, 0.025]} color="#35434b" />
          <Box p={[0, 0.54, 0.22]} s={[0.23, 0.13, 0.01]} color="#d7d3c2" />
          <Box p={[0, 0.35, 0.21]} s={[0.15, 0.035, 0.025]} color="#333b3c" />
        </>
      );
    case "rocks":
      return (
        <>
          {[
            [-0.18, 0.13, 0],
            [0.12, 0.18, 0.07],
            [0.03, 0.1, -0.18],
          ].map((p, i) => (
            <mesh key={i} position={p as [number, number, number]} scale={[1, 0.75, 1]}>
              <dodecahedronGeometry args={[0.17 + i * 0.025, 0]} />
              <meshStandardMaterial color="#85817a" />
            </mesh>
          ))}
        </>
      );
    default:
      return <ExteriorModel kind={kind} />;
  }
}

export default function MainStreetProps() {
  const root = useRef<Group>(null);
  const { camera, scene } = useThree();
  const shaking = useRef(new Map<Group, number>());
  useEffect(() => {
    const ray = new Raycaster();
    const center = new Vector2(0, 0);
    const origin = new Vector3();
    const direction = new Vector3();
    const onImpact = (event: Event) => {
      const state = useGameStore.getState();
      if (state.mode !== "street" || !root.current) return;
      const detail = (event as CustomEvent<{ character: string; side: -1 | 1 }>).detail;
      if (!detail || detail.character !== state.testCharacter || (detail.side !== -1 && detail.side !== 1)) return;
      camera.updateMatrixWorld();
      ray.setFromCamera(center, camera);
      ray.far = 2.8;
      const hits = ray.intersectObjects(root.current.children, true);
      // A small aim allowance helps with low objects, especially on touch screens.
      let target: Group | undefined;
      if (hits.length) {
        let node = hits[0].object;
        while (node.parent && node.parent !== root.current) node = node.parent;
        if (node instanceof Group && node.parent === root.current) target = node;
      }
      if (!target) {
        camera.getWorldPosition(origin);
        camera.getWorldDirection(direction);
        let best = 0.94;
        for (const child of root.current.children) {
          if (!(child instanceof Group)) continue;
          const offset = child.position
            .clone()
            .add(new Vector3(0, 0.5, 0))
            .sub(origin);
          const distance = offset.length();
          if (distance > 2.5 || distance < 0.01) continue;
          const score = offset.normalize().dot(direction);
          if (score > best) {
            best = score;
            target = child;
          }
        }
      }
      if (!target) return;
      const prop = PROPS.find((p) => p.id === target?.name);
      if (!prop) return;

      // Check line of sight against the actual town, not the separate HUD scene.
      camera.getWorldPosition(origin);
      const aim = hits.length ? hits[0].point.clone() : target.position.clone().add(new Vector3(0, 0.5, 0));
      direction.copy(aim).sub(origin);
      const distance = direction.length();
      if (distance > 2.8 || distance < 0.01) return;
      ray.set(origin, direction.normalize());
      ray.far = Math.max(0, distance - 0.025);
      const obstruction = ray.intersectObjects(scene.children, true).some((hit) => {
        let node: typeof hit.object | null = hit.object;
        while (node) {
          if (node === target || !node.visible) return false;
          node = node.parent;
        }
        return true;
      });
      if (!obstruction) {
        shaking.current.set(target, performance.now());
        state.requestCollection(exteriorSource(prop.id), {character:detail.character,side:detail.side});
      }
    };
    window.addEventListener("loogans-tool-impact", onImpact);
    return () => window.removeEventListener("loogans-tool-impact", onImpact);
  }, [camera, scene]);
  useFrame(() => {
    const now=performance.now();
    for (const [group, started] of shaking.current) {
      const elapsed=now-started;
      group.children[0]?.position.set(...collectibleShakeOffset(elapsed));
      if (elapsed>=COLLECTIBLE_SHAKE_MS) shaking.current.delete(group);
    }
  });
  return (
    <group ref={root} name="town-exterior-search">
      {PROPS.map((prop) => (
        <group key={prop.id} name={prop.id} position={[prop.x, prop.y, prop.z]}>
          <group rotation={[0, prop.yaw, 0]}>
            <ExteriorPropShape kind={prop.kind} />
          </group>
        </group>
      ))}
    </group>
  );
}
