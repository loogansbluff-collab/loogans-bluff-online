"use client";

import { trailStart, southStart, trailWidth, bridgeJunction } from "@/lib/riverTrail";
import StreetFurniture from "./StreetFurniture";
import TownPromenade from "./TownPromenade";
import TownPedestrian from "./TownPedestrian";
import ServiceAlleys from "./ServiceAlleys";
import { serviceAlleys } from "@/lib/serviceAlleys";
import { crossings, crossingWidth, crossStreets } from "@/lib/streetLayout";
import { EDGE_INSET, STREET_WIDTH } from "@/lib/streetDimensions";
import { PERIMETER_WALK_INNER, PERIMETER_WALK_OUTER } from "@/lib/perimeterSidewalks";
import { DoubleSide } from "three";
import { townData,isPromenadeRoad } from "@/data/town";

import { WEST_APPROACH_START_X, WEST_APPROACH_END_X, WEST_APPROACH_WIDTH, WEST_EXIT_Z,
  WEST_FAR_TRAIL_START_X, WEST_FAR_TRAIL_END_X, WEST_FAR_TRAIL_WIDTH } from "@/lib/westWorld";
import { EAST_BRIDGE_PATH_WEST_X, EAST_BRIDGE_WEST_X, EAST_BRIDGE_PATH_WIDTH, EAST_BRIDGE_Z } from "@/lib/eastLake";

type TrailPoint = [number, number];

const SOUTH_PATH_POINTS: TrailPoint[] = [
  [0.20, 42.55],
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

const orderedRoads = townData.roads.filter(road=>!isPromenadeRoad(road)&&!road.id.startsWith("LB-ALLEY-")).sort((a, b) => {
  const priority = (id: string) => id.startsWith("LB-ALLEY-") ? 2 : id.startsWith("LB-ROAD-NS-") || id.includes("OUTER-W") || id.includes("OUTER-E") ? 0 : 1;
  return priority(a.id) - priority(b.id);
});
const occupied: Footprint[] = [];
const streets: { bounds: Footprint; alongX: boolean; top: number }[] = [];
const surfaces = orderedRoads.flatMap(road => {
  const [x, y, originalZ] = road.position;
  const [originalWidth, height, originalDepth] = road.size;
  const z = road.id === "LB-ROAD-NS-001" ? -3.5 : originalZ;
  const street = road.id.startsWith("LB-ROAD-");
  const alongX = originalWidth > originalDepth;
  const width = street && !alongX ? STREET_WIDTH : originalWidth;
  const depth = street && alongX ? STREET_WIDTH :
    road.id === "LB-ROAD-NS-001" ? 85 : originalDepth;
  const footprint = { minX: x - width / 2, maxX: x + width / 2, minZ: z - depth / 2, maxZ: z + depth / 2 };
  if (road.id === "LB-ROAD-EW-001") footprint.minX = -34;
  if (street) {
    streets.push({ bounds: footprint, alongX, top: y + height / 2 });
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

const exits = [
  [36.1, -195, 4.2],
  [trailStart.x, trailStart.z, trailWidth],
  [southStart.x, southStart.z, trailWidth],
  [WEST_APPROACH_START_X, WEST_EXIT_Z, WEST_APPROACH_WIDTH],
  [EAST_BRIDGE_PATH_WEST_X, EAST_BRIDGE_Z, EAST_BRIDGE_PATH_WIDTH],
  ...serviceAlleys.map(a=>[a.side*a.outer,a.z,a.width]),
];

const edges: { alongX: boolean; start: number; end: number; edge: number; side: number; sidewalk: boolean }[] = [];
const south = Math.max(...crossStreets);

function clearCrossings(parts: Footprint[], alongX: boolean) {
  for (const c of crossings) {
    if (c.alongX !== alongX) continue;
    const gap = (c.width??crossingWidth) / 2 + 0.07;
    const dx = alongX ? gap : STREET_WIDTH / 2;
    const dz = alongX ? STREET_WIDTH / 2 : gap;
    parts = parts.flatMap(p => subtract(p, {
      minX: c.x - dx, maxX: c.x + dx, minZ: c.z - dz, maxZ: c.z + dz,
    }));
  }
  return parts;
}

// Generate all town paint from the same footprints, excluding dirt alleys.
function markings(side: -1 | 0 | 1) {
  const paint: number[] = [];
  const halfLine = (side ? 0.055 : 0.09) / 2;
  streets.forEach(({ bounds, alongX, top }, index) => {
    const x = (bounds.minX + bounds.maxX) / 2;
    const z = (bounds.minZ + bounds.maxZ) / 2;
    const insetX = side < 0 ? bounds.minX + EDGE_INSET : bounds.maxX - EDGE_INSET;
    const insetZ = side < 0 ? bounds.minZ + EDGE_INSET : bounds.maxZ - EDGE_INSET;
    const lineX = side ? insetX : x;
    const lineZ = side ? insetZ : z;
    let strips = [alongX
      ? { ...bounds, minZ: lineZ - halfLine, maxZ: lineZ + halfLine }
      : { ...bounds, minX: lineX - halfLine, maxX: lineX + halfLine }];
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
    // Leave the outside edge open where each bridge approach meets the ring road.
    if (!alongX && side) {
      for (const [exitX, exitZ, width] of exits) {
        const edge = side < 0 ? bounds.minX : bounds.maxX;
        if (Math.abs(edge-exitX)>.005) continue;
        strips = strips.flatMap(strip => subtract(strip, {
          ...bounds, minZ: exitZ - width / 2, maxZ: exitZ + width / 2,
        }));
      }
    }
    if (side) {
      const edge = (alongX ? lineZ : lineX) + side * EDGE_INSET;
      for (const strip of strips) {
        edges.push({
          alongX, edge, side,
          start: alongX ? strip.minX : strip.minZ,
          end: alongX ? strip.maxX : strip.maxZ,
          sidewalk: alongX
            ? (crossStreets.includes(z)&&(z!==south||side<0))||(z===-195&&side>0)
            : ((Math.abs(x-34)<.01&&side<0)||(Math.abs(x+34)<.01&&side>0)),
        });
      }
    }
    strips = clearCrossings(strips, alongX);
    for (const { minX: a, maxX: b, minZ: c, maxZ: d } of strips) {
      const y = top + 0.012;
      paint.push(a, y, c, a, y, d, b, y, d, a, y, c, b, y, d, b, y, c);
    }
  });
  if (side) {
    // Keep the straight links aligned with the curved highway.
    const link = (x0: number, x1: number, z: number, width: number, y: number, startInset = EDGE_INSET, endInset = EDGE_INSET) => {
      const a = z + side * (width / 2 - startInset);
      const b = z + side * (width / 2 - endInset);
      const pieces = clearCrossings([{ minX: x0, maxX: x1, minZ: z - width / 2, maxZ: z + width / 2 }], true);
      const opened = x0 >= WEST_APPROACH_END_X && x1 <= WEST_APPROACH_START_X
        ? pieces.flatMap(p => subtract(p,{...p,minX:bridgeJunction.x-trailWidth/2,maxX:bridgeJunction.x+trailWidth/2})) : pieces;
      for (const { minX, maxX } of opened) {
        const lo = a + (b - a) * (minX - x0) / (x1 - x0);
        const hi = a + (b - a) * (maxX - x0) / (x1 - x0);
        const isApproach=x0>=WEST_APPROACH_END_X && x1<=WEST_APPROACH_START_X;
        const fade=(x:number)=>isApproach?Math.min(1,Math.max(0,(Math.abs(x-bridgeJunction.x)-trailWidth/2)/.55)):1;
        const split=[minX,...[bridgeJunction.x-trailWidth/2-.55,bridgeJunction.x+trailWidth/2+.55].filter(x=>isApproach&&x>minX&&x<maxX),maxX];
        for(let i=1;i<split.length;i++){
          const l=split[i-1],h=split[i];
          const z0=lo+(hi-lo)*(l-minX)/(maxX-minX),z1=lo+(hi-lo)*(h-minX)/(maxX-minX);
          const f0=halfLine*fade(l),f1=halfLine*fade(h);
          paint.push(l,y,z0-f0,l,y,z0+f0,h,y,z1+f1,l,y,z0-f0,h,y,z1+f1,h,y,z1-f1);
        }
      }
    };
    // Follow the inside of the guardrails for the final three units.
    const railInset = 0.38;
    const west = WEST_APPROACH_END_X + 3;
    const far = WEST_FAR_TRAIL_START_X - 3;
    const east = EAST_BRIDGE_WEST_X - 3;
    link(WEST_APPROACH_END_X, west, WEST_EXIT_Z, WEST_APPROACH_WIDTH, 0.0565, railInset);
    link(west, WEST_APPROACH_START_X, WEST_EXIT_Z, WEST_APPROACH_WIDTH, 0.0565);
    link(WEST_FAR_TRAIL_END_X, far, WEST_EXIT_Z, WEST_FAR_TRAIL_WIDTH, 0.0565);
    link(far, WEST_FAR_TRAIL_START_X, WEST_EXIT_Z, WEST_FAR_TRAIL_WIDTH, 0.0565, EDGE_INSET, railInset);
    link(EAST_BRIDGE_PATH_WEST_X, east, EAST_BRIDGE_Z, EAST_BRIDGE_PATH_WIDTH, 0.07);
    link(east, EAST_BRIDGE_WEST_X, EAST_BRIDGE_Z, EAST_BRIDGE_PATH_WIDTH, 0.07, EDGE_INSET, railInset);
  }
  return paint;
}
const centreLines = new Float32Array(markings(0));
const edgeLines = new Float32Array([...markings(-1), ...markings(1)]);

// Close the two exposed west corners with a quarter-circle of pavement.
// Its straight edges meet the existing north/south and east/west rectangles.
function RoundedWestCorner({ z, direction }: { z:number; direction:number }) {
  const radius=STREET_WIDTH/2;
  const steps=18;
  const point=(i:number,r:number)=>[-34-r*Math.cos(i*Math.PI/2/steps), z+direction*r*Math.sin(i*Math.PI/2/steps)];
  const asphalt:number[]=[];
  const paint:number[]=[];
  const walk:number[]=[];
  const surface=(out:number[], a:number[],b:number[],c:number[],y:number)=>out.push(a[0],y,a[1],b[0],y,b[1],c[0],y,c[1]);
  const curbs=Array.from({length:steps},(_,i)=>{
    const a=point(i,radius), b=point(i+1,radius);
    surface(asphalt,[-34,z],a,b,.04);
    const wi=point(i,radius+PERIMETER_WALK_INNER),wj=point(i+1,radius+PERIMETER_WALK_INNER);
    const wo=point(i,radius+PERIMETER_WALK_OUTER),wp=point(i+1,radius+PERIMETER_WALK_OUTER);
    surface(walk,wi,wj,wo,.11);surface(walk,wj,wp,wo,.11);
    const p=point(i,radius-EDGE_INSET-.028),q=point(i+1,radius-EDGE_INSET-.028);
    const r=point(i,radius-EDGE_INSET+.028),t=point(i+1,radius-EDGE_INSET+.028);
    surface(paint,p,q,r,.052);surface(paint,q,t,r,.052);
    const c=point(i,radius+.065),d=point(i+1,radius+.065);
    return {x:(c[0]+d[0])/2,z:(c[1]+d[1])/2,length:Math.hypot(d[0]-c[0],d[1]-c[1]),yaw:-Math.atan2(d[1]-c[1],d[0]-c[0])};
  });
  return <group>
    <mesh><bufferGeometry><bufferAttribute attach="attributes-position" args={[new Float32Array(asphalt),3]}/></bufferGeometry><meshStandardMaterial color="#53575a" roughness={.95} flatShading side={DoubleSide}/></mesh>
    <mesh><bufferGeometry><bufferAttribute attach="attributes-position" args={[new Float32Array(paint),3]}/></bufferGeometry><meshBasicMaterial color="#fff3d5" side={DoubleSide}/></mesh>
    <mesh><bufferGeometry><bufferAttribute attach="attributes-position" args={[new Float32Array(walk),3]}/></bufferGeometry><meshStandardMaterial color="#c2bfb5" roughness={.93} side={DoubleSide}/></mesh>
    {curbs.map((c,i)=><mesh key={i} position={[c.x,.0585,c.z]} rotation={[0,c.yaw,0]}><boxGeometry args={[c.length+.005,.117,.13]}/><meshStandardMaterial color="#d3cfc2"/></mesh>)}
  </group>;
}
export default function Roads() {
  return (
    <group>
      <StreetFurniture edges={edges} />
      <TownPromenade />
      <TownPedestrian />
      <ServiceAlleys />
      <RoundedWestCorner z={-195} direction={-1}/>
      <RoundedWestCorner z={39} direction={1}/>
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
      <mesh>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[edgeLines, 3]} />
        </bufferGeometry>
        <meshBasicMaterial color="#fff3d5" polygonOffset polygonOffsetFactor={-1} />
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

