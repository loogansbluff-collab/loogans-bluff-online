"use client";
import { useMemo, useEffect } from "react";
import {
  CanvasTexture,
  SRGBColorSpace,
  Color,
  DodecahedronGeometry,
  CylinderGeometry,
  Float32BufferAttribute,
  BufferGeometry,
} from "three";
import {
  EAST_BRIDGE_Z as center,
  EAST_BRIDGE_EAST_X as start,
} from "@/lib/eastLake";
import {
  junctionX as mid,
  golfEnd,
  casinoEnd,
  islandX,
  islandRadius,
  trees,
} from "@/lib/resort";

function texture(
  w: number,
  h: number,
  paint: (c: CanvasRenderingContext2D) => void,
) {
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  paint(canvas.getContext("2d")!);
  const map = new CanvasTexture(canvas);
  map.colorSpace = SRGBColorSpace;
  map.anisotropy = 4;
  return map;
}

// The texture only masks the curved junction. Use the same finish as town streets.
const roadWidth = mid + 3.5 - start,
  length = casinoEnd - golfEnd;
function road() {
  return texture(Math.ceil(roadWidth * 32), length * 32, (c) => {
    c.scale(32, 32);
    c.translate(-start, -golfEnd);
    const path = new Path2D();
    path.moveTo(start, center - 2.05);
    path.lineTo(mid - 7, center - 2.75);
    path.quadraticCurveTo(mid - 3, center - 3, mid - 3, center - 7);
    path.lineTo(mid - 3, golfEnd);
    path.lineTo(mid + 3, golfEnd);
    path.lineTo(mid + 3, casinoEnd);
    path.lineTo(mid - 3, casinoEnd);
    path.lineTo(mid - 3, center + 7);
    path.quadraticCurveTo(mid - 3, center + 3, mid - 7, center + 2.75);
    path.lineTo(start, center + 2.05);
    c.fillStyle = "#5a4030";
    c.fill(path);
    c.strokeStyle = "#fff3d5";
    c.lineWidth = 0.055;
    for (const side of [-1, 1]) {
      c.beginPath();
      c.moveTo(start, center + side * 1.93);
      c.lineTo(mid - 7, center + side * 2.63);
      c.quadraticCurveTo(mid - 2.88, center + side * 2.88, mid - 2.88, center + side * 7);
      c.lineTo(mid - 2.88, side < 0 ? golfEnd : casinoEnd);
      c.stroke();
    }
    // Keep the casino forecourt entrance open.
    c.beginPath();
    c.moveTo(mid + 2.88, golfEnd);
    c.lineTo(mid + 2.88, casinoEnd - 7);
    c.stroke();
  });
}

function directions(reverse = false) {
  return texture(1536, 640, (c) => {
    c.textAlign = "center";
    c.textBaseline = "middle";
    for (const side of [-1, 1]) {
      c.save();
      c.translate(768, side < 0 ? 154 : 486);
      const arrow = reverse ? -side : side;
      c.beginPath();
      c.moveTo(arrow * 758, 0);
      c.lineTo(arrow * 566, -145);
      c.lineTo(-arrow * 658, -145);
      c.lineTo(-arrow * 658, 145);
      c.lineTo(arrow * 566, 145);
      c.closePath();
      c.fillStyle = side < 0 ? "#103e32" : "#702438";
      c.fill();
      c.lineWidth = 10;
      c.strokeStyle = "#ebc273";
      c.stroke();
      c.fillStyle = "#fff5d9";
      c.font = "900 129px Georgia, serif";
      c.fillText(side < 0 ? "GOLF COURSE" : "CASINO", -arrow * 38, -44, 1160);
      c.font = "bold 74px sans-serif";
      c.fillStyle = "#ffda89";
      c.fillText(
        side < 0
          ? "This way if you dare."
          : "This way if you still have money.",
        -arrow * 38,
        69,
        1180,
      );
      c.restore();
    }
  });
}

// Bake the low-poly plantings into one static mesh.
function planting() {
  const pos: number[] = [],
    colors: number[] = [];
  const stone = new DodecahedronGeometry(1);
  const trunk = new CylinderGeometry(0.12, 0.21, 2.6, 8).toNonIndexed();
  function part(
    x: number,
    y: number,
    z: number,
    a: number,
    b: number,
    d: number,
    tint: string,
    shape: BufferGeometry = stone,
  ) {
    const pts = shape.attributes.position,
      color = new Color(tint);
    for (let i = 0; i < pts.count; i++) {
      pos.push(x + a * pts.getX(i), y + b * pts.getY(i), z + d * pts.getZ(i));
      colors.push(color.r, color.g, color.b);
    }
  }
  trees.forEach((z, i) => {
    part(islandX, 1.3, z, 1, 1, 1, "#73472f", trunk);
    part(islandX, 3.4, z, 1.8, 1.75, 1.8, i % 2 ? "#367942" : "#538b39");
    part(islandX - 0.45, 4.45, z + 0.37, 1.22, 1.28, 1.3, "#70a647");
    part(islandX, 0.25, z, 0.88, 0.46, 0.82, "#427331");
  });
  for (let i = 0; i < 46; i++) {
    const t = (i * Math.PI) / 23,
      x = islandX + 1.64 * Math.cos(t),
      z = center + 5.56 * Math.sin(t);
    part(x, 0.44, z, 0.51, 0.36, 0.54, i % 3 ? "#43813b" : "#65953d");
    for (let j = 0; j < 3; j++)
      part(
        x + 0.22 * Math.cos(j * 2),
        0.75 + 0.04 * (i % 3),
        z + 0.24 * Math.sin(j * 2),
        0.145,
        0.13,
        0.145,
        ["#ffe47a", "#ff7161", "#fff0db", "#c282ef"][Math.floor(i / 3) % 4],
      );
  }
  for (const s of [-1, 1]) {
    part(islandX, 0.62, center + s * 4.24, 1, 0.8, 0.74, "#998f79");
    part(islandX - 0.43, 0.47, center + s * 3.55, 0.62, 0.55, 0.57, "#c3ae91");
  }
  const g = new BufferGeometry();
  g.setAttribute("position", new Float32BufferAttribute(pos, 3));
  g.setAttribute("color", new Float32BufferAttribute(colors, 3));
  g.computeVertexNormals();
  stone.dispose();
  trunk.dispose();
  return g;
}

export default function ResortEntrance() {
  const surface = useMemo(road, []),
    sign = useMemo(() => directions(), []),
    back = useMemo(() => directions(true), []),
    garden = useMemo(planting, []);
  useEffect(
    () => () => {
      surface.dispose();
      sign.dispose();
      back.dispose();
      garden.dispose();
    },
    [surface, sign, back, garden],
  );
  return (
    <>
      <mesh
        position={[start + roadWidth / 2, 0.056, golfEnd + length / 2]}
        rotation={[-Math.PI / 2, 0, 0]}
      >
        <planeGeometry args={[roadWidth, length]} />
        <meshStandardMaterial map={surface} alphaTest={0.5} roughness={0.95} />
      </mesh>
      <mesh geometry={garden}>
        <meshStandardMaterial vertexColors flatShading />
      </mesh>
      <group position={[islandX, 0, center]}>
        <mesh
          position={[0, 0.13, 0]}
          scale={[islandRadius[0], 1, islandRadius[1]]}
        >
          <cylinderGeometry args={[1, 1, 0.26, 56]} />
          <meshStandardMaterial color="#d6bd92" />
        </mesh>
        <mesh
          position={[0, 0.27, 0]}
          scale={[islandRadius[0] - 0.18, 1, islandRadius[1] - 0.18]}
        >
          <cylinderGeometry args={[1, 1, 0.08, 56]} />
          <meshStandardMaterial color="#69462f" />
        </mesh>
        {[-1, 1].map((s) => (
          <group key={s}>
            <mesh position={[0, 2, s * 2.1]}>
              <boxGeometry args={[0.32, 4, 0.32]} />
              <meshStandardMaterial color="#77462c" />
            </mesh>
            <mesh position={[0, 4, s * 2.1]}>
              <sphereGeometry args={[0.23, 12, 8]} />
              <meshStandardMaterial color="#efb553" />
            </mesh>
            <mesh
              position={[s * 0.19, 2.41, 0]}
              rotation={[0, (s * Math.PI) / 2, 0]}
            >
              <planeGeometry args={[7.2, 3]} />
              <meshBasicMaterial
                map={s < 0 ? sign : back}
                alphaTest={0.5}
                toneMapped={false}
              />
            </mesh>
          </group>
        ))}
      </group>
    </>
  );
}
