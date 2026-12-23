"use client";
import { nearTrail } from "@/lib/riverTrail";
import { nearRiver, WEST_RIVER_BANK_WIDTH } from "@/lib/westWorld";
import { warnings } from "@/lib/resortPaths";
import { useEffect, useLayoutEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import {
  CanvasTexture,
  Color,
  Vector3,
  CylinderGeometry,
  DodecahedronGeometry,
  InstancedMesh,
  Matrix4,
  PlaneGeometry,
  SRGBColorSpace,
  DoubleSide,
  Group,
} from "three";
import { carts, course, golfHeight, groves, holes, ponds } from "@/lib/golf";
import { captureEntryMouse } from "@/lib/gameMouseLock";
import { useGameStore } from "@/state/gameStore";
import { townData } from "@/data/town";

type Paint = (c: CanvasRenderingContext2D) => void;
function canvasMap(w: number, h: number, paint: Paint) {
  const a = document.createElement("canvas");
  a.width = w;
  a.height = h;
  paint(a.getContext("2d")!);
  const t = new CanvasTexture(a);
  t.colorSpace = SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}
const { west, east, north } = course;
const width = east - west,
  depth = -76 - north;
function grass(c: CanvasRenderingContext2D) {
  c.scale(9, 9);
  c.translate(-west, -north);
  const oval = (
    x: number,
    z: number,
    w: number,
    h: number,
    col: string,
    angle = 0,
  ) => {
    c.beginPath();
    c.ellipse(x, z, w, h, angle, 0, Math.PI * 2);
    c.fillStyle = col;
    c.fill();
  };
  c.fillStyle = "#407341";
  c.fillRect(west, north, width, depth);
  for (let i = 0; i < 950; i++)
    oval(
      west + ((i * 31.13) % width),
      north + ((i * 13.41) % depth),
      3 + 3 * Math.sin(i),
      4,
      "#80ae5611",
      i,
    );
  c.lineCap = "round";
  c.lineJoin = "round";
  // Continuous winding cart paths flank both loops, with shared crossovers.
  for (const offset of [0, 106]) {
    const p = new Path2D();
    p.moveTo(183 + offset, -111);
    for (let z = -112; z >= -331; z--)
      p.lineTo(182 + offset + 1.8 * Math.sin(z * 0.112), z);
    p.quadraticCurveTo(183 + offset, -336, 193 + offset, -336);
    p.lineTo(256 + offset, -336);
    p.quadraticCurveTo(264 + offset, -336, 264 + offset, -329);
    for (let z = -329; z <= -111; z++)
      p.lineTo(263 + offset + 1.5 * Math.sin(z * 0.14), z);
    p.lineTo(183 + offset, -111);
    c.strokeStyle = "#60442e";
    c.lineWidth = 2.6;
    c.stroke(p);
    c.strokeStyle = "#b8a376";
    c.lineWidth = 2.12;
    c.stroke(p);
  }
  c.fillStyle = "#b8a376";
  c.fillRect(260, -112, 31, 2.1);
  c.fillRect(182, -112, 2, 16);
  for (const h of holes) {
    const { tx, tz, x, z, bend, n } = h;
    const horiz = n === 5 || n === 14;
    const path = new Path2D();
    path.moveTo(tx, tz);
    path.quadraticCurveTo(
      (x + tx) / 2 + (horiz ? 0 : bend),
      (tz + z) / 2 + (horiz ? bend * 0.52 : 0),
      x,
      z,
    );
    c.strokeStyle = "#538e41";
    c.lineWidth = 16;
    c.stroke(path);
    c.strokeStyle = "#77ac4f";
    c.lineWidth = 12;
    c.stroke(path);
    c.save();
    c.setLineDash([2.7, 2.7]);
    c.lineCap = "butt";
    c.strokeStyle = "#68a443";
    c.stroke(path);
    c.restore();
    c.fillStyle = "#91c359";
    c.fillRect(tx - 2.4, tz - 1.65, 4.8, 3.3);
    const side = n % 2 ? 1 : -1;
    for (const [dx, dz] of [
      [side * 5, 2],
      [-side * 5, -2.8],
    ]) {
      const bx = x + dx,
        bz = z + dz;
      oval(bx, bz, 2, 3.2, "#425c2b", side * 0.6);
      oval(bx, bz, 1.75, 2.95, "#e8c88d", side * 0.6);
      oval(bx + 0.3, bz + 0.3, 1.28, 2.28, "#f7dca4", side * 0.62);
    }
    oval(x, z, 5, 4.6, "#4f9238");
    oval(x, z, 4.5, 4.12, "#a3cd63");
    oval(x, z, 0.17, 0.17, "#1c321b");
  }
  for (const [x, z, w, d] of ponds) {
    oval(x, z, w + 0.7, d + 0.7, "#c3ab6c");
    oval(x, z, w, d, "#357d84");
    oval(x, z, w - 0.8, d - 0.8, "#328fa6");
    for (let i = 0; i < 13; i++)
      oval(
        x + Math.sin(i * 9) * w * 0.58,
        z + Math.cos(i * 4) * d * 0.7,
        1.15,
        0.085,
        "#a7e8df88",
      );
  }
  oval(223, -101, 8.5, 6.2, "#588e36");
  oval(223, -101, 8, 5.6, "#9dcb5c");
  for (let i = 0; i < 6; i++) {
    c.fillStyle = i % 2 ? "#72a244" : "#639942";
    c.fillRect(244, -105 + 4 * i, 109, 4);
  }
  for (const [x, z] of [
    [266, -94],
    [301, -99],
    [339, -91],
  ]) {
    for (const [r, k] of [
      [4, "#fdf3cb"],
      [3, "#b73935"],
      [2, "#fff6df"],
      [1, "#c34e40"],
    ] as const)
      oval(x, z, r, r, k);
  }
  // Feather grass into the existing field without stacking lawn decals.
  for (const [x, z, dx, dz] of [
    [west, north, 3, 0],
    [east, north, -3, 0],
    [west, north, 0, 3],
    [west, -76, 0, -3],
  ]) {
    const gradient = c.createLinearGradient(x, z, x + dx, z + dz);
    gradient.addColorStop(0, "#314a35");
    gradient.addColorStop(1, "#314a3500");
    c.fillStyle = gradient;
    c.fillRect(west, north, width, depth);
  }
}
function Turf() {
  const ground = useMemo(() => {
    const geo = new PlaneGeometry(width, depth, width, depth)
      .rotateX(-Math.PI / 2)
      .translate((east + west) / 2, 0.025, north + depth / 2);
    const points = geo.attributes.position;
    for (let i = 0; i < points.count; i++)
      points.setY(i, 0.025 + golfHeight(points.getX(i), points.getZ(i)));
    geo.computeVertexNormals();
    return geo;
  }, []);
  const map = useMemo(() => canvasMap(width * 9, depth * 9, grass), []);
  useEffect(
    () => () => {
      ground.dispose();
      map.dispose();
    },
    [map, ground],
  );
  return (
    <mesh geometry={ground}>
      <meshStandardMaterial map={map} roughness={0.97} />
    </mesh>
  );
}

type Solid = [number, number, number, number, number, number, string, number?];
function Batch({
  kind,
  list,
}: {
  kind: "cube" | "pine" | "round" | "pole" | "wheel";
  list: Solid[];
}) {
  const ref = useRef<InstancedMesh>(null);
  useLayoutEffect(() => {
    const batch = ref.current!,
      m = new Matrix4(),
      c = new Color();
    list.forEach(([x, y, z, w, h, d, col, angle = 0], i) => {
      m.makeRotationZ(kind === "wheel" ? Math.PI / 2 : angle);
      m.scale(new Vector3(w, h, d));
      m.setPosition(x, y, z);
      batch.setMatrixAt(i, m);
      batch.setColorAt(i, c.set(col));
    });
    batch.instanceMatrix.needsUpdate = true;
    if (batch.instanceColor) batch.instanceColor.needsUpdate = true;
    batch.computeBoundingSphere();
  }, [kind, list]);
  return (
    <instancedMesh args={[undefined, undefined, list.length]} ref={ref}>
      {kind === "cube" ? (
        <boxGeometry />
      ) : kind === "round" ? (
        <dodecahedronGeometry args={[1]} />
      ) : kind === "pine" ? (
        <coneGeometry args={[1, 1, 7]} />
      ) : (
        <cylinderGeometry args={[1, 1, 1, 12]} />
      )}
      <meshStandardMaterial roughness={0.92} flatShading />
    </instancedMesh>
  );
}
function landscape() {
  const cube: Solid[] = [],
    pine: Solid[] = [],
    round: Solid[] = [],
    pole: Solid[] = [],
    wheel: Solid[] = [];
  let seed = 679;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  function tree(x: number, z: number, h: number, far = false) {
    const y = golfHeight(x, z);
    const color = far
      ? ["#234e43", "#285945", "#30594b", "#3b6659"]
      : ["#25502e", "#2d6135", "#487637", "#366435"];
    const tint = color[Math.floor(rand() * 4)];
    // Consume the usual tint draw before pruning so other trees stay put.
    if (far && x < 0 && (nearRiver(x, z, WEST_RIVER_BANK_WIDTH + h * 0.34 + 2) || nearTrail(x,z,h*.34+4))) return;
    if (!far) pole.push([x, y + h * 0.22, z, 0.21, h * 0.44, 0.21, "#65432d"]);
    if (!far && rand() < 0.37) {
      round.push(
        [x, y + h * 0.65, z, h * 0.38, h * 0.37, h * 0.35, tint],
        [x + 0.5, y + h * 0.82, z, h * 0.3, h * 0.28, h * 0.31, "#58913c"],
      );
    } else {
      pine.push(
        [
          x,
          y + h * (far ? 0.35 : 0.47),
          z,
          h * 0.34,
          h * (far ? 0.86 : 0.62),
          h * 0.34,
          tint,
        ],
        [x, y + h * 0.72, z, h * 0.25, h * 0.66, h * 0.25, tint],
      );
    }
  }
  // The outer rows sit beyond the walk limit so the skyline stays wooded.
  for (let row = 0; row < 3; row++) {
    for (let x = -197; x < 422; x += 4 + rand() * 3) {
      tree(x, -361 - row * 8 - rand() * 5, 10 + rand() * 10 + row * 4, true);
      if (x > 150)
        tree(x, 204 + row * 8 + rand() * 5, 10 + rand() * 9 + row * 4, true);
    }
    for (let z = -360; z < 210; z += 4 + rand() * 3)
      tree(405 + row * 8 + rand() * 5, z, 10 + rand() * 11 + row * 4, true);
  }
  groves.forEach(([x, z]) => tree(x, z, 5 + rand() * 5));
  // Keep the first line of trees outside the free-roaming grounds.
  for (let x = 164; x < 402; x += 4) {
    tree(x, -351 - rand() * 3, 7 + rand() * 6);
    if (x > 179) tree(x, -75 + rand() * 2, 5 + rand() * 4);
  }
  for (let z = -348; z < -78; z += 4) {
    tree(396 + rand() * 3, z, 7 + rand() * 5);
    if (z < -110) tree(163 - rand() * 2, z, 6 + rand() * 5);
  }
  for (const { tx, tz, x, z, n } of holes) {
    const y = golfHeight(x, z) + 0.03;
    pole.push([x, y + 1.68, z, 0.047, 3.36, 0.047, "#ffffff"]);
    for (const s of [-1, 1])
      round.push([
        tx + s * 1.7,
        golfHeight(tx, tz) + 0.16,
        tz,
        0.2,
        0.16,
        0.2,
        s < 0 ? "#f4f5ef" : "#327ddb",
      ]);
    cube.push([
      tx - 2.8,
      golfHeight(tx, tz) + 0.47,
      tz,
      0.12,
      0.95,
      0.12,
      "#774d28",
    ]);
  }
  for (const [x, z] of [
    [220, -102],
    [225, -99],
    [227, -103],
  ]) {
    pole.push([x, 0.64, z, 0.037, 1.25, 0.037, "#ffffff"]);
    cube.push([x + 0.18, 1.12, z, 0.39, 0.24, 0.035, "#eb4338"]);
  }
  for (let i = 0; i < 5; i++) {
    const z = -103 + i * 5;
    cube.push(
      [243, 0.081, z, 3, 0.11, 3.7, "#155840"],
      [243, 0.25, z - 2, 3, 0.45, 0.11, "#e7d8ab"],
    );
    round.push([243.5, 0.22, z, 0.09, 0.09, 0.09, "#ffffff"]);
  }
  // Timber golf shop with a covered porch, display windows and bags.
  const C = 195.5,
    Z = -104,
    trim = "#ffe9be",
    wood = "#854833",
    roof = "#204b40";
  cube.push(
    [C, 2.1, Z, 18, 4.2, 8, wood],
    [C, 0.17, Z + 0.65, 19, 0.32, 9.6, "#a78c67"],
    [C, 4.26, Z + 0.5, 20, 0.32, 11, trim],
    [C, 4.53, Z + 0.5, 20.5, 0.32, 11.5, roof],
  );
  for (let i = 0; i < 9; i++)
    cube.push([
      C,
      4.8 + i * 0.23,
      Z,
      19.9 - i * 0.8,
      0.25,
      10.4 - i * 1.1,
      roof,
    ]);
  for (const dx of [-8.4, -2, 2, 8.4]) {
    cube.push(
      [C + dx, 2.15, -98.5, 0.34, 4, 0.34, trim],
      [C + dx, 0.61, -98.5, 0.55, 1, 0.55, "#604639"],
    );
  }
  for (const side of [-1, 1]) {
    cube.push(
      [C + side * 0.72, 1.86, -99.96, 1.38, 3, 0.12, roof],
      [C + side * 0.72, 2.1, -99.87, 1.13, 2, 0.09, "#86b4ba"],
    );
    for (let j = 0; j < 4; j++)
      cube.push([
        C + side * (2.9 + j * 1.43),
        2.05,
        -99.94,
        1.31,
        2.22,
        0.15,
        "#8ebdbe",
      ]);
    for (const z of [-102, -104, -106])
      cube.push([C + side * 9.02, 2.05, z, 0.1, 2, 1.74, "#7ea3af"]);
    pole.push([
      C + side * 2.7,
      1,
      -98.55,
      0.32,
      1.32,
      0.32,
      side === 1 ? "#b8392b" : "#244772",
    ]);
    for (let i = 0; i < 4; i++) {
      const x = C + side * 2.7 + i * 0.12 - 0.18;
      pole.push([x, 1.73, -98.55, 0.024, 1.24 + i * 0.15, 0.024, "#dfe5ed"]);
      cube.push([x, 2.35 + i * 0.075, -98.55, 0.11, 0.099, 0.22, "#333934"]);
    }
  }
  for (const [i, [x, z]] of carts.entries()) {
    const body = i % 2 ? "#e5d4aa" : "#9c3227";
    cube.push(
      [x, 0.46, z, 1.75, 0.28, 2.68, "#252b32"],
      [x, 0.8, z + 0.94, 1.88, 0.51, 0.85, body],
      [x, 0.8, z - 0.96, 1.88, 0.51, 0.83, body],
      [x, 0.9, z - 0.34, 1.55, 0.23, 0.7, trim],
      [x, 1.24, z - 0.66, 1.55, 0.65, 0.16, trim],
      [x, 2.14, z, 2, 0.16, 2.75, trim],
      [x, 2.04, z, 1.97, 0.08, 2.7, roof],
      [x - 0.4, 1.22, z + 0.5, 0.48, 0.085, 0.24, "#151e22"],
    );
    for (const s of [-1, 1]) {
      cube.push([x + s * 0.51, 0.85, z + 1.38, 0.39, 0.2, 0.045, "#fff9bd"]);
      for (const end of [-1, 1]) {
        cube.push([
          x + s * 0.79,
          1.48,
          z + end * 0.92,
          0.065,
          1.13,
          0.065,
          "#263435",
        ]);
        wheel.push(
          [x + s * 0.87, 0.365, z + end * 0.89, 0.35, 0.29, 0.35, "#131d20"],
          [x + s * 1.02, 0.365, z + end * 0.89, 0.175, 0.04, 0.175, "#becac9"],
        );
      }
    }
  }
  // Frame the bend beyond the walking limit without closing the channel.
  for (let z = -392; z >= -475; z -= 8) {
    for (let x = -246; x < 12; x += 7) {
      tree(x + rand() * 4, z - rand() * 4, 6 + rand() * 10, true);
    }
  }
  // Distant evergreen silhouettes hide the far shore and the end of the bend.
  for (let x = -575; x <= 20; x += 7)
    tree(x, -541 - 18 * Math.sin(x * .043) - rand() * 6, 12 + rand() * 15, true);
  for (let z = -542; z <= 192; z += 7)
    tree(-375 - rand() * 19, z, 8 + rand() * 13, true);
  // Southern woodland starts behind the existing landing park. Reuse the
  // distant casino/golf pine batch, so hundreds of trees cost only one draw.
  for (let z=56; z<=192; z+=8) {
    for (let x=-76; x<=225; x+=7) {
      const px=x+rand()*3, pz=z+rand()*4, h=6+rand()*8;
      if (nearRiver(px,pz,WEST_RIVER_BANK_WIDTH+3+h*.34) || nearTrail(px,pz,3+h*.34)) continue;
      tree(px,pz,h,true);
    }
  }
  // More varied bankside woodland between town and the south river trail.
  for (let z=-189;z<56;z+=8) {
    for (let x=-72;x<-42;x+=8) {
      const px=x+rand()*3,pz=z+rand()*3,h=4+rand()*5;
      if(Math.abs(pz+51)<9 || nearTrail(px,pz,3+h*.34) || nearRiver(px,pz,WEST_RIVER_BANK_WIDTH+2+h*.34))continue;
      tree(px,pz,h,true);
    }
  }
  return { cube, pine, round, pole, wheel };
}

type Place = [number, number, number];
function Board({
  at,
  yaw = 0,
  w,
  h,
  lines,
}: {
  at: Place;
  yaw?: number;
  w: number;
  h: number;
  lines: string[];
}) {
  const label = lines.join("\n");
  const map = useMemo(
    () =>
      canvasMap(1024, 320, (c) => {
        c.fillStyle = "#123e34";
        c.fillRect(0, 0, 1024, 320);
        c.strokeStyle = "#f0c976";
        c.lineWidth = 9;
        c.strokeRect(10, 10, 1004, 300);
        c.textAlign = "center";
        c.textBaseline = "middle";
        const text = label.split("\n");
        text.forEach((line, i) => {
          c.fillStyle = i ? "#ffdb86" : "#fffae4";
          c.font = i ? "bold 68px sans-serif" : "bold 102px Georgia,serif";
          c.fillText(line, 512, text.length === 1 ? 160 : 100 + i * 120, 970);
        });
      }),
    [label],
  );
  useEffect(() => () => map.dispose(), [map]);
  return (
    <group position={at} rotation={[0, yaw, 0]}>
      <mesh>
        <boxGeometry args={[w, 0.99 * h, 0.12]} />
        <meshStandardMaterial color="#684226" />
      </mesh>
      <mesh position={[0, 0, 0.07]}>
        <planeGeometry args={[w, h]} />
        <meshBasicMaterial map={map} toneMapped={false} />
      </mesh>
    </group>
  );
}

function Pins() {
  const flags = useRef<Group>(null);
  const atlas = useMemo(
    () =>
      canvasMap(1536, 768, (c) => {
        for (const { n } of holes) {
          const x = ((n - 1) % 6) * 256,
            y = Math.floor((n - 1) / 6) * 256;
          c.fillStyle = n <= 9 ? "#cd2936" : "#2255a1";
          c.fillRect(x, y, 256, 256);
          c.fillStyle = "white";
          c.font = "bold 158px sans-serif";
          c.textAlign = "center";
          c.fillText(String(n), x + 128, y + 185);
        }
      }),
    [],
  );
  const boards = useMemo(
    () =>
      holes.map(({ n }) => {
        const g = new PlaneGeometry(1.14, 0.76, 6, 1).translate(0.57, 0, 0),
          uv = g.attributes.uv;
        for (let i = 0; i < uv.count; i++)
          uv.setXY(
            i,
            (((n - 1) % 6) + 0.02 + uv.getX(i) * 0.96) / 6,
            1 - (Math.floor((n - 1) / 6) + 0.98 - uv.getY(i) * 0.96) / 3,
          );
        return g;
      }),
    [],
  );
  useEffect(
    () => () => {
      atlas.dispose();
      boards.forEach((g) => g.dispose());
    },
    [atlas, boards],
  );
  useFrame(({ clock }) => {
    if (!flags.current?.visible) return;
    const time = clock.elapsedTime;
    boards.forEach((g, j) => {
      const p = g.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const x = p.getX(i);
        p.setZ(i, x * 0.115 * Math.sin(time * 3.1 - x * 6 + j));
      }
      p.needsUpdate = true;
    });
  });
  return (
    <group ref={flags}>
      {holes.map(({ n, x, z, tx, tz }, i) => {
        const angle = Math.atan2(tx - x, tz - z);
        return (
          <group key={n}>
            <mesh
              geometry={boards[i]}
              position={[x, golfHeight(x, z) + 2.99, z]}
              rotation={[0, angle, 0]}
            >
              <meshBasicMaterial
                map={atlas}
                side={DoubleSide}
                toneMapped={false}
              />
            </mesh>
            <mesh
              position={[tx - 2.8, golfHeight(tx, tz) + 0.96, tz]}
              rotation={[0, angle, 0]}
            >
              <primitive object={boards[i]} attach="geometry" />
              <meshBasicMaterial
                map={atlas}
                side={DoubleSide}
                toneMapped={false}
              />
            </mesh>
          </group>
        );
      })}
    </group>
  );
}

export default function GolfCourse() {
  const parts = useMemo(landscape, []);
  const aerial = useGameStore((s) => s.mode === "aerial");
  return (
    <>
      {/* Extend only north and east. The existing west bank and town stay intact. */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[315, 0, -76]}>
        <planeGeometry args={[234, 620]} />
        <meshStandardMaterial color="#314a35" />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, -292]}>
        <planeGeometry args={[396, 188]} />
        <meshStandardMaterial color="#314a35" />
      </mesh>
      <Turf />
      <mesh position={[196.75, 0.055, -91.5]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[52.5, 5]} />
        <meshStandardMaterial color="#5a4030" roughness={0.95} />
      </mesh>
      {(Object.keys(parts) as (keyof typeof parts)[]).map((k) => (
        <Batch key={k} kind={k} list={parts[k]} />
      ))}
      <Pins />
      {warnings.map(([x, z, yaw, title, line], i) => (
        <group
          key={title}
          position={[x, golfHeight(x, z), z]}
          rotation={[0, yaw, 0]}
        >
          <mesh position={[0, 0.69, 0]}>
            <boxGeometry args={[0.14, 1.4, 0.14]} />
            <meshStandardMaterial color="#85532d" />
          </mesh>
          <Board
            at={[0, 1.58, 0]}
            w={i < 2 ? 2.7 : 4}
            h={i < 2 ? 0.92 : 1.3}
            lines={[title, line]}
          />
        </group>
      ))}
      <Board
        at={[195.5, 4.7, -97.61]}
        w={11.5}
        h={2.35}
        lines={["BUTTINSKI'S", "GOLF CLUB  •  CART RENTALS"]}
      />
      <Board at={[195.5, 3.55, -99.78]} w={3.8} h={0.76} lines={["PRO SHOP"]} />
      <Board
        at={[189, 2.1, -108.12]}
        yaw={Math.PI}
        w={3.3}
        h={1.04}
        lines={["COURSE RULES", "Play it where you lied."]}
      />
      <Board
        at={[186.38, 2.36, -104]}
        yaw={-Math.PI / 2}
        w={6.1}
        h={1.55}
        lines={["BUTTINSKI'S", "18 HOLES  •  GOLF CLUB"]}
      />
      <Board
        at={[195.5, 2.14, -108.12]}
        yaw={Math.PI}
        w={7.5}
        h={1.85}
        lines={["BACK NINE    ←", "→    FRONT NINE"]}
      />
      <Board
        at={[175, 2.04, -96.37]}
        yaw={-0.76}
        w={5}
        h={1.64}
        lines={["GOLF CLUB  →", "No refunds for lost balls."]}
      />
      {[-1, 1].map((s) => (
        <mesh key={s} position={[175 + s * 1.22, 1, -96.37 + s * 1.16]}>
          <boxGeometry args={[0.16, 2, 0.16]} />
          <meshStandardMaterial color="#805133" />
        </mesh>
      ))}
      <Board
        at={[241, 1.9, -104.7]}
        yaw={-1.16}
        w={4.3}
        h={1.1}
        lines={["DRIVING RANGE", "No vehicles allowed."]}
      />
      <mesh position={[241, 1, -104.7]}>
        <boxGeometry args={[0.16, 2, 0.16]} />
        <meshStandardMaterial color="#805133" />
      </mesh>
      {aerial && (
        <mesh
          position={[195.5, 3, -104]}
          onClick={(e) => {
            if (e.delta > 5 || e.button !== 0) return;
            e.stopPropagation();
            captureEntryMouse(e.nativeEvent);
            useGameStore.setState({
              streetEntry: [195.5, townData.streetSpawn[1], -89],
              streetEntryYaw: 0,
              selectedId: null,
              mode: "street",
            });
          }}
        >
          <boxGeometry args={[19, 7, 10]} />
          <meshBasicMaterial transparent opacity={0} depthWrite={false} />
        </mesh>
      )}
    </>
  );
}

