"use client";
import { useEffect, useMemo, useRef } from "react";
import {forecourtWidth} from "@/lib/resortPaths";
import { useWorldFrame } from "@/lib/useWorldFrame";
import { CanvasTexture, SRGBColorSpace, Group } from "three";
import { casinoX, front } from "@/lib/casino";
import { useGameStore } from "@/state/gameStore";
import { captureEntryMouse } from "@/lib/gameMouseLock";
import { townData } from "@/data/town";
import { CasinoVisitors } from "./ResortPeople";

const gold = "#ffc360",
  brass = "#ac6433",
  wine = "#871631",
  ink = "#1e1831";
function block(
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
  color: string,
  glow = false,
) {
  return (
    <mesh position={[x, y, z]}>
      <boxGeometry args={[w, h, d]} />
      {glow ? (
        <meshBasicMaterial color={color} />
      ) : (
        <meshStandardMaterial color={color} />
      )}
    </mesh>
  );
}
function Marquee({ small = false }) {
  const map = useMemo(() => {
    const a = document.createElement("canvas");
    a.width = 1536;
    a.height = 288;
    const c = a.getContext("2d")!;
    const g = c.createLinearGradient(0, 0, 0, 288);
    g.addColorStop(0, "#a91639");
    g.addColorStop(0.55, "#5d0926");
    g.addColorStop(1, "#310820");
    c.fillStyle = g;
    c.fillRect(0, 0, 1536, 288);
    c.strokeStyle = "#ffc061";
    c.lineWidth = 6;
    c.strokeRect(10, 10, 1516, 268);
    c.fillStyle = "#fff4bc";
    c.textAlign = "center";
    c.shadowColor = "#ff9421";
    c.shadowBlur = 13;
    for (let x = 40; x < 1520; x += 40)
      for (const y of [33, 255]) {
        c.beginPath();
        c.arc(x, y, 7, 0, 7);
        c.fill();
      }
    c.font = small ? "bold 83px Georgia" : "bold 155px Georgia";
    c.fillText(
      small ? "Leave your luck at the door." : "♦ BLUFF CASINO ♦",
      768,
      small ? 171 : 197,
      1440,
    );
    const t = new CanvasTexture(a);
    t.colorSpace = SRGBColorSpace;
    return t;
  }, [small]);
  useEffect(() => () => map.dispose(), [map]);
  return (
    <mesh position={small ? [0, 3.57, 0.52] : [0, 6.12, 4.55]}>
      <planeGeometry args={small ? [5, 0.94] : [15, 2.81]} />
      <meshBasicMaterial map={map} />
    </mesh>
  );
}
export default function Casino() {
  const doors = useRef<Group>(null);
  useWorldFrame(({ camera }, dt) => {
    if (!doors.current) return;
    const open =
      useGameStore.getState().mode !== "aerial" &&
      Math.abs(camera.position.x - casinoX) < 2.4 &&
      Math.abs(camera.position.z - front) < 4.6;
    doors.current.children.forEach((door, i) => {
      door.position.x +=
        ((i ? 1 : -1) * (open ? 3.02 : 1) - door.position.x) *
        Math.min(1, dt * 10);
    });
  });
  return (
    <>
      <CasinoVisitors />
      {block(190, 0.035, -33.5, forecourtWidth, 0.04, 7, "#5a4030")}
      <group
        position={[casinoX, 0, front]}
        rotation={[0, Math.PI, 0]}
        onClick={(e) => {
          if (useGameStore.getState().mode !== "aerial" || e.delta > 5 || e.button !== 0) return;
          e.stopPropagation();
          captureEntryMouse(e.nativeEvent);
          useGameStore.setState({
            // Spawn on the paved forecourt, not the former road now closed to pedestrians.
            streetEntry: [casinoX, townData.streetSpawn[1], front - 5],
            streetEntryYaw: Math.PI,
            selectedId: null,
            mode: "street",
          });
        }}
      >
        {block(0, 3.5, -9, 28, 7, 18, ink)}
        {block(0, 7, -9, 28.2, 0.22, 18.2, gold, true)}
        {block(0, 7.35, -9, 27.6, 0.55, 17.6, wine)}
        {block(0, 4, -5, 15.5, 8, 11, wine)}
        {block(0, 6.1, 2.5, 15.25, 3.18, 4, wine)}
        <Marquee />
        <Marquee small />
        {block(0, 4.25, 2, 10.5, 0.4, 4.9, wine)}
        {block(0, 4.47, 2, 10.6, 0.09, 5, gold, true)}
        {block(0, 1.55, 0.53, 4.2, 3.1, 0.04, "#100b1e")}
        <group ref={doors}>
          {[-1, 1].map((s) => (
            <group key={s} position={[s, 0, 0]}>
              {block(0, 1.54, 0.6, 2, 3.08, 0.1, "#284059")}
              {block(-s * 0.96, 1.54, 0.68, 0.08, 3.08, 0.08, gold)}
              {block(-s * 0.72, 1.35, 0.75, 0.07, 0.86, 0.12, gold)}
            </group>
          ))}
        </group>
        {[-1, 1].map((s) => (
          <group key={s}>
            {block(s * 4.6, 2, 3.5, 0.54, 4, 0.54, brass)}
            {block(s * 4.6, 2, 3.8, 0.12, 4, 0.06, gold, true)}
            {block(s * 6.6, 2.3, 0.56, 1, 4.6, 0.1, ink)}
            {block(s * 6.6, 2.3, 0.65, 0.15, 4.6, 0.1, gold, true)}
            {[8.5, 10.65, 12.8].map((x, i) => (
              <group key={x} position={[s * x, 0, 0]}>
                {block(0, 3.5, 0.12, 1.8, 6.55, 0.22, wine)}
                {block(0, 3.5, 0.26, 1.51, 6.24, 0.11, ink)}
                {block(0, 3.5, 0.34, 0.07, 5.86, 0.04, gold, true)}
                <mesh position={[0, 3.5, 0.42]} rotation={[0, 0, Math.PI / 4]}>
                  <boxGeometry args={[1, 1, 0.14]} />
                  <meshBasicMaterial color={i === 1 ? gold : "#ff3656"} />
                </mesh>
              </group>
            ))}
            {[0, 1, 2].map((i) => (
              <group key={i}>
                {block(
                  s * (3.1 - i * 0.54),
                  8.3 + i * 0.32,
                  -2,
                  1.1,
                  1 + i * 0.64,
                  4,
                  brass,
                )}
                {block(
                  s * (3.1 - i * 0.54),
                  8.3 + i * 0.32,
                  0.05,
                  0.13,
                  1 + i * 0.64,
                  0.1,
                  gold,
                  true,
                )}
              </group>
            ))}
          </group>
        ))}
        <mesh position={[0, 9, -1]} rotation={[0, 0, Math.PI / 4]}>
          <boxGeometry args={[2.45, 2.45, 2.4]} />
          <meshBasicMaterial color={gold} />
        </mesh>
        <mesh position={[0, 9, 0.25]} rotation={[0, 0, Math.PI / 4]}>
          <boxGeometry args={[2, 2, 0.12]} />
          <meshBasicMaterial color="#d61640" />
        </mesh>
      </group>
    </>
  );
}
