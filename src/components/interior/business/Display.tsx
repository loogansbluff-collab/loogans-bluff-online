"use client";
import { useMemo, useEffect } from "react";
import {
  BoxGeometry,
  CylinderGeometry,
  SphereGeometry,
  TorusGeometry,
  BufferGeometry,
  Float32BufferAttribute,
  Color,
  Matrix4,
  Vector3,
  Quaternion,
  Euler,
} from "three";
import { design } from "./catalogue";
import type { Part } from "./kit";

// Reuse unit solids and bake each furnished display into a single draw call.
const unit = {
  box: new BoxGeometry().toNonIndexed(),
  ball: new SphereGeometry(0.5, 12, 8).toNonIndexed(),
  tube: new CylinderGeometry(0.5, 0.5, 1, 16).toNonIndexed(),
  disc: new CylinderGeometry(0.5, 0.5, 1, 20)
    .rotateX(Math.PI / 2)
    .toNonIndexed(),
  ring: new TorusGeometry(0.425, 0.075, 6, 24).scale(1, 1, 6.25).toNonIndexed(),
};
export function geometry(parts: Part[]) {
  const xyz: number[] = [],
    colors: number[] = [],
    v = new Vector3(),
    matrix = new Matrix4();
  for (const p of parts) {
    const points = unit[p.shape].attributes.position;
    const color = new Color(p.color);
    matrix.compose(
      new Vector3(...p.p),
      new Quaternion().setFromEuler(new Euler(0, 0, p.angle)),
      new Vector3(...p.s),
    );
    for (let i = 0; i < points.count; i++) {
      v.fromBufferAttribute(points, i).applyMatrix4(matrix);
      xyz.push(v.x, v.y, v.z);
      colors.push(color.r, color.g, color.b);
    }
  }
  const g = new BufferGeometry();
  g.setAttribute("position", new Float32BufferAttribute(xyz, 3));
  g.setAttribute("color", new Float32BufferAttribute(colors, 3));
  g.computeVertexNormals();
  return g;
}
export function Display({ code }: { code: string }) {
  const shape = useMemo(() => geometry(design(code).parts), [code]);
  useEffect(() => () => shape.dispose(), [shape]);
  return (
    <mesh geometry={shape}>
      <meshStandardMaterial vertexColors roughness={0.73} />
    </mesh>
  );
}
