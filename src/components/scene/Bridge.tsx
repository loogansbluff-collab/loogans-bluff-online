"use client";

import { useMemo } from "react";
import { BufferGeometry, Color, Float32BufferAttribute } from "three";
import {
  WEST_BRIDGE_EAST_X,
  WEST_BRIDGE_WEST_X,
  WEST_BRIDGE_WIDTH,
  WEST_EXIT_Z,
  westBridgeRise,
} from "@/lib/westWorld";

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

export default function Bridge() {
  const geometry = useMemo(buildBridge, []);
  return (
    <mesh geometry={geometry} position={[0, 0, WEST_EXIT_Z]}>
      <meshStandardMaterial vertexColors roughness={0.8} />
    </mesh>
  );
}
