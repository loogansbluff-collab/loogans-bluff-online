"use client";
import { useEffect, useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { CanvasTexture, Group, SRGBColorSpace, Vector3 } from "three";
import { dumpster as bin, type StreetJump } from "@/lib/streetJump";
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
const sides = [-1, 1];
export default function BluffDisposal() {
  const label = useMemo(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 1200;
    canvas.height = 382;
    const c = canvas.getContext("2d")!;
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
    bin.slogan.forEach((line, i) => c.fillText(line, 600, 212 + 103 * i, 1140));
    const map = new CanvasTexture(canvas);
    map.colorSpace = SRGBColorSpace;
    map.anisotropy = 4;
    return map;
  }, []);
  useEffect(() => () => label.dispose(), [label]);
  const { width: w, depth: d, height: h } = bin;
  // Extend the steel body while keeping the wheels, sign and lid at their original sizes.
  const rise = h - 1.04;
  const halfLid = (d - 0.025) / 2;
  const hingeY = h - 0.068;
  const inside = "#091210";
  return (
    <group position={[bin.x, 0, bin.z]} rotation={[0, Math.PI, 0]}>
      {/* Hollow body with a recessed liner and a narrow lip around the opening. */}
      <Block p={[0, 0.21, 0]} s={[w - 0.08, 0.07, d - 0.08]} c={rim} />
      <Block p={[0, 0.25, 0]} s={[w - 0.18, 0.02, d - 0.18]} c={inside} />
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
            p={[0, 0.6, side * (d / 2 - 0.13)]}
            s={[w - 0.24, 0.71, 0.02]}
            c={inside}
          />
          <Block
            p={[side * (w / 2 - 0.13), 0.6, 0]}
            s={[0.02, 0.71, d - 0.28]}
            c={inside}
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
      <mesh position={[0, 0.55 + rise / 2, d / 2 - 0.056]}>
        <planeGeometry args={[1.72, 0.548]} />
        <meshBasicMaterial map={label} toneMapped={false} />
      </mesh>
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
          {/* Local +X opens toward the wall. The clippers stay on the opposite lid. */}
          <group
            position={[(i * w) / 4, hingeY, -halfLid]}
            rotation={[i === 1 ? (-92 * Math.PI) / 180 : 0, 0, 0]}
          >
            <Block
              p={[0, 0, halfLid]}
              s={[w / 2 - 0.022, 0.08, 2 * halfLid]}
              c={rubber}
            />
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
          {sides.map((j) => (
            <group
              key={j}
              position={[i * (w / 2 - 0.23), 0.105, j * (d / 2 - 0.2)]}
            >
              <mesh rotation={[0, Math.PI / 2, 0]}>
                <cylinderGeometry args={[0.105, 0.105, 0.115, 16]} />
                <meshStandardMaterial color={rubber} />
              </mesh>
              <mesh rotation={[0, Math.PI / 2, 0]}>
                <cylinderGeometry args={[0.046, 0.046, 0.121, 12]} />
                <meshStandardMaterial color={metal} />
              </mesh>
            </group>
          ))}
        </group>
      ))}
    </group>
  );
}

export function LidSearch({ jump }: { jump: StreetJump }) {
  const { camera, gl } = useThree();
  const object = useRef<Group>(null);
  const hint = useRef<HTMLDivElement | null>(null);
  const found = useRef(false);
  const offset = useMemo(() => new Vector3(), []);
  const direction = useMemo(() => new Vector3(), []);
  const point = useMemo(
    () =>
      new Vector3(bin.x + 0.62, bin.height + 0.09, bin.z + bin.depth * 0.18),
    [],
  );
  const aimed = () =>
    jump.support === bin &&
    !jump.airborne &&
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
        found.current ||
        !aimed() ||
        useGameStore.getState().testCharacter !== "barry"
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
      found.current = true;
    };
    document.addEventListener("click", search);
    window.addEventListener("loogans-tool-impact", search);
    return () => {
      document.removeEventListener("click", search);
      window.removeEventListener("loogans-tool-impact", search);
      el.remove();
      hint.current = null;
    };
  }, [gl, camera, jump, point, offset, direction]);
  useFrame(() => {
    if (!object.current || !hint.current) return;
    const onTop = jump.support === bin && !jump.airborne;
    object.current.visible = onTop;
    const el = hint.current;
    if (!onTop) {
      if (el.style.display !== "none") el.style.display = "none";
      return;
    }
    const msg = found.current
      ? "Found • A gold comb"
      : !aimed()
        ? "Look down for the clippers"
        : useGameStore.getState().testCharacter === "barry"
          ? "Broken clippers • G or click / tap"
          : "Broken clippers • Switch to Barry (2)";
    if (el.textContent !== msg) el.textContent = msg;
    if (el.style.display === "none") el.style.display = "block";
  });
  return (
    <group
      ref={object}
      visible={false}
      position={point}
      rotation={[0, -0.45, 0]}
    >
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
    </group>
  );
}
