"use client";
import { useMemo, useEffect } from "react";
import { CanvasTexture, SRGBColorSpace } from "three";
import type { Vec3 } from "@/data/town";
import { machineX, stations, tables } from "./laundryLayout";

const navy = "#152e40",
  aqua = "#137d83",
  orange = "#ed7147",
  ivory = "#faf6de",
  steel = "#a7c0c9";
function bar(
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
  c: string,
) {
  return (
    <mesh position={[x, y, z]}>
      <boxGeometry args={[w, h, d]} />
      <meshStandardMaterial color={c} />
    </mesh>
  );
}
function disc(
  x: number,
  y: number,
  z: number,
  r: number,
  d: number,
  c: string,
) {
  return (
    <mesh position={[x, y, z]} rotation={[Math.PI / 2, 0, 0]}>
      <cylinderGeometry args={[r, r, d, 32]} />
      <meshStandardMaterial color={c} />
    </mesh>
  );
}
function Label({
  text,
  p,
  w,
  h,
  c = navy,
}: {
  text: string;
  p: Vec3;
  w: number;
  h: number;
  c?: string;
}) {
  const map = useMemo(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 768;
    canvas.height = 144;
    const ctx = canvas.getContext("2d")!;
    ctx.fillStyle = c;
    ctx.fillRect(0, 0, 768, 144);
    ctx.fillStyle = ivory;
    ctx.font = "900 108px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(text, 384, 78, 716);
    const t = new CanvasTexture(canvas);
    t.colorSpace = SRGBColorSpace;
    return t;
  }, [text, c]);
  useEffect(() => () => map.dispose(), [map]);
  return (
    <mesh position={p}>
      <planeGeometry args={[w, h]} />
      <meshBasicMaterial map={map} toneMapped={false} />
    </mesh>
  );
}
export function CoinSlide() {
  return (
    <>
      {bar(0, 0.18, 0, 0.435, 0.315, 0.07, steel)}
      {bar(0, 0.225, 0.039, 0.26, 0.047, 0.022, navy)}
      {bar(0, 0.115, 0.065, 0.31, 0.067, 0.07, "#535f6a")}
      {disc(0.159, 0.213, 0.039, 0.037, 0.025, navy)}
    </>
  );
}
export function Machine({
  number,
  dryer = false,
}: {
  number: number;
  dryer?: boolean;
}) {
  const accent = dryer ? orange : aqua;
  return (
    <>
      {bar(0, 0.81, 0, 1.292, 1.6, 1.19, "#e2e9e8")}
      {bar(0, 0.09, 0.599, 1.27, 0.15, 0.05, navy)}
      {bar(0, 1.36, 0.596, 1.285, 0.463, 0.047, accent)}
      <Label
        text={(dryer ? "DRY" : "WASH") + " 0" + number}
        p={[-0.284, 1.423, 0.626]}
        w={0.568}
        h={0.162}
      />
      {disc(-0.457, 1.237, 0.63, 0.062, 0.058, ivory)}
      {bar(-0.19, 1.239, 0.625, 0.287, 0.065, 0.032, "#96f2d7")}
      {disc(0, 0.659, 0.6, 0.445, 0.06, navy)}
      {disc(0, 0.659, 0.634, 0.394, 0.035, steel)}
      {disc(0, 0.659, 0.656, 0.336, 0.026, "#233f54")}
      {disc(-0.103, 0.755, 0.672, 0.096, 0.012, "#486479")}
      {bar(0.39, 0.65, 0.666, 0.085, 0.213, 0.078, ivory)}
      {(!dryer || number !== 4) && (
        <group position={[0.313, 1.19, 0.663]}>
          <CoinSlide />
        </group>
      )}
    </>
  );
}
function Shelf() {
  return (
    <group position={[-2.83, 0, -5.44]}>
      {bar(0, 1.06, -0.32, 2, 2.12, 0.09, navy)}
      {[0, 1, 2].map((row) => (
        <group key={row} position={[0, 0.18 + row * 0.615, 0]}>
          {bar(0, 0, 0, 2, 0.075, 0.69, ivory)}
          {[0, 1, 2, 3, 4, 5].map((n) => (
            <group key={n} position={[(n - 2.5) * 0.31, 0, 0]}>
              {bar(
                0,
                0.246,
                0,
                0.235,
                0.41,
                0.29,
                [aqua, orange, "#f1b938"][(n + row) % 3],
              )}
              {bar(-0.042, 0.485, 0, 0.116, 0.079, 0.125, navy)}
              {bar(0, 0.244, 0.148, 0.18, 0.136, 0.015, ivory)}
            </group>
          ))}
        </group>
      ))}
      <Label p={[0, 2.01, 0.04]} w={2} h={0.24} text="DETERGENT" />
    </group>
  );
}
export default function Laundromat() {
  return (
    <>
      {/* A continuous tile floor and wall stripe keep the existing lights and door visible. */}
      {bar(0, 0.004, 0, 9.79, 0.008, 11.79, "#c5dbda")}
      {Array.from({ length: 15 }, (_, i) => (
        <group key={i}>
          {bar(0, 0.009, (i - 7) * 0.8, 9.78, 0.002, 0.013, "#829b9e")}
          {i < 13 &&
            bar((i - 6) * 0.8, 0.009, 0, 0.013, 0.002, 11.77, "#829b9e")}
        </group>
      ))}
      {[-1, 1].map((side) => (
        <group key={side}>
          {bar(
            side * 4.88,
            1.95,
            0,
            0.025,
            0.18,
            11.77,
            side < 0 ? aqua : orange,
          )}
          <group
            position={[side * 4.855, 2.69, -0.55]}
            rotation={[0, (-side * Math.PI) / 2, 0]}
          >
            <Label
              p={[0, 0, 0]}
              text={side < 0 ? "WASH • $2.00" : "DRY • $1.50"}
              w={3.18}
              h={0.59}
              c={side < 0 ? aqua : orange}
            />
          </group>
          {stations.map((z, i) =>
            side === -1 && i === 1 ? null : (
              <group
                key={i}
                position={[side * machineX, 0, z]}
                rotation={[0, (-side * Math.PI) / 2, 0]}
              >
                <Machine number={i + 1} dryer={side === 1} />
              </group>
            ),
          )}
        </group>
      ))}
      {tables.map(([x, z], i) => (
        <group key={i} position={[x, 0, z]}>
          {bar(0, 0.95, 0, 1.18, 0.12, 2.14, "#dfaa70")}
          {[-1, 1].map((s) => (
            <group key={s}>
              {bar(0, 0.46, s * 0.9, 0.98, 0.91, 0.096, navy)}
            </group>
          ))}
          {i === 0 &&
            [0, 1, 2].map((n) => (
              <group key={n}>
                {bar(
                  0,
                  1.075 + n * 0.124,
                  -0.44,
                  0.72,
                  0.12,
                  0.56,
                  [aqua, ivory, orange][n],
                )}
              </group>
            ))}
        </group>
      ))}
      <Shelf />
      {[-0.82, 0, 0.82].map((x, i) => (
        <group key={x} position={[x, 0, -5.32]}>
          {bar(0, 0.52, 0, 0.776, 0.12, 0.717, i === 1 ? orange : aqua)}
          {bar(0, 0.85, -0.328, 0.776, 0.61, 0.107, i === 1 ? orange : aqua)}
          {bar(0, 0.25, 0, 0.116, 0.5, 0.42, navy)}
          {bar(0, 0.046, 0, 0.64, 0.081, 0.56, navy)}
        </group>
      ))}
      <group position={[3.39, 2.71, -5.82]}>
        {disc(0, 0, 0, 0.45, 0.09, navy)}
        {disc(0, 0, 0.052, 0.394, 0.02, ivory)}
        {bar(0, 0.148, 0.073, 0.032, 0.31, 0.014, navy)}
        {bar(0.092, 0, 0.075, 0.205, 0.041, 0.015, navy)}
        {disc(0, 0, 0.089, 0.044, 0.015, orange)}
      </group>
      <group position={[-1.76, 0, 2.24]}>
        {[-1, 1].map((s) => (
          <group
            key={s}
            position={[0, 0.42, s * 0.126]}
            rotation={[-s * 0.29, 0, 0]}
          >
            {bar(0, 0, 0, 0.517, 0.856, 0.034, "#ffd139")}
            {s === 1 && (
              <Label p={[0, 0, 0.021]} w={0.48} h={0.16} text="WET FLOOR" />
            )}
          </group>
        ))}
      </group>
      <group position={[3.86, 0.5, 4.98]}>
        <mesh>
          <cylinderGeometry args={[0.413, 0.347, 1, 24]} />
          <meshStandardMaterial color={navy} />
        </mesh>
        <mesh position={[0, 0.51, 0]}>
          <cylinderGeometry args={[0.429, 0.429, 0.06, 24]} />
          <meshStandardMaterial color={steel} />
        </mesh>
      </group>
    </>
  );
}
