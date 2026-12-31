"use client";
import { useEffect, useMemo } from "react";
import { CanvasTexture, SRGBColorSpace } from "three";
import type { Platform } from "@/lib/streetJump";

const ink = "#192231",
  silver = "#b4c6cd",
  paper = "#fff1c9",
  gold = "#ffb51f";
function Stamp({ text, y, width }: { text: string; y: number; width: number }) {
  const map = useMemo(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 512;
    canvas.height = 152;
    const c = canvas.getContext("2d")!;
    c.fillStyle = paper;
    c.fillRect(0, 0, 512, 152);
    c.strokeStyle = ink;
    c.lineWidth = 6;
    c.strokeRect(8, 8, 496, 136);
    c.font = "900 69px sans-serif";
    c.textAlign = "center";
    c.fillStyle = ink;
    c.fillText(text.toUpperCase(), 256, 100, 470);
    const texture = new CanvasTexture(canvas);
    texture.colorSpace = SRGBColorSpace;
    return texture;
  }, [text]);
  useEffect(() => () => map.dispose(), [map]);
  return (
    <mesh position={[0, y + 0.002, 0]} rotation={[-Math.PI / 2, 0, 0]}>
      <planeGeometry args={[width, width * 0.3]} />
      <meshBasicMaterial map={map} toneMapped={false} />
    </mesh>
  );
}

// Only the current bin mounts its prop. Measurements start at the steel floor.
export function Salvage({ item }: { item: Pick<Platform,"id"|"model"|"label"|"index"> }) {
  const k = item.model;
  const paint = [
    "#bc3933",
    "#217f79",
    "#dc8e24",
    "#673c83",
    "#285ca1",
    "#95603b",
    "#399541",
    "#ba4165",
  ][item.index % 8];
  const box = (
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    color = paint,
  ) => (
    <mesh position={[x, y, z]}>
      <boxGeometry args={[w, h, d]} />
      <meshStandardMaterial color={color} />
    </mesh>
  );
  const tube = (
    x: number,
    y: number,
    z: number,
    r: number,
    h: number,
    color = paint,
    base = r,
  ) => (
    <mesh position={[x, y, z]}>
      <cylinderGeometry args={[r, base, h, 32]} />
      <meshStandardMaterial color={color} />
    </mesh>
  );
  const ring = (x: number, y: number, r: number, t: number, color = paint) => (
    <mesh position={[x, y, 0]} rotation={[-Math.PI / 2, 0, 0]}>
      <torusGeometry args={[r, t, 10, 36]} />
      <meshStandardMaterial color={color} />
    </mesh>
  );
  const ball = (x: number, y: number, z: number, r: number, color = paint) => (
    <mesh position={[x, y, z]}>
      <sphereGeometry args={[r, 24, 16]} />
      <meshStandardMaterial color={color} />
    </mesh>
  );
  const stamp = (y: number, width = 0.32) => (
    <Stamp text={item.label} y={y} width={width} />
  );
  const frontLabel = (z: number, y: number, w: number) => (
    <group position={[0, y, z]} rotation={[Math.PI / 2, 0, 0]}>
      {stamp(0, w)}
    </group>
  );
  const sides = [-1, 1];
  function model() {
    switch (k) {
      case "bottle":
      case "jug":
        return (
          <>
            {tube(0, 0.14, 0, 0.11, 0.28)}
            {tube(0, 0.32, 0, 0.05, 0.08, paint, 0.11)}
            {tube(0, 0.4, 0, 0.045, 0.08)}
            {tube(0, 0.46, 0, 0.052, 0.04, gold)}
            {tube(0, 0.15, 0, 0.112, 0.115, paper)}
            {tube(0, 0.15, 0, 0.114, 0.06, paint)}
            {frontLabel(0.115, 0.15, 0.19)}
            {k === "jug" && (
              <>
                {box(0.16, 0.23, 0, 0.04, 0.2, 0.05)}
                {box(0.115, 0.31, 0, 0.11, 0.04, 0.05)}
                {box(0.13, 0.15, 0, 0.1, 0.04, 0.05)}
              </>
            )}
          </>
        );
      case "pot":
      case "jar":
      case "can": {
        const r = k === "can" ? 0.12 : 0.17;
        return (
          <>
            {tube(0, 0.14, 0, r, 0.28, paint, k === "pot" ? 0.115 : r)}
            {tube(0, 0.29, 0, r + 0.012, 0.04, k === "jar" ? gold : silver)}
            {tube(0, 0.15, 0, r + 0.003, 0.06, paper)}
            {frontLabel(r + 0.004, 0.15, r * 1.6)}
            {k === "pot"
              ? tube(0, 0.312, 0, r - 0.02, 0.006, ink)
              : stamp(0.31, r * 1.7)}
          </>
        );
      }
      case "book":
      case "flag":
      case "tag":
        return (
          <>
            {box(0, 0.04, 0, 0.46, 0.06, 0.32, paper)}
            {box(0, 0.008, 0, 0.48, 0.016, 0.34)}
            {box(0, 0.078, 0, 0.48, 0.016, 0.34)}
            {box(-0.225, 0.045, 0, 0.04, 0.09, 0.34)}
            {k === "tag" && ring(-0.24, 0.09, 0.045, 0.01, silver)}
            {k === "flag" && box(-0.25, 0.025, 0, 0.032, 0.04, 0.64, gold)}
            {stamp(0.086, 0.36)}
          </>
        );
      case "wheel":
      case "goggles":
        return k === "wheel" ? (
          <>
            {ring(0, 0.06, 0.18, 0.06, ink)}
            {ring(0, 0.064, 0.118, 0.015, silver)}
            {item.id === "LB-PET-001" &&
              box(0, 0.09, 0.18, 0.12, 0.07, 0.1, gold)}
          </>
        ) : (
          <>
            {sides.map((i) => (
              <group key={i}>
                {ring(i * 0.123, 0.04, 0.09, 0.033, ink)}
                {tube(i * 0.123, 0.043, 0, 0.084, 0.023, "#51b8cb")}
              </group>
            ))}
            {box(0, 0.05, 0, 0.085, 0.035, 0.045, gold)}
          </>
        );
      case "reel":
        return (
          <>
            {tube(0, 0.02, 0, 0.22, 0.04, silver)}
            {tube(0, 0.165, 0, 0.22, 0.03, silver)}
            {[0, 1, 2].map((i) => (
              <group key={i}>{ring(0, 0.057 + 0.034 * i, 0.164, 0.021)}</group>
            ))}
            {tube(0, 0.19, 0, 0.05, 0.027, ink)}
            {frontLabel(0.186, 0.095, 0.25)}
            {sides.map((i) => (
              <group key={i}>
                {tube(i * 0.13, 0.18, 0, 0.046, 0.005, paint)}
              </group>
            ))}
          </>
        );
      case "ball":
        return (
          <>
            {ball(0, 0.195, 0, 0.195)}
            {ball(0.04, 0.18, 0.17, 0.026, ink)}
            {ball(-0.04, 0.18, 0.17, 0.026, ink)}
            {ball(0, 0.26, 0.16, 0.024, ink)}
          </>
        );
      case "weight":
      case "pipe":
        return (
          <>
            {box(0, 0.115, 0, 0.51, 0.065, 0.065, silver)}
            {sides.map((i) => (
              <group
                key={i}
                position={[i * 0.19, 0.115, 0]}
                rotation={[0, 0, Math.PI / 2]}
              >
                {tube(0, 0, 0, 0.115, 0.09, k === "pipe" ? silver : ink)}
              </group>
            ))}
            {k === "pipe" && tube(0.19, 0.22, 0, 0.072, 0.24, silver)}
          </>
        );
      case "clock":
        return item.id === "LB-TAXI-001" ? (
          <>
            {box(0, 0.105, 0, 0.47, 0.21, 0.22, ink)}
            {frontLabel(0.112, 0.116, 0.4)}
            {box(0, 0.23, 0, 0.16, 0.04, 0.1, gold)}
          </>
        ) : (
          <>
            {tube(0, 0.045, 0, 0.19, 0.09, gold)}
            {tube(0, 0.094, 0, 0.165, 0.01, paper)}
            {box(0, 0.105, -0.055, 0.014, 0.012, 0.12, ink)}
            {box(0.043, 0.106, 0, 0.088, 0.013, 0.014, ink)}
            {tube(0, 0.115, 0, 0.019, 0.01, paint)}
          </>
        );
      case "shoe":
        return (
          <>
            {box(0, 0.03, 0, 0.5, 0.06, 0.19, paper)}
            {box(0, 0.098, 0, 0.485, 0.08, 0.18)}
            {box(-0.12, 0.16, 0, 0.22, 0.115, 0.18)}
            {[-1, 0, 1].map((i) => (
              <group key={i}>
                {box(0.033 + i * 0.04, 0.145, 0, 0.018, 0.015, 0.15, paper)}
              </group>
            ))}
          </>
        );
      case "toast":
        return (
          <>
            {box(0, 0.135, 0, 0.41, 0.27, 0.25, silver)}
            {sides.map((i) => (
              <group key={i}>
                {box(0, 0.27, i * 0.055, 0.32, 0.01, 0.04, ink)}
              </group>
            ))}
            {box(-0.22, 0.16, 0, 0.055, 0.03, 0.08)}
          </>
        );
      case "pad":
      case "radio":
      case "tape":
      case "stick":
        return (
          <>
            {box(0, 0.063, 0, 0.49, 0.126, 0.29)}
            {k === "stick" ? (
              <>
                {tube(0, 0.225, 0, 0.023, 0.22, ink)}
                {ball(0, 0.345, 0, 0.065, "#ed2323")}
              </>
            ) : (
              sides.map((i) => (
                <group key={i}>
                  {tube(i * 0.14, 0.135, 0, 0.077, 0.02, ink)}
                  {tube(
                    i * 0.14,
                    0.15,
                    0,
                    0.035,
                    0.015,
                    k === "pad" ? gold : silver,
                  )}
                </group>
              ))
            )}
            {k === "radio" && box(0.18, 0.24, -0.1, 0.012, 0.33, 0.012, silver)}
            {k === "tape" && box(0, 0.13, 0.108, 0.32, 0.018, 0.04, paper)}
          </>
        );
      case "lock":
        return (
          <>
            {box(0, 0.11, 0, 0.32, 0.22, 0.16, gold)}
            <group position={[0, 0.22, 0]} rotation={[Math.PI / 2, 0, 0]}>
              {ring(0, 0, 0.105, 0.027, silver)}
            </group>
            {box(0, 0.11, 0.084, 0.037, 0.07, 0.01, ink)}
          </>
        );
      case "bag":
        return (
          <>
            {tube(0, 0.13, 0, 0.155, 0.26, paint, 0.18)}
            {tube(0, 0.305, 0, 0.06, 0.09, paint, 0.155)}
            {tube(0, 0.36, 0, 0.084, 0.032, gold)}
            {tube(0, 0.405, 0, 0.113, 0.058, paint, 0.05)}
            {tube(0, 0.15, 0, 0.171, 0.05, paper)}
            {frontLabel(0.172, 0.15, 0.245)}
          </>
        );
      case "pizza":
      case "parcel":
      case "case": {
        const h = k === "pizza" ? 0.09 : k === "parcel" ? 0.23 : 0.17;
        return (
          <>
            {box(0, h / 2, 0, 0.51, h, 0.35)}
            {box(0, h - 0.025, 0, 0.52, 0.02, 0.36, ink)}
            {k === "case" && (
              <>
                {box(0, 0.09, 0.216, 0.18, 0.032, 0.035, ink)}
                {sides.map((i) => (
                  <group key={i}>
                    {box(i * 0.08, 0.09, 0.19, 0.028, 0.03, 0.06, ink)}
                    {box(i * 0.18, 0.12, 0.184, 0.04, 0.065, 0.018, gold)}
                  </group>
                ))}
              </>
            )}
            {k === "parcel" && box(0, h / 2, 0, 0.07, h + 0.002, 0.353, paper)}
            {stamp(h, 0.41)}
          </>
        );
      }
    }
  }
  return (
    <group position={[0, -0.08, 0]} rotation={[0, -0.78, 0]}>
      {model()}
    </group>
  );
}

function ClipBlock({p,s,c}:{p:[number,number,number];s:[number,number,number];c:string}){return <mesh position={p}><boxGeometry args={s}/><meshStandardMaterial color={c} roughness={0.72}/></mesh>;}
export function DumpsterItemModel({item}:{item:Pick<Platform,"id"|"model"|"label"|"index">}){
  if(item.model!=="clip")return <Salvage item={item}/>;
  return (        <>
          <ClipBlock p={[0, 0, 0]} s={[0.231, 0.16, 0.52]} c="#c33830" />
          <ClipBlock p={[0, 0.09, 0.04]} s={[0.173, 0.025, 0.338]} c="#1b2228" />
          <ClipBlock p={[0, 0.112, 0.1]} s={[0.072, 0.025, 0.096]} c="#9baab1" />
          <ClipBlock p={[0, 0, -0.263]} s={[0.289, 0.125, 0.108]} c="#9baab1" />
          {Array.from({ length: 10 }, (_, i) => (
            <ClipBlock
              key={i}
              p={[(i - 4.5) * 0.028, 0.025, -0.34]}
              s={[0.019, 0.04, 0.064]}
              c="#efeee0"
            />
          ))}
        </>);
}
