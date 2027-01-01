"use client";

import { useMemo, useEffect } from "react";
import { CanvasTexture, SRGBColorSpace } from "three";

import { doorwayJokes } from "@/data/doorwayJokes";

const MESSAGES = {
  entrance: ["COME IN", "IF YOU", "DARE!"],
  exit: ["GET OUT", "OF MY", "SHOP!"],
  barEntrance: ["WELCOME!", "Don't hit on", "the waitress.", "Her husband is", "the bouncer."],
  barExit: ["THANKS FOR", "VISITING", "Come back when", "you're sober.", "We'll fix that again!"],
} as const;

// Visual-only, reusable doorway text. No input or collision handlers.
export default function DoorwayMessage({ kind, buildingId, position, rotation, width, customLines }: {
  buildingId?: string | null;
  kind: keyof typeof MESSAGES;
  position: [number, number, number];
  rotation: [number, number, number];
  width: number;
  customLines?: readonly string[];
}) {
  const texture = useMemo(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 512;
    canvas.height = 512;
    const ctx = canvas.getContext("2d");
    const lines = customLines ?? (buildingId && (kind === "entrance" || kind === "exit")
      ? doorwayJokes[buildingId]?.[kind] : undefined);
    if (ctx && (lines || kind === "barEntrance" || kind === "barExit")) {
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.shadowColor = "#ff9500";
      const entrance = kind === "barEntrance";
      const rows = entrance ? [69, 174, 234, 346, 407] : [54, 121, 222, 281, 399];
      const message = lines ?? MESSAGES[kind];
      ctx.font = "bold 72px Arial, sans-serif";
      const longest = Math.max(...message.map(line => ctx.measureText(line).width));
      const size = Math.max(49, Math.floor(72 * Math.min(1, 464 / longest)));
      message.forEach((line, i) => {
        const y = lines ? 256 + (i - (lines.length - 1) / 2) * 92 : rows[i];
        const heading = i < (entrance ? 1 : 2);
        ctx.font = lines ? `bold ${size}px Arial, sans-serif` : heading ? "900 74px Arial, sans-serif" : "bold 54px Arial, sans-serif";
        ctx.fillStyle = "#ffb300";
        ctx.shadowBlur = 16;
        ctx.fillText(line, 256, y, 464);
        ctx.fillStyle = "#fff1a3";
        ctx.shadowBlur = 5;
        ctx.fillText(line, 256, y, 464);
      });
    } else if (ctx) {
      ctx.fillStyle = "#ffffff";
      ctx.font = "bold 88px Arial, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      MESSAGES[kind].forEach((line, i) => ctx.fillText(line, 256, 150 + i * 105, 480));
    }
    const result = new CanvasTexture(canvas);
    result.colorSpace = SRGBColorSpace;
    return result;
  }, [kind, buildingId, customLines]);
  useEffect(() => () => texture.dispose(), [texture]);
  return (
    <mesh position={position} rotation={rotation} raycast={() => null}>
      <planeGeometry args={[width, width]} />
      <meshBasicMaterial map={texture} transparent alphaTest={0.1} toneMapped={false} />
    </mesh>
  );
}
