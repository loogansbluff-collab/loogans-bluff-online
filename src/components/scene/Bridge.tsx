"use client";
import FlightObstacleGroup from "./FlightObstacleGroup";

import { useEffect, useMemo } from "react";
import { BufferGeometry, CanvasTexture, Color, Float32BufferAttribute, SRGBColorSpace } from "three";
import {
  WEST_BRIDGE_EAST_X,
  WEST_BRIDGE_WEST_X,
  WEST_BRIDGE_WIDTH,
  WEST_EXIT_Z,
  westBridgeRise,
} from "@/lib/westWorld";

import { BRIDGE_WALK_CENTER, BRIDGE_WALK_OUTER, BRIDGE_WALK_INNER, BRIDGE_WALK_LIFT } from "@/lib/bridgeWalkDimensions";
const segments = 84;
const half = WEST_BRIDGE_WIDTH / 2;
const trailTop = 0.0465;

// Sweep each strip along the same curve as the player. Shared cross sections
// avoid overlapping panels at the crest. The whole span uses one draw call.
function buildBridge() {
  const positions: number[] = [];
  const colors: number[] = [];
  const dx = (WEST_BRIDGE_EAST_X - WEST_BRIDGE_WEST_X) / segments;
  const tint = new Color();
  type Point = [number, number, number];
  function face(a: Point, b: Point, c: Point, d: Point, color: string) {
    tint.set(color);
    for (const p of [a, b, c, a, c, d]) {
      positions.push(...p);
      colors.push(tint.r, tint.g, tint.b);
    }
  }

  function beam(x0: number, x1: number, z: number, width: number,
                bottom: number, top: number, color: string, post = false) {
    const count = post ? 1 : segments;
    function section(i: number): Point[] {
      const x = x0 + (x1 - x0) * i / count;
      const y = trailTop + westBridgeRise(post ? (x0 + x1) / 2 : x);
      return [
        [x, y + bottom, z - width / 2], [x, y + top, z - width / 2],
        [x, y + top, z + width / 2], [x, y + bottom, z + width / 2],
      ];
    }
    let a = section(0);
    face(a[3], a[2], a[1], a[0], color);
    for (let i = 1; i <= count; i++) {
      const b = section(i);
      for (let j = 0; j < 4; j++) {
        const k = (j + 1) % 4;
        face(a[j], a[k], b[k], b[j], color);
      }
      a = b;
    }
    face(a[0], a[1], a[2], a[3], color);
  }

  function strip(z: number, width: number, bottom: number, top: number, color: string) {
    beam(WEST_BRIDGE_WEST_X, WEST_BRIDGE_EAST_X, z, width, bottom, top, color);
  }
  strip(0, WEST_BRIDGE_WIDTH, -0.31, 0, "#53575a");
  strip(0, 0.09, -0.01, 0.012, "#ffc548");
  strip(BRIDGE_WALK_CENTER,BRIDGE_WALK_OUTER-BRIDGE_WALK_INNER,-.31,BRIDGE_WALK_LIFT,"#bcbab1");
  const walkRail=BRIDGE_WALK_OUTER-.12;
  strip(walkRail,.22,-.30,.17,"#234549");
  strip(walkRail,.075,.55,.65,"#426768");
  strip(walkRail,.135,1.05,1.16,"#aa6036");
  for(let i=0;i<=segments;i+=6){const x=WEST_BRIDGE_WEST_X+i*dx;beam(x-.07,x+.07,walkRail,.14,.12,1.16,"#234549",true);}

  for (const side of [-1, 1]) {
    const rail = side * (half - 0.12);
    strip(side * (half - 0.38), 0.055, -0.01, 0.01, "#fff3d5");
    strip(rail, 0.26, -0.34, 0.12, "#234549");
    strip(rail, 0.075, 0.46, 0.54, "#426768");
    strip(rail, 0.135, 0.94, 1.05, "#aa6036");
    for (let i = 0; i <= segments; i += 6) {
      const x = WEST_BRIDGE_WEST_X + i * dx;
      const gateway = i === 0 || i === segments || i === segments / 2;
      const w = gateway ? 0.22 : 0.14;
      const top = gateway ? 1.32 : 1.08;
      beam(x - w / 2, x + w / 2, rail, w, 0.02, top, "#234549", true);
      beam(x - w / 2, x + w / 2, rail, w + 0.018, top, top + 0.07, "#ffbe50", true);
      if (gateway) {
        beam(x - 0.09, x + 0.09, rail, 0.18, top + 0.07, top + 0.31, "#ffe4a5", true);
        beam(x - 0.15, x + 0.15, rail, 0.3, top + 0.31, top + 0.38, "#234549", true);
      }
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute(positions, 3));
  geometry.setAttribute("color", new Float32BufferAttribute(colors, 3));
  geometry.computeVertexNormals();
  return geometry;
}

function signTexture(river: boolean) {
  const canvas = document.createElement("canvas");
  canvas.width = river ? 1024 : 512;
  canvas.height = river ? 256 : 448;
  const ctx = canvas.getContext("2d")!;
  const { width, height } = canvas;
  ctx.fillStyle = river ? "#095958" : "#fffef6";
  ctx.fillRect(0, 0, width, height);
  ctx.strokeStyle = ctx.fillStyle = river ? "#ffffff" : "#15191b";
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.roundRect(15, 15, width - 30, height - 30, 22);
  ctx.stroke();
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  if (river) {
    ctx.font = "bold 126px Arial, sans-serif";
    ctx.fillText("BLUFF RIVER", 512, 106, 910);
    ctx.strokeStyle = "#79e0df";
    ctx.beginPath();
    for (let x = 110; x <= 914; x += 2) {
      ctx.lineTo(x, 195 + 10 * Math.sin((x - 110) * Math.PI / 67));
    }
    ctx.stroke();
  } else {
    ctx.font = "bold 180px Arial, sans-serif";
    ctx.fillText("NO", 256, 151);
    ctx.font = "bold 106px Arial, sans-serif";
    ctx.fillText("PASSING", 256, 314, 442);
  }
  const map = new CanvasTexture(canvas);
  map.colorSpace = SRGBColorSpace;
  map.anisotropy = 4;
  return map;
}

function airportSignTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = 640;
  canvas.height = 400;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#07508e";
  ctx.fillRect(0, 0, 640, 400);
  ctx.strokeStyle = "#ffffff";
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.roundRect(15, 15, 610, 370, 24);
  ctx.stroke();

  // White overhead aircraft pictogram, drawn into the same sign texture.
  ctx.fillStyle = "#ffffff";
  ctx.save();
  ctx.translate(320, 146);
  ctx.beginPath();
  ctx.moveTo(0, -104);
  ctx.quadraticCurveTo(15, -104, 15, -72);
  ctx.lineTo(15, -19);
  ctx.lineTo(130, 45);
  ctx.lineTo(130, 66);
  ctx.lineTo(15, 26);
  ctx.lineTo(15, 76);
  ctx.lineTo(47, 97);
  ctx.lineTo(47, 110);
  ctx.lineTo(0, 99);
  ctx.lineTo(-47, 110);
  ctx.lineTo(-47, 97);
  ctx.lineTo(-15, 76);
  ctx.lineTo(-15, 26);
  ctx.lineTo(-130, 66);
  ctx.lineTo(-130, 45);
  ctx.lineTo(-15, -19);
  ctx.lineTo(-15, -72);
  ctx.quadraticCurveTo(-15, -104, 0, -104);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = "bold 102px Arial, sans-serif";
  ctx.fillText("AIRPORT", 320, 317, 566);
  const map = new CanvasTexture(canvas);
  map.colorSpace = SRGBColorSpace;
  map.anisotropy = 4;
  return map;
}

function EntranceSigns() {
  const signs = useMemo(() => [
    { offset: 0.42, map: signTexture(false), width: 1.04, height: 0.91, y: 2.08 },
    { offset: -0.94, map: signTexture(true), width: 2.08, height: 0.52, y: 1.98 },
  ], []);
  const airportMap = useMemo(airportSignTexture, []);
  useEffect(() => () => signs.forEach(({ map }) => map.dispose()), [signs]);
  useEffect(() => () => airportMap.dispose(), [airportMap]);
  return (
    <>
      {[-1, 1].map((end) => (
        <FlightObstacleGroup key={end}><group position={[end > 0 ? WEST_BRIDGE_EAST_X : WEST_BRIDGE_WEST_X, 0, 0]}
               rotation={[0, end * Math.PI / 2, 0]}>
          {signs.map(({ map, width, height, y, offset }, index) => (
            <group key={index} position={[(index === 0 ? 1 : -1) * ((index === 0 ? 1 : -1) === -end ? BRIDGE_WALK_OUTER-.12 : half-.12), 0, 0]}>
              {/* Bracket on the approach face of the lantern post. */}
              <mesh position={[offset / 2, 1.19, 0.19]}>
                <boxGeometry args={[Math.abs(offset) + 0.12, 0.12, 0.22]} />
                <meshStandardMaterial color="#234549" />
              </mesh>
              <mesh position={[offset, (y + 1.19) / 2, 0.28]}>
                <boxGeometry args={[0.08, y - 1.19, 0.08]} />
                <meshStandardMaterial color="#768787" />
              </mesh>
              <mesh position={[offset, y, 0.35]}>
                <boxGeometry args={[width, height, 0.065]} />
                <meshStandardMaterial color="#566768" />
              </mesh>
              <mesh position={[offset, y, 0.385]}>
                <planeGeometry args={[width, height]} />
                <meshBasicMaterial map={map} toneMapped={false} />
              </mesh>
            </group>
          ))}
          {/* Westbound approach only: extend the existing No Passing post. */}
          {end > 0 && (
            <group position={[half - 0.12 + 0.42, 0, 0]}>
              <mesh position={[0, 2.675, 0.28]}>
                <boxGeometry args={[0.08, 1.19, 0.08]} />
                <meshStandardMaterial color="#768787" />
              </mesh>
              <mesh position={[0, 3.02, 0.35]}>
                <boxGeometry args={[1.28, 0.80, 0.065]} />
                <meshStandardMaterial color="#566768" />
              </mesh>
              <mesh position={[0, 3.02, 0.40]}>
                <planeGeometry args={[1.28, 0.80]} />
                <meshBasicMaterial map={airportMap} toneMapped={false} polygonOffset polygonOffsetFactor={-1} polygonOffsetUnits={-2} />
              </mesh>
            </group>
          )}
        </group></FlightObstacleGroup>
      ))}
    </>
  );
}

export default function Bridge() {
  const geometry = useMemo(buildBridge, []);
  return (
    <group position={[0, 0, WEST_EXIT_Z]}>
      <mesh geometry={geometry}>
        <meshStandardMaterial vertexColors roughness={0.8} />
      </mesh>
      <EntranceSigns />
    </group>
  );
}
