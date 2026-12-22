"use client";
import { useEffect, useMemo } from "react";
import { CanvasTexture, SRGBColorSpace, RepeatWrapping } from "three";
import type { Vec3 } from "@/data/town";
import { businesses } from "../shopLayouts";
import { MotelPrint } from "./MotelNotice";
import ClinicMemorial from "./ClinicMemorial";
import MainStreetProp from "../MainStreetProp";

import { item } from "../mainStreetItems";
import { design } from "./catalogue";
const keyRack = item(
  "shop/roomKeys",
  "Room keys",
  "",
  "Q",
  [0, 1.2, -5.74],
  design("roomKeys").size,
  0,
  false,
);

// Wall, lower trim, floor, floor treatment
const palettes: Record<string, string[]> = {
  woodland: ["#ffebcd", "#7d452e", "#b78756", "wood"],
  care: ["#e6faf4", "#147875", "#c7e2e1", "tile"],
  civic: ["#c3cdd6", "#203653", "#8494a1", "tile"],
  rescue: ["#f4debf", "#a72b22", "#808994", "lane"],
  market: ["#faeace", "#247756", "#e4d1ac", "tile"],
  office: ["#ddd6cb", "#385570", "#65504a", "wood"],
  garage: ["#b3bdc0", "#234462", "#676e78", "lane"],
  farm: ["#e7c498", "#744327", "#aa7950", "wood"],
  food: ["#fff3da", "#a2322b", "#f4e5c2", "check"],
  bakery: ["#ffe6d5", "#a64861", "#c89478", "wood"],
  boutique: ["#efe6db", "#683951", "#b78965", "wood"],
  quiet: ["#edd8b8", "#563731", "#946340", "wood"],
  tech: ["#bfcede", "#223450", "#637a8a", "tile"],
  transit: ["#e6e1cf", "#226078", "#8a9fa5", "lane"],
  studio: ["#6b6580", "#2d233d", "#624467", "tile"],
  garden: ["#e3edce", "#266147", "#b3895b", "wood"],
  play: ["#555787", "#30234b", "#3a3057", "lane"],
  sea: ["#e9f9fb", "#135a74", "#b28557", "wood"],
};
function Panel({ p, s, c }: { p: Vec3; s: Vec3; c: string }) {
  return (
    <mesh position={p}>
      <boxGeometry args={s} />
      <meshStandardMaterial color={c} />
    </mesh>
  );
}
function Scope() {
  return (
    <group>
      <mesh position={[0, 0, 0]} rotation={[0, 0, Math.PI]}>
        <torusGeometry args={[0.17, 0.022, 8, 24, Math.PI]} />
        <meshStandardMaterial color="#3a4653" />
      </mesh>
      {[-1, 1].map((s) => (
        <group key={s}>
          <Panel p={[s * 0.17, 0.12, 0]} s={[0.035, 0.25, 0.038]} c="#698698" />
          <Panel p={[s * 0.14, 0.24, 0]} s={[0.099, 0.056, 0.05]} c="#263751" />
        </group>
      ))}
      <Panel p={[0, -0.33, 0]} s={[0.04, 0.34, 0.04]} c="#086769" />
      <mesh position={[0.145, -0.49, 0]} rotation={[0, 0, Math.PI]}>
        <torusGeometry args={[0.145, 0.021, 7, 18, Math.PI]} />
        <meshStandardMaterial color="#086769" />
      </mesh>
      <mesh position={[0.29, -0.463, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.081, 0.081, 0.048, 18]} />
        <meshStandardMaterial color="#475568" />
      </mesh>
    </group>
  );
}
export default function Finish({ id, name }: { id: string; name: string }) {
  const { left, right, decor, index, theme } = businesses.get(id)!;
  const clinic = id === "LB-MEDICAL-001";
  const [wall, trim, floor, style] = palettes[theme];
  const [floorMap, ...signs] = useMemo(() => {
    const surface = document.createElement("canvas");
    surface.width = surface.height = 256;
    const ctx = surface.getContext("2d")!;
    ctx.fillStyle = floor;
    ctx.fillRect(0, 0, 256, 256);
    if (style === "check") {
      ctx.fillStyle = trim;
      ctx.fillRect(0, 0, 128, 128);
      ctx.fillRect(128, 128, 128, 128);
    }
    if (style === "wood") {
      for (let i = 0; i < 5; i++) {
        ctx.fillStyle = i % 2 ? "#ffffff11" : "#0000000f";
        ctx.fillRect(0, i * 51, 256, 51);
        ctx.fillStyle = "#20160e55";
        ctx.fillRect(0, i * 51, 256, 2);
        ctx.fillRect(i % 2 ? 135 : 13, i * 51, 2, 51);
      }
    } else {
      ctx.strokeStyle = "#16253548";
      ctx.lineWidth = 4;
      ctx.strokeRect(0, 0, 256, 256);
    }
    const ground = new CanvasTexture(surface);
    ground.wrapS = ground.wrapT = RepeatWrapping;
    ground.repeat.set(style === "wood" ? 3 : 8, style === "wood" ? 6 : 10);
    ground.colorSpace = SRGBColorSpace;
    const accents = ["#ffca68", "#ffc59e", "#f7eabe", "#a5eee1"];
    return [
      ground,
      ...[left, right, ...(clinic ? [name] : [])].map((label, i) => {
        const n = i !== 2;
        const canvas = document.createElement("canvas");
        canvas.width = 1024;
        canvas.height = n ? 180 : 300;
        const c = canvas.getContext("2d")!;
        c.fillStyle = trim;
        c.fillRect(0, 0, 1024, canvas.height);
        c.strokeStyle = accents[index % 4];
        c.lineWidth = 7;
        c.strokeRect(14, 14, 996, canvas.height - 28);
        c.fillStyle = "#fff7df";
        c.textAlign = "center";
        c.textBaseline = "middle";
        c.font = "900 84px sans-serif";
        c.fillText(label.toUpperCase(), 512, n ? 94 : 103, 923);
        if (!n) {
          c.fillStyle = accents[index % 4];
          c.font = "bold 51px sans-serif";
          c.fillText("WALK-IN CLINIC", 512, 212, 932);
        }
        const map = new CanvasTexture(canvas);
        map.colorSpace = SRGBColorSpace;
        return map;
      }),
    ];
  }, [clinic, floor, index, left, name, right, style, trim]);
  useEffect(
    () => () => {
      floorMap.dispose();
      signs.forEach((s) => s.dispose());
    },
    [floorMap],
  );
  return (
    <>
      <mesh position={[0, 0.009, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[9.8, 11.8]} />
        <meshStandardMaterial map={floorMap} />
      </mesh>
      <Panel p={[0, 2, -5.885]} s={[9.78, 4, 0.02]} c={wall} />
      <Panel p={[0, 0.57, -5.86]} s={[9.78, 1.14, 0.025]} c={trim} />
      {clinic && (
        <mesh position={[0, 2.96, -5.83]}>
          <planeGeometry args={[5.76, 1.69]} />
          <meshBasicMaterial map={signs[2]} toneMapped={false} />
        </mesh>
      )}
      {clinic && <ClinicMemorial />}
      {[-1, 1].map((s, i) => (
        <group key={s}>
          <Panel p={[s * 4.885, 2, 0]} s={[0.02, 4, 11.79]} c={wall} />
          <Panel p={[s * 4.861, 0.57, 0]} s={[0.024, 1.14, 11.79]} c={trim} />
          <Panel p={[s * 4.861, 2.86, 0]} s={[0.025, 0.14, 11.79]} c={trim} />
          <Panel p={[s * 3.05, 2, 5.88]} s={[3.69, 4, 0.02]} c={wall} />
          <Panel p={[s * 3.05, 0.57, 5.86]} s={[3.69, 1.14, 0.02]} c={trim} />
          <group
            position={
              clinic && i === 0 ? [-3.05, 2.86, 5.82] : [s * 4.818, 2.86, 0]
            }
            rotation={[0, clinic && i === 0 ? Math.PI : (-s * Math.PI) / 2, 0]}
          >
            <mesh>
              <planeGeometry
                args={clinic && i === 0 ? [3.25, 0.57] : [4, 0.703]}
              />
              <meshBasicMaterial map={signs[i]} toneMapped={false} />
            </mesh>
          </group>
          {theme === "care" && (
            <group position={[s * 3.73, 3.04, -5.78]}>
              <Scope />
            </group>
          )}
          {style === "lane" && (
            <Panel
              p={[s * 0.88, 0.012, 0]}
              s={[0.056, 0.004, 11.77]}
              c={theme === "play" ? "#fa7bc2" : "#ffca45"}
            />
          )}
        </group>
      ))}
      {id.startsWith("LB-HOME-004/") && id !== "LB-HOME-004/6" && (
        <MotelPrint unit={Number(id.slice(-1))} />
      )}
      {id === "LB-HOME-004/6" && (
        <MainStreetProp item={keyRack} active={false} searched={false} />
      )}
      {decor.map((item, i) => (
        <MainStreetProp key={i} item={item} active={false} searched={false} />
      ))}
    </>
  );
}
