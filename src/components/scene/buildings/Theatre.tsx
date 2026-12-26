"use client";

import DoorwayMessage from "@/components/scene/DoorwayMessage";

import { useEffect, useMemo, useRef } from "react";
import { useWorldFrame } from "@/lib/useWorldFrame";
import { CanvasTexture, MathUtils, SRGBColorSpace, type Group } from "three";
import type { BuildingData, Vec3 } from "@/data/town";
import type { AutomaticDoorSpec } from "@/lib/automaticDoors";
import { useGameStore } from "@/state/gameStore";

const brass = "#f3b94e";
const wine = "#911331";
const ink = "#191724";

function Block({ at, size, color, lit = false }: { at: Vec3; size: Vec3; color: string; lit?: boolean }) {
  return <mesh position={at}>
    <boxGeometry args={size} />
    {lit ? <meshBasicMaterial color={color} toneMapped={false} /> : <meshStandardMaterial color={color} />}
  </mesh>;
}

// Paint the bulbs and lettering together so the marquee needs only one draw call.
function Marquee({ title, width }: { title: string; width: number }) {
  const texture = useMemo(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 1920;
    canvas.height = 480;
    const ctx = canvas.getContext("2d")!;
    ctx.fillStyle = "#540e20";
    ctx.fillRect(0, 0, 1920, 480);
    ctx.fillStyle = "#ffedb7";
    ctx.fillRect(58, 263, 1804, 159);
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.shadowColor = "#ff9328";
    ctx.shadowBlur = 22;
    ctx.font = "900 166px Arial, sans-serif";
    ctx.fillText(title, 960, 171, 1740);
    for (let y = 30; y <= 450; y += 60) {
      for (let x = 30; x <= 1890; x += 60) {
        if (x !== 30 && x !== 1890 && y !== 30 && y !== 450) continue;
        ctx.beginPath();
        ctx.arc(x, y, 14, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.shadowBlur = 0;
    ctx.fillStyle = "#451428";
    ctx.font = "bold 115px Arial, sans-serif";
    ctx.fillText("★   FREE ADMISSION   ★", 960, 351, 1680);
    const map = new CanvasTexture(canvas);
    map.colorSpace = SRGBColorSpace;
    return map;
  }, [title]);
  useEffect(() => () => texture.dispose(), [texture]);
  return <mesh position={[0, 3.27, 0.91]}>
    <planeGeometry args={[width, 1.42]} />
    <meshBasicMaterial map={texture} toneMapped={false} />
  </mesh>;
}

function GlassDoor({ door, side }: { door: AutomaticDoorSpec; side: number }) {
  const panel = useRef<Group>(null);
  const w = door.width / 2;
  const h = door.height;
  useWorldFrame((_, dt) => {
    if (!panel.current) return;
    const { mode, playerPosition: [x, , z] } = useGameStore.getState();
    const distance = (z - door.z) * door.direction;
    const open = mode === "street" && Math.abs(x - door.x) < w + 0.7 && distance >= 0 && distance < 2.8;
    const pos = panel.current.position;
    pos.x = MathUtils.damp(pos.x, side * (w / 2 + (open ? w + 0.05 : 0)), 12, dt);
  });
  return <group ref={panel} name={side < 0 ? "glass-left" : "glass-right"} position={[side * w / 2, h / 2 + 0.15, 0.16]}>
    <mesh>
      <planeGeometry args={[w, h]} />
      <meshBasicMaterial color="#80d4ec" transparent opacity={0.43} depthWrite={false} />
    </mesh>
    {[-1, 1].map(s => <group key={s}>
      <Block at={[s * (w / 2 - 0.023), 0, 0]} size={[0.046, h, 0.065]} color={brass} />
      <Block at={[0, s * (h / 2 - 0.05), 0]} size={[w, 0.1, 0.065]} color={brass} />
    </group>)}
    <Block at={[0, -0.22, 0.04]} size={[w, 0.065, 0.05]} color={brass} />
    <Block at={[-side * 0.32, -0.12, 0.08]} size={[0.04, 0.45, 0.06]} color={brass} />
  </group>;
}

export default function Theatre({ building, door }: { building: BuildingData; door: AutomaticDoorSpec }) {
  const [width, height, depth] = building.size;
  return <group position={building.position} rotation={[0, door.direction === 1 ? 0 : Math.PI, 0]}>
    <Block at={[0, height / 2, 0]} size={[width, height, depth]} color={wine} />
    <Block at={[0, height, 0]} size={[width + 0.12, 0.14, depth + 0.12]} color={ink} />
    <group position={[0, 0, depth / 2]}>
      <Block at={[0, 1.3, 0.025]} size={[door.width, door.height, 0.05]} color={ink} />
      <DoorwayMessage buildingId="LB-THEATER-001" kind="entrance" position={[0,1.48,0.065]} rotation={[0,0,0]} width={1.69} />
      <Block at={[0, 3.27, 0.45]} size={[width + 0.06, 1.52, 0.9]} color={brass} />
      <Marquee title={building.name} width={width} />
      {[-1, 1].map(side => <group key={side}>
        <GlassDoor door={door} side={side} />
        <Block at={[side * 1.47, 1.3, 0.045]} size={[1, 2.3, 0.09]} color="#490f23" />
        <Block at={[side * 2.38, 2.35, 0.1]} size={[0.66, 4.7, 0.2]} color={ink} />
        {[-1, 0, 1].map(i => <Block key={i} at={[side * 2.38 + i * 0.16, 2.38, 0.215]}
          size={[0.055, i === 0 ? 4.5 : 4.15, 0.025]} color="#ffcd68" lit />)}
      </group>)}
    </group>
  </group>;
}
