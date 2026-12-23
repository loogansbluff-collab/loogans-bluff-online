"use client";
import { useEffect, useLayoutEffect, useMemo, useState, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import {
  CanvasTexture,
  Matrix4,
  InstancedMesh,
  PlaneGeometry,
  Group,
  Mesh,
  MeshStandardMaterial,
  SRGBColorSpace,
  Vector3,
} from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { Salvage } from "./Salvage";
import { dumpsters, type Platform, type StreetJump } from "@/lib/streetJump";
import { useGameStore } from "@/state/gameStore";
type XYZ = [number, number, number];
const green = "#218c45",
  rim = "#125a33",
  rubber = "#1b2228",
  metal = "#9baab1";
function Block({ p, s, c }: { p: XYZ; s: XYZ; c: string }) {
  return (
    <mesh position={p}>
      <boxGeometry args={s} />
      <meshStandardMaterial color={c} roughness={0.72} />
    </mesh>
  );
}
const floorY = 0.26;
const sides = [-1, 1];
// Bake wear into the steel itself so rust and scratches need no overlay meshes.
function steelMap(width: number, height: number, floor = false) {
  const canvas = document.createElement("canvas");
  const w = (canvas.width = Math.round(width * 384));
  const h = (canvas.height = Math.round(height * 384));
  const c = canvas.getContext("2d")!;
  let seed = w * h;
  const random = () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  const wash = c.createLinearGradient(0, 0, 0, h);
  wash.addColorStop(0, floor ? "#737e84" : "#aab5bb");
  wash.addColorStop(0.24, floor ? "#939da2" : "#d3d9db");
  wash.addColorStop(1, floor ? "#838e94" : "#949fa4");
  c.fillStyle = wash;
  c.fillRect(0, 0, w, h);
  for (let i = 0; i < (w * h) / 28; i++) {
    c.fillStyle = random() < 0.5 ? "#26373e0b" : "#ffffff17";
    c.fillRect(random() * w, random() * h, 2 + random() * 48, 1);
  }
  for (const edge of [0, w]) {
    const shade = c.createLinearGradient(edge, 0, edge ? w - 46 : 46, 0);
    shade.addColorStop(0, "#352c2699");
    shade.addColorStop(1, "#352c2600");
    c.fillStyle = shade;
    c.fillRect(0, 0, w, h);
  }
  for (let i = 0; i < 2200; i++) {
    const x = random() ** 3 * 84;
    const y = random() ** 2 * 105;
    c.fillStyle = ["#66321daf", "#ad5426a3", "#d38a435c"][i % 3];
    c.fillRect(
      i & 1 ? x : w - x,
      i & 2 ? y : h - y,
      random() * 5,
      random() * (i % 19 ? 4 : 22),
    );
  }
  if (!floor) {
    for (const x of [18, w - 18]) {
      for (const y of [22, h / 2, h - 22]) {
        for (const [offset, color] of [
          [2, "#525353"],
          [0, "#b5babc"],
          [-2, "#e1e5e6"],
        ] as const) {
          c.fillStyle = color;
          c.beginPath();
          c.arc(x, y + offset, offset < 0 ? 2 : 5, 0, Math.PI * 2);
          c.fill();
        }
      }
    }
  }
  const map = new CanvasTexture(canvas);
  map.colorSpace = SRGBColorSpace;
  map.anisotropy = 4;
  return map;
}

function SteelLiner() {
  const width = bin.width - 0.28;
  const depth = bin.depth - 0.28;
  const base = floorY;
  const height = bin.height - 0.186 - base;
  const maps = useMemo(
    () => [
      steelMap(width, height),
      steelMap(depth, height),
      steelMap(width, depth, true),
    ],
    [width, depth, height],
  );
  useEffect(() => () => maps.forEach((map) => map.dispose()), [maps]);

  // Single inward-facing surfaces meet at the rim, clear of the outer shell.
  return (
    <group position={[0, base, 0]}>
      <mesh rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[width, depth]} />
        <meshBasicMaterial map={maps[2]} toneMapped={false} />
      </mesh>
      {sides.map((side) => (
        <group key={side}>
          <mesh
            position={[0, height / 2, (side * depth) / 2]}
            rotation={[0, side > 0 ? Math.PI : 0, 0]}
          >
            <planeGeometry args={[width, height]} />
            <meshBasicMaterial map={maps[0]} toneMapped={false} />
          </mesh>
          <mesh
            position={[(side * width) / 2, height / 2, 0]}
            rotation={[0, (-side * Math.PI) / 2, 0]}
          >
            <planeGeometry args={[depth, height]} />
            <meshBasicMaterial
              map={maps[1]}
              color="#dae0e3"
              toneMapped={false}
            />
          </mesh>
        </group>
      ))}
    </group>
  );
}

const bin = dumpsters[0]; // Shared dimensions for the template.
function signs() {
  const canvas = document.createElement("canvas");
  const cols = 5,
    rows = Math.ceil(dumpsters.length / cols);
  const w = 640,
    h = 204;
  canvas.width = cols * w;
  canvas.height = rows * h;
  const c = canvas.getContext("2d")!;
  const planes = dumpsters.map((item, i) => {
    const x = i % cols,
      y = Math.floor(i / cols);
    c.save();
    c.translate(x * w, y * h);
    c.scale(w / 1200, h / 382);
    c.fillStyle = "#fffae6";
    c.fillRect(0, 0, 1200, 382);
    c.fillStyle = "#103e2c";
    c.fillRect(10, 10, 1180, 144);
    c.fillStyle = "#ffffff";
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.font = "900 127px sans-serif";
    c.fillText("BLUFF DISPOSAL", 600, 87, 1110);
    c.fillStyle = "#142b24";
    c.font = "bold 94px sans-serif";
    item.slogan.forEach((line, j) =>
      c.fillText(line, 600, 212 + 103 * j, 1140),
    );
    c.restore();
    const plane = new PlaneGeometry(1.72, 0.548);
    const uv = plane.attributes.uv;
    for (let j = 0; j < uv.count; j++) {
      uv.setXY(
        j,
        (x + 0.005 + uv.getX(j) * 0.99) / cols,
        1 - (y + 0.01 + (1 - uv.getY(j)) * 0.98) / rows,
      );
    }
    return plane
      .translate(0, 0.55 + (item.height - 1.04) / 2, item.depth / 2 - 0.056)
      .rotateY(item.yaw)
      .translate(item.x, 0, item.z);
  });
  const map = new CanvasTexture(canvas);
  map.colorSpace = SRGBColorSpace;
  map.anisotropy = 4;
  const geometry = mergeGeometries(planes);
  planes.forEach((p) => p.dispose());
  return { geometry, map };
}

export default function BluffDisposal() {
  const aerial = useGameStore((state) => state.mode === "aerial");
  const label = useMemo(signs, []);
  const template = useRef<Group>(null);
  const copies = useRef<Group>(null);
  const closeDetails = useRef<Group>(null);
  useEffect(
    () => () => {
      label.map.dispose();
      label.geometry.dispose();
    },
    [label],
  );
  useLayoutEffect(() => {
    const source = template.current!,
      scene = copies.current!;
    source.updateMatrixWorld(true);
    const transforms = dumpsters.map((b) =>
      new Matrix4().makeRotationY(b.yaw).setPosition(b.x, 0, b.z),
    );
    const instances: InstancedMesh[] = [];
    source.traverse((part) => {
      if (!(part instanceof Mesh)) return;
      const batch = new InstancedMesh(
        part.geometry,
        part.material,
        dumpsters.length,
      );
      const matrix = new Matrix4();
      transforms.forEach((placement, i) =>
        batch.setMatrixAt(
          i,
          matrix.multiplyMatrices(placement, part.matrixWorld),
        ),
      );
      instances.push(batch);
      // Keep the same instances across mode changes. Thin metal edges and
      // lid ribs shimmer when they occupy less than a pixel in flyover.
      const parent = part.parent?.name === "walk-detail" ? closeDetails.current! : scene;
      parent.add(batch);
    });
    return () => {
      instances.forEach((batch) => {
        batch.removeFromParent();
        batch.dispose();
      });
    };
  }, []);
  return (
    <>
      <group visible={false} ref={template}>
        <BinBody />
      </group>
      <group ref={copies} />
      <group ref={closeDetails} visible={!aerial} />
      <mesh geometry={label.geometry}>
        <meshBasicMaterial map={label.map} toneMapped={false}
          polygonOffset={aerial} polygonOffsetFactor={0} polygonOffsetUnits={-2} />
      </mesh>
    </>
  );
}

function BinBody() {
  const { width: w, depth: d, height: h } = bin;
  // Extend the steel body while keeping the wheels, sign and lid at their original sizes.
  const rise = h - 1.04;
  const halfLid = (d - 0.025) / 2;
  const hingeY = h - 0.068;
  return (
    <group>
      {/* Hollow body with a recessed liner and a narrow lip around the opening. */}
      <Block p={[0, 0.21, 0]} s={[w - 0.08, 0.07, d - 0.08]} c={rim} />
      <SteelLiner />
      {sides.map((side) => (
        <group key={side}>
          <Block
            p={[0, 0.54 + rise / 2, side * (d / 2 - 0.09)]}
            s={[w - 0.12, 0.73 + rise, 0.06]}
            c={green}
          />
          <Block
            p={[side * (w / 2 - 0.09), 0.54 + rise / 2, 0]}
            s={[0.06, 0.73 + rise, d - 0.24]}
            c={green}
          />
          <Block
            p={[0, hingeY - 0.079, side * (d / 2 - 0.07)]}
            s={[w, 0.078, 0.14]}
            c={rim}
          />
          <Block
            p={[side * (w / 2 - 0.07), hingeY - 0.079, 0]}
            s={[0.14, 0.078, d - 0.28]}
            c={rim}
          />
        </group>
      ))}
      <Block p={[0, hingeY - 0.079, 0]} s={[0.07, 0.078, d - 0.28]} c={rim} />
      {sides.map((i) => (
        <group key={i}>
          <Block
            p={[i * (w / 2 - 0.21), 0.54 + rise / 2, d / 2 - 0.05]}
            s={[0.09, 0.61 + rise, 0.052]}
            c={rim}
          />
          <Block
            p={[i * (w / 2 - 0.04), 0.61 + rise / 2, 0]}
            s={[0.15, 0.22, d - 0.16]}
            c={metal}
          />
          <Block
            p={[i * (w / 2 - 0.04), 0.61 + rise / 2, d / 2 - 0.077]}
            s={[0.106, 0.15, 0.014]}
            c={rubber}
          />
          {/* Local +X opens toward the wall. The opposite lid is the landing platform. */}
          <group
            position={[(i * w) / 4, hingeY, -halfLid]}
            rotation={[i === 1 ? (-92 * Math.PI) / 180 : 0, 0, 0]}
          >
            <Block
              p={[0, 0, halfLid]}
              s={[w / 2 - 0.022, 0.08, 2 * halfLid]}
              c={rubber}
            />
            <group name="walk-detail">
              {[-2, -1, 0, 1, 2].map((n) => (
                <Block
                  key={n}
                  p={[n * 0.219, 0.054, halfLid]}
                  s={[0.064, 0.028, d - 0.25]}
                  c="#343c41"
                />
              ))}
              {i === 1 &&
                [-1, 0, 1].map((n) => (
                  <Block
                    key={n}
                    p={[n * 0.33, -0.053, halfLid]}
                    s={[0.066, 0.026, d - 0.29]}
                    c="#303941"
                  />
                ))}
              <mesh rotation={[0, 0, Math.PI / 2]}>
                <cylinderGeometry args={[0.058, 0.058, w / 2 - 0.06, 16]} />
                <meshStandardMaterial color={metal} />
              </mesh>
            </group>
          </group>
          {sides.map((j) => (
            <group
              key={j}
              position={[i * (w / 2 - 0.23), 0.105, j * (d / 2 - 0.2)]}
            >
              <mesh rotation={[0, Math.PI / 2, 0]}>
                <cylinderGeometry args={[0.105, 0.105, 0.115, 16]} />
                <meshStandardMaterial color={rubber} />
              </mesh>
              <group name="walk-detail">
                <mesh rotation={[0, Math.PI / 2, 0]}>
                  <cylinderGeometry args={[0.046, 0.046, 0.121, 12]} />
                  <meshStandardMaterial color={metal} />
                </mesh>
              </group>
            </group>
          ))}
        </group>
      ))}
    </group>
  );
}

export function DumpsterSearch({ jump }: { jump: StreetJump }) {
  const [active, setActive] = useState<Platform | null>(null);
  const found = useRef(new Set<string>());
  useFrame(() => {
    if (active !== jump.active) setActive(jump.active);
  });
  return active ? (
    <InsideSearch
      key={active.id}
      jump={jump}
      item={active}
      found={found.current}
    />
  ) : null;
}

function InsideSearch({
  jump,
  item,
  found,
}: {
  jump: StreetJump;
  item: Platform;
  found: Set<string>;
}) {
  const { camera, gl } = useThree();
  const object = useRef<Group>(null);
  const hint = useRef<HTMLDivElement | null>(null);

  const offset = useMemo(() => new Vector3(), []);
  const direction = useMemo(() => new Vector3(), []);
  const point = useMemo(
    () =>
      new Vector3(
        item.x - (item.nz * item.width) / 5,
        floorY + 0.08,
        item.z + (item.nx * item.width) / 5,
      ),
    [item],
  );
  const wasInside = useRef(false);
  const highlighted = useRef(false);
  const aimed = () =>
    jump.inside &&
    camera
      .getWorldDirection(direction)
      .dot(offset.copy(point).sub(camera.position).normalize()) > 0.956;
  useEffect(() => {
    const el = document.createElement("div");
    el.style.cssText =
      "position:absolute;left:50%;top:23%;transform:translateX(-50%);background:#10232ef2;border:1px solid #ffc765;color:white;font:bold 15px sans-serif;text-align:center;padding:9px 16px;border-radius:8px;pointer-events:none;z-index:5;display:none";
    gl.domElement.parentElement?.appendChild(el);
    hint.current = el;
    const search = (event: Event) => {
      if (
        found.has(item.id) ||
        !aimed() ||
        useGameStore.getState().testCharacter !== item.character
      )
        return;
      if (
        event.type === "click" &&
        event.target !== gl.domElement &&
        event.target !== document.pointerLockElement
      )
        return;
      if (
        event.type === "loogans-tool-impact" &&
        (event as CustomEvent).detail?.side !== 1
      )
        return;
      found.add(item.id);
    };
    document.addEventListener("click", search);
    window.addEventListener("loogans-tool-impact", search);
    return () => {
      document.removeEventListener("click", search);
      window.removeEventListener("loogans-tool-impact", search);
      el.remove();
      hint.current = null;
    };
  }, [gl, camera, jump, point, offset, direction, item, found]);
  useFrame(() => {
    if (!object.current || !hint.current) return;
    // StreetControls has already moved the camera this frame. Aim once,
    // leaving mouse and touch look free until the next landing.
    if (jump.inside && !wasInside.current) camera.lookAt(point);
    wasInside.current = jump.inside;
    object.current.visible = jump.inside;
    const el = hint.current;
    if (!jump.inside) {
      if (el.style.display !== "none") el.style.display = "none";
      return;
    }
    const targeted = !found.has(item.id) && aimed();
    if (highlighted.current !== targeted) {
      highlighted.current = targeted;
      object.current.traverse((part) => {
        if (
          part instanceof Mesh &&
          part.material instanceof MeshStandardMaterial
        ) {
          part.material.emissive.setHex(targeted ? 0x553000 : 0);
        }
      });
    }
    if (!found.has(item.id)) return;
    const msg = `Found • ${item.reward}`;
    if (el.textContent !== msg) el.textContent = msg;
    if (el.style.display === "none") el.style.display = "block";
  });
  return (
    <group
      ref={object}
      visible={false}
      position={point}
      rotation={[0, item.yaw - Math.PI - 0.75, 0]}
    >
      {item.model !== "clip" ? (
        <Salvage item={item} />
      ) : (
        <>
          <Block p={[0, 0, 0]} s={[0.231, 0.16, 0.52]} c="#c33830" />
          <Block p={[0, 0.09, 0.04]} s={[0.173, 0.025, 0.338]} c={rubber} />
          <Block p={[0, 0.112, 0.1]} s={[0.072, 0.025, 0.096]} c={metal} />
          <Block p={[0, 0, -0.263]} s={[0.289, 0.125, 0.108]} c={metal} />
          {Array.from({ length: 10 }, (_, i) => (
            <Block
              key={i}
              p={[(i - 4.5) * 0.028, 0.025, -0.34]}
              s={[0.019, 0.04, 0.064]}
              c="#efeee0"
            />
          ))}
        </>
      )}
    </group>
  );
}
