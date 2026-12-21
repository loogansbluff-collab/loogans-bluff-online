"use client";
import { useMemo, useEffect } from "react";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import {
  CanvasTexture,
  SRGBColorSpace,
  TubeGeometry,
  CatmullRomCurve3,
  Vector3,
} from "three";
import { townData } from "@/data/town";
import { businesses } from "../shopLayouts";
import { humour, type Display } from "./humour";

const colours = [
  ["#122c42", "#ffd565", "#fff8e6"],
  ["#fff1cf", "#932c25", "#28232c"],
  ["#183d37", "#a1f0cc", "#fff5df"],
  ["#442350", "#ffc28e", "#fff6d7"],
  ["#682431", "#f9d48b", "#fff8e0"],
  ["#ecf6f5", "#195082", "#182932"],
  ["#272331", "#fd96bb", "#a9f8fa"],
  ["#342619", "#ffd479", "#fff5dc"],
];

export function paint(
  c: CanvasRenderingContext2D,
  display: Display,
  name: string,
) {
  const [heading, first, last, path, style] = display;
  const [bg, accent, ink] = colours[style];
  const reverse = style % 2 === 1;
  const x = reverse ? 582 : 940;
  c.fillStyle = bg;
  c.fillRect(0, 0, 1520, 420);
  c.strokeStyle = accent;
  c.lineWidth = 6;
  if (style === 1 || style === 5) c.setLineDash([20, 12]);
  c.strokeRect(14, 14, 1492, 392);
  c.setLineDash([]);
  if (style === 0 || style === 4 || style === 7) {
    c.lineWidth = 2;
    c.strokeRect(26, 26, 1468, 368);
  }
  c.textAlign = "center";
  c.textBaseline = "middle";
  const serif = [1, 4, 7].includes(style);
  const line = (s: string, y: number, size: number, color: string) => {
    c.fillStyle = color;
    c.font = "bold " + size + "px " + (serif ? "Georgia,serif" : "sans-serif");
    c.fillText(s, x, y, 1040);
  };
  if (name) line(name.toUpperCase(), 66, 46, ink);
  line(heading.toUpperCase(), name ? 139 : 100, name ? 75 : 86, accent);
  line(first, name ? 239 : 218, 73, ink);
  line(last, name ? 331 : 318, 77, ink);
  c.save();
  c.translate(reverse ? 1312 : 208, 210);
  c.fillStyle = accent;
  c.beginPath();
  if (style === 1 || style === 3 || style === 6)
    c.roundRect(-148, -148, 296, 296, 32);
  else c.arc(0, 0, 155, 0, Math.PI * 2);
  c.fill();
  c.scale(2.48, 2.48);
  c.translate(-50, -50);
  c.lineCap = "round";
  c.lineJoin = "round";
  c.lineWidth = 4.4;
  c.strokeStyle = bg;
  c.stroke(new Path2D(path));
  c.restore();
}

// Bend a separate rail for each pen stroke. Combine them into one mesh per room.
function relief(artwork: string) {
  const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
  const rails = artwork.split(/(?=M)/).map((stroke) => {
    path.setAttribute("d", stroke);
    const length = path.getTotalLength();
    const segments = Math.max(2, Math.ceil(length / 2));
    const points = Array.from({ length: segments + 1 }, (_, i) => {
      const { x, y } = path.getPointAtLength((length * i) / segments);
      return new Vector3(x - 50, 50 - y, 0);
    });
    return new TubeGeometry(
      new CatmullRomCurve3(points),
      segments,
      2.1,
      8,
      false,
    );
  });
  const geometry = mergeGeometries(rails);
  rails.forEach((rail) => rail.dispose());
  return geometry;
}

export default function TownHumour({ id }: { id: string }) {
  const display = humour[id];
  const standard = businesses.has(id);
  const name = standard
    ? (townData.buildings.find((b) => b.id === id)?.name ?? "")
    : "";
  const map = useMemo(() => {
    if (!display) return null;
    const canvas = document.createElement("canvas");
    canvas.width = 1520;
    canvas.height = 420;
    paint(canvas.getContext("2d")!, display, name);
    const texture = new CanvasTexture(canvas);
    texture.colorSpace = SRGBColorSpace;
    texture.anisotropy = 4;
    return texture;
  }, [display, name]);
  useEffect(() => () => map?.dispose(), [map]);
  const sculpture = useMemo(
    () => (display ? relief(display[3]) : null),
    [display],
  );
  useEffect(() => () => sculpture?.dispose(), [sculpture]);
  if (!map || !sculpture) return null;
  const pool = id === "LB-COMMUNITY-001";
  const rear =
    standard ||
    pool ||
    [
      "LB-LIQUOR-001",
      "LB-HARDWARE-001",
      "LB-GAS-001",
      "LB-REPAIR-001",
    ].includes(id);
  const width = pool ? 10 : rear ? 5.76 : 3.28;
  const height = rear ? (width * 420) / 1520 : 1.22;
  const x = rear
    ? 0
    : ["LB-BARBER-001", "LB-LAUNDRY-001"].includes(id)
      ? -3.05
      : 3.05;
  return (
    <group
      position={[
        x,
        pool ? 3.24 : standard ? 3.06 : rear ? 2.4 : 2.61,
        pool ? -17.77 : rear ? -5.79 : 5.78,
      ]}
      rotation={[0, rear ? 0 : Math.PI, 0]}
    >
      <mesh
        geometry={sculpture}
        position={[
          ((display[4] % 2 ? 1 : -1) * 552 * width) / 1520,
          0,
          width * 0.0036,
        ]}
        scale={[
          (2.48 * width) / 1520,
          (2.48 * height) / 420,
          (2.48 * width) / 1520,
        ]}
      >
        <meshStandardMaterial
          color={colours[display[4]][0]}
          emissive={colours[display[4]][0]}
          emissiveIntensity={0.55}
          roughness={0.4}
        />
      </mesh>
      <mesh position={[0, 0, -0.042]}>
        <boxGeometry args={[width + 0.04, height + 0.04, 0.08]} />
        <meshStandardMaterial color="#342f2e" />
      </mesh>
      <mesh>
        <planeGeometry args={[width, height]} />
        <meshBasicMaterial map={map} toneMapped={false} />
      </mesh>
    </group>
  );
}
