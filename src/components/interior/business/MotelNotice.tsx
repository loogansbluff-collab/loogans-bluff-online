"use client";
import { useMemo, useEffect } from "react";
import { CanvasTexture, SRGBColorSpace } from "three";
import { useGameStore } from "@/state/gameStore";

const notices = [
  [
    "#872c44",
    "HOUSEKEEPING NOTICE",
    "We change the sheets",
    "after every guest.",
    "Sometimes we even wash them.",
  ],
  [
    "#205579",
    "PRIVACY POLICY",
    "Our security cameras are",
    "strictly for your protection.",
    "The live stream is for",
    "our entertainment.",
  ],
  [
    "#19544b",
    "BED MAINTENANCE",
    "Please report any",
    "excessive squeaking.",
    "We'll turn up the television.",
  ],
  [
    "#533462",
    "COMPLIMENTARY BREAKFAST",
    "Check under the mattress.",
    "The last guest left",
    "half a sandwich.",
  ],
  [
    "#923c1f",
    "NO SMOKING",
    "If we find cigarette burns on the",
    "furniture, you're paying for them.",
    "If you burn the whole place down,",
    "thank you very much for",
    "the insurance money.",
  ],
  [
    "#233b54",
    "CUSTOMER SATISFACTION",
    "We've had thousands of",
    "satisfied customers.",
    "At least that's what our paid",
    "reviews say on Google.",
  ],
];
export default function MotelNotice() {
  const unit = useGameStore((s) => s.interiorUnit ?? 6);
  const texture = useMemo(() => {
    const [colour, title, ...lines] = notices[unit - 1] ?? notices[5];
    const canvas = document.createElement("canvas");
    canvas.width = 1200;
    canvas.height = 770;
    const c = canvas.getContext("2d")!;
    c.fillStyle = "#fff5db";
    c.fillRect(0, 0, 1200, 770);
    c.fillStyle = colour;
    c.fillRect(0, 0, 1200, 198);
    c.strokeStyle = "#d3a351";
    c.lineWidth = 9;
    c.strokeRect(18, 18, 1164, 734);
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.fillStyle = "#ffdf94";
    c.font = "bold 42px Georgia, serif";
    c.fillText("◆   LOOGANS MOTEL   ◆", 600, 64);
    c.fillStyle = "#ffffff";
    c.font = "bold 76px sans-serif";
    c.fillText(title, 600, 140, 1090);
    lines.forEach((line, i) => {
      c.fillStyle = i === lines.length - 1 ? colour : "#252833";
      c.font = "bold 65px sans-serif";
      c.fillText(line, 600, 471 + (i - (lines.length - 1) / 2) * 102, 1090);
    });
    const map = new CanvasTexture(canvas);
    map.colorSpace = SRGBColorSpace;
    map.anisotropy = 4;
    return map;
  }, [unit]);
  useEffect(() => () => texture.dispose(), [texture]);
  return (
    <group position={[3.05, 2.46, 5.79]} rotation={[0, Math.PI, 0]}>
      <mesh position={[0, 0, -0.04]}>
        <boxGeometry args={[3.35, 2.18, 0.075]} />
        <meshStandardMaterial color="#533524" />
      </mesh>
      <mesh>
        <planeGeometry args={[3.28, 2.105]} />
        <meshBasicMaterial map={texture} toneMapped={false} />
      </mesh>
    </group>
  );
}

// A framed landscape above the furniture, with a matching bedside runner.
export function MotelPrint({ unit }: { unit: number }) {
  const map = useMemo(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 960;
    canvas.height = 320;
    const c = canvas.getContext("2d")!;
    const sky = c.createLinearGradient(0, 0, 0, 230);
    sky.addColorStop(
      0,
      ["#793754", "#154569", "#24565f", "#22173d", "#952b27"][unit - 1],
    );
    sky.addColorStop(
      1,
      ["#ffc4b1", "#a2e3f5", "#fee593", "#efa5d2", "#ffb638"][unit - 1],
    );
    c.fillStyle = sky;
    c.fillRect(0, 0, 960, 320);
    const sun = 120 + unit * 123;
    c.fillStyle = "#fff1cc";
    c.beginPath();
    c.arc(sun, 111, 46, 0, Math.PI * 2);
    c.fill();
    for (let layer = 0; layer < 3; layer++) {
      c.fillStyle = ["#59436c80", "#27374ac0", "#142733"][layer];
      c.beginPath();
      c.moveTo(0, 220);
      for (let i = 0; i < 17; i++)
        c.lineTo(
          i * 60,
          125 +
            layer * 28 +
            39 * Math.sin(i * unit + layer) +
            17 * Math.cos(i * 2.2),
        );
      c.lineTo(960, 223);
      c.lineTo(0, 223);
      c.fill();
    }
    const water = c.createLinearGradient(0, 222, 0, 320);
    water.addColorStop(0, "#6594a5");
    water.addColorStop(1, "#172e45");
    c.fillStyle = water;
    c.fillRect(0, 222, 960, 98);
    c.fillStyle = "#fff6c5";
    for (let i = 0; i < 14; i++)
      c.fillRect(
        sun - 24 + Math.sin(i * 5) * 20,
        226 + 6 * i,
        44 + 12 * Math.cos(i),
        3,
      );
    c.fillStyle = "#0f2733";
    for (let i = 0; i < 18; i++) {
      const x = i < 9 ? i * 25 : 960 - (i - 9) * 25,
        y = 310 - (i % 9) * 7,
        h = 120 + Math.cos(i * unit) * 63;
      c.fillRect(x - 4, y - h, 8, h + 80);
      for (let j = 0; j < 3; j++) {
        c.beginPath();
        c.moveTo(x, y - h + j * 26);
        c.lineTo(x - 23 - j * 8, y - h + 78 + j * 34);
        c.lineTo(x + 23 + j * 8, y - h + 78 + j * 34);
        c.fill();
      }
    }
    const tex = new CanvasTexture(canvas);
    tex.colorSpace = SRGBColorSpace;
    return tex;
  }, [unit]);
  useEffect(() => () => map.dispose(), [map]);
  return (
    <>
      <mesh position={[0, 2.86, -5.815]}>
        <boxGeometry args={[4.08, 1.47, 0.075]} />
        <meshStandardMaterial color="#714328" />
      </mesh>
      <mesh position={[0, 2.86, -5.77]}>
        <planeGeometry args={[3.9, 1.3]} />
        <meshBasicMaterial map={map} toneMapped={false} />
      </mesh>
      <mesh position={[0, 0.02, 0]}>
        <boxGeometry args={[1.66, 0.016, 5]} />
        <meshStandardMaterial color={notices[unit - 1][0]} />
      </mesh>
      {[-1, 1].map((s) => (
        <mesh key={s} position={[s * 0.74, 0.031, 0]}>
          <boxGeometry args={[0.038, 0.004, 4.87]} />
          <meshStandardMaterial color="#f1c574" />
        </mesh>
      ))}
    </>
  );
}
