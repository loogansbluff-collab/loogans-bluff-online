"use client";

import { townData } from "@/data/town";

type TrailPoint = [number, number];

const SOUTH_PATH_POINTS: TrailPoint[] = [
  [0, 39],
  [0.25, 41.5],
  [-0.25, 44],
  [0.2, 46.5],
];

const SOUTH_PATH_SEGMENTS = SOUTH_PATH_POINTS.slice(0, -1).map(([x1, z1], index) => {
  const [x2, z2] = SOUTH_PATH_POINTS[index + 1];
  const dx = x2 - x1;
  const dz = z2 - z1;
  const length = Math.hypot(dx, dz);

  return {
    id: `south-path-${index + 1}`,
    position: [(x1 + x2) / 2, 0.025, (z1 + z2) / 2] as [number, number, number],
    size: [0.8, 0.03, length + 0.08] as [number, number, number],
    rotation: Math.atan2(dx, dz),
  };
});

// Subtract previously rendered street footprints, rather than stacking coplanar boxes.
type Footprint = { minX: number; maxX: number; minZ: number; maxZ: number };
function subtract(a: Footprint, b: Footprint): Footprint[] {
  const x0 = Math.max(a.minX, b.minX), x1 = Math.min(a.maxX, b.maxX);
  const z0 = Math.max(a.minZ, b.minZ), z1 = Math.min(a.maxZ, b.maxZ);
  if (x0 >= x1 || z0 >= z1) return [a];
  return [
    { ...a, maxX: x0 },
    { ...a, minX: x1 },
    { minX: x0, maxX: x1, minZ: a.minZ, maxZ: z0 },
    { minX: x0, maxX: x1, minZ: z1, maxZ: a.maxZ },
  ].filter(r => r.maxX - r.minX > 0.0001 && r.maxZ - r.minZ > 0.0001);
}

const orderedRoads = [...townData.roads].sort((a, b) => {
  const priority = (id: string) => id.startsWith("LB-ALLEY-") ? 2 : id.startsWith("LB-ROAD-NS-") || id.includes("OUTER-W") || id.includes("OUTER-E") ? 0 : 1;
  return priority(a.id) - priority(b.id);
});
const occupied: Footprint[] = [];
const streets: { bounds: Footprint; alongX: boolean; top: number }[] = [];
const surfaces = orderedRoads.flatMap(road => {
  const [x, y, originalZ] = road.position;
  const [width, height, originalDepth] = road.size;
  const z = road.id === "LB-ROAD-NS-001" ? -3.5 : originalZ;
  const depth = road.id === "LB-ROAD-NS-001" ? 85 : originalDepth;
  const footprint = { minX: x - width / 2, maxX: x + width / 2, minZ: z - depth / 2, maxZ: z + depth / 2 };
  if (road.id.startsWith("LB-ROAD-")) {
    streets.push({ bounds: footprint, alongX: width > depth, top: y + height / 2 });
  }
  const pieces = occupied.reduce<Footprint[]>((parts, previous) => parts.flatMap(part => subtract(part, previous)), [footprint]);
  occupied.push(...pieces);
  return pieces.map((part, index) => ({
    id: road.id + "-" + index,
    position: [(part.minX + part.maxX) / 2, y, (part.minZ + part.maxZ) / 2] as [number, number, number],
    size: [part.maxX - part.minX, height, part.maxZ - part.minZ] as [number, number, number],
    color: road.id.startsWith("LB-ALLEY-") ? "#5a4030" : "#53575a",
  }));
});

// Paint the original street centres, clipping at junctions and overlapping
// street extensions. One mesh covers all markings without changing the roads.
const paint: number[] = [];
const halfLine = 0.09 / 2;
streets.forEach(({ bounds, alongX, top }, index) => {
  const x = (bounds.minX + bounds.maxX) / 2;
  const z = (bounds.minZ + bounds.maxZ) / 2;
  let strips = [alongX
    ? { ...bounds, minZ: z - halfLine, maxZ: z + halfLine }
    : { ...bounds, minX: x - halfLine, maxX: x + halfLine }];
  streets.forEach((other, j) => {
    if (other.alongX !== alongX || j < index) {
      // At a T-junction the other road may end halfway across the paint.
      const clip = { ...other.bounds };
      if (other.alongX !== alongX) {
        if (alongX) {
          clip.minZ -= halfLine;
          clip.maxZ += halfLine;
        } else {
          clip.minX -= halfLine;
          clip.maxX += halfLine;
        }
      }
      strips = strips.flatMap(strip => subtract(strip, clip));
    }
  });
  for (const { minX: a, maxX: b, minZ: c, maxZ: d } of strips) {
    const y = top + 0.012;
    paint.push(a, y, c, a, y, d, b, y, d, a, y, c, b, y, d, b, y, c);
  }
});
const centreLines = new Float32Array(paint);

export default function Roads() {
  return (
    <group>
      {surfaces.map(surface => (
        <mesh key={surface.id} position={surface.position}>
          <boxGeometry args={surface.size} />
          <meshStandardMaterial color={surface.color} roughness={0.95} />
        </mesh>
      ))}
      <mesh>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[centreLines, 3]} />
        </bufferGeometry>
        <meshBasicMaterial color="#ffc548" polygonOffset polygonOffsetFactor={-1} />
      </mesh>
      {SOUTH_PATH_SEGMENTS.map((segment) => (
        <mesh key={segment.id} position={segment.position} rotation={[0, segment.rotation, 0]}>
          <boxGeometry args={segment.size} />
          <meshStandardMaterial color="#4a3426" polygonOffset polygonOffsetFactor={1} polygonOffsetUnits={1} />
        </mesh>
      ))}
    </group>
  );
}
