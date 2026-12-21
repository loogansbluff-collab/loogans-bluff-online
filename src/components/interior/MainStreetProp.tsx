"use client";
import type { Vec3 } from "@/data/town";
import { useRef, useEffect, useMemo } from "react";
import { useFrame } from "@react-three/fiber";
import { Group, Mesh, MeshStandardMaterial } from "three";
import type { ShopItem } from "./mainStreetItems";

const metal = "#b3c6cf",
  dark = "#182434",
  gold = "#ffbc45",
  red = "#ce3433",
  wood = "#984820",
  light = "#e8a85d",
  blue = "#237ea8",
  cream = "#fff3cd",
  half = Math.PI / 2;
const sides = [-1, 1];
function repeat(n: number, draw: (i: number) => React.ReactNode) {
  return Array.from({ length: n }, (_, i) => <group key={i}>{draw(i)}</group>);
}
function box(
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
  c: string,
  r = 0,
) {
  return (
    <mesh position={[x, y, z]} rotation={[0, 0, r]}>
      <boxGeometry args={[w, h, d]} />
      <meshStandardMaterial color={c} />
    </mesh>
  );
}
function drum(
  x: number,
  y: number,
  z: number,
  t: number,
  b: number,
  h: number,
  c: string,
  axis = "y",
) {
  return (
    <mesh
      position={[x, y, z]}
      rotation={[axis === "z" ? half : 0, 0, axis === "x" ? half : 0]}
    >
      <cylinderGeometry args={[t, b, h, 28]} />
      <meshStandardMaterial
        color={c}
        metalness={c === metal ? 0.55 : 0.08}
        roughness={0.55}
      />
    </mesh>
  );
}
function oval(
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
  c: string,
  r = 0,
) {
  return (
    <mesh position={[x, y, z]} scale={[w, h, d]} rotation={[0, 0, r]}>
      <sphereGeometry args={[1, 14, 9]} />
      <meshStandardMaterial color={c} />
    </mesh>
  );
}
function arc(p: Vec3, r: number, t: number, c: string, angle = Math.PI) {
  return (
    <mesh position={p}>
      <torusGeometry args={[r, t, 8, 32, angle]} />
      <meshStandardMaterial color={c} />
    </mesh>
  );
}
function pile(y: number, r: number, c: string, ice = false) {
  return repeat(19, (i) => {
    const a = i * 2.4,
      d = r * Math.sqrt(i / 19),
      x = d * Math.cos(a),
      z = d * Math.sin(a),
      h = y + 0.1 * (1 - d / r);
    return ice
      ? box(x, h, z, 0.135, 0.14, 0.135, i % 2 ? cream : c, a)
      : oval(x, h, z, 0.077, 0.049, 0.043, i % 3 ? c : light, a);
  });
}
function model(kind: string) {
  switch (kind) {
    case "toolbox":
      return (
        <>
          {box(0, 0.2, 0, 0.97, 0.4, 0.54, red)}
          {box(0, 0.43, 0, 1, 0.12, 0.56, dark)}
          {box(0, 0.58, 0, 0.42, 0.07, 0.09, metal)}
          {sides.map((s) => (
            <group key={s}>
              {box(s * 0.18, 0.53, 0, 0.06, 0.13, 0.08, metal)}
              {box(s * 0.32, 0.36, 0.287, 0.1, 0.17, 0.04, gold)}
              {box(
                s * 0.08,
                0.2,
                0.283,
                0.15,
                0.05,
                0.02,
                s < 0 ? cream : blue,
                -0.45,
              )}
            </group>
          ))}
        </>
      );
    case "dryer":
      return (
        <>
          {drum(0, 0.045, 0, 0.26, 0.28, 0.09, dark)}
          {box(0, 0.32, 0, 0.15, 0.55, 0.16, red, -0.18)}
          {oval(-0.11, 0.66, 0, 0.29, 0.23, 0.23, red)}
          {drum(0.26, 0.66, 0, 0.22, 0.13, 0.39, dark, "x")}
          {arc([-0.11, 0.66, 0.22], 0.127, 0.022, cream, Math.PI * 2)}
          {box(0.1, 0.39, 0.08, 0.07, 0.1, 0.07, dark)}
        </>
      );
    case "hair":
      return repeat(23, (i) => (
        <mesh
          position={[
            Math.sin(i * 4) * 0.38,
            0.035 + (i % 4) * 0.016,
            Math.cos(i * 2) * 0.25,
          ]}
          rotation={[half, 0.3 * Math.sin(i), i]}
        >
          <torusGeometry args={[0.07 + (i % 5) * 0.021, 0.019, 6, 10, 3.7]} />
          <meshStandardMaterial
            color={["#341c12", "#bb4827", "#17151c"][i % 3]}
          />
        </mesh>
      ));
    case "barrel":
      return (
        <>
          {drum(0, 0.33, 0, 0.53, 0.43, 0.66, wood)}
          {drum(0, 0.99, 0, 0.43, 0.53, 0.66, wood)}
          {repeat(4, (i) =>
            drum(
              0,
              [0.07, 0.43, 0.89, 1.25][i],
              0,
              i === 0 || i === 3 ? 0.46 : 0.515,
              i === 0 || i === 3 ? 0.46 : 0.515,
              0.085,
              dark,
            ),
          )}
          {drum(0, 1.32, 0, 0.405, 0.405, 0.03, light)}
          {drum(0.16, 1.35, 0, 0.055, 0.055, 0.04, wood)}
          {box(0, 0.67, 0.536, 0.31, 0.07, 0.05, gold)}
        </>
      );
    case "cooler":
      return (
        <>
          {box(0, 0.59, 0, 1.38, 1.18, 0.86, blue)}
          {box(0, 0.6, 0.44, 1.25, 1.03, 0.04, dark)}
          {arc([-0.22, 0.61, 0.48], 0.365, 0.04, metal, Math.PI * 2)}
          {repeat(6, (i) => (
            <group
              rotation={[0, 0, (i * Math.PI) / 3]}
              position={[-0.22, 0.61, 0.48]}
            >
              {oval(0.18, 0, 0, 0.15, 0.059, 0.025, metal, 0.42)}
            </group>
          ))}
          {drum(-0.22, 0.61, 0.49, 0.09, 0.09, 0.07, gold, "z")}
          {repeat(7, (i) =>
            box(0.42, 0.28 + i * 0.104, 0.48, 0.28, 0.045, 0.04, metal),
          )}
        </>
      );
    case "ice":
      return (
        <>
          {drum(0, 0.32, 0, 0.45, 0.32, 0.64, metal)}
          {drum(0, 0.64, 0, 0.47, 0.47, 0.06, blue)}
          {pile(0.68, 0.34, "#96e4ff", true)}
        </>
      );
    case "crate":
      return (
        <>
          {box(0, 0.52, 0, 1.26, 1, 0.94, wood)}
          {repeat(5, (i) =>
            box((i - 2) * 0.236, 0.52, 0.475, 0.22, 0.92, 0.04, light),
          )}
          {sides.map((s) => (
            <group key={s}>
              {box(0, 0.52 + s * 0.449, 0, 1.31, 0.12, 1, wood)}
              {box(0, 0.52, 0.523, 1.37, 0.11, 0.05, wood, s * 0.64)}
              {drum(s * 0.55, 0.12, 0.55, 0.032, 0.032, 0.026, dark, "z")}
              {drum(s * 0.55, 0.93, 0.55, 0.032, 0.032, 0.026, dark, "z")}
            </group>
          ))}
        </>
      );
    case "air":
      return (
        <>
          {drum(0, 0.5, 0, 0.35, 0.35, 1.17, red, "x")}
          {sides.map((s) => (
            <group key={s}>
              {oval(s * 0.58, 0.5, 0, 0.19, 0.35, 0.35, red)}
              {drum(s * 0.49, 0.18, 0.29, 0.18, 0.18, 0.14, dark, "z")}
              {drum(s * 0.49, 0.18, 0.37, 0.08, 0.08, 0.04, metal, "z")}
            </group>
          ))}
          {box(-0.14, 1, 0, 0.68, 0.35, 0.39, dark)}
          {repeat(6, (i) =>
            box(-0.41 + i * 0.1, 1.05, 0, 0.04, 0.34, 0.43, metal),
          )}
          {drum(0.35, 1, 0.13, 0.15, 0.15, 0.17, metal, "z")}
          {drum(0.35, 1, 0.22, 0.12, 0.12, 0.02, cream, "z")}
          {box(0.37, 1.04, 0.24, 0.02, 0.11, 0.02, dark, -0.45)}
        </>
      );
    case "sack":
      return (
        <>
          {drum(0, 0.25, 0, 0.46, 0.36, 0.5, "#bd8954")}
          {drum(0, 0.67, 0, 0.36, 0.46, 0.34, "#bd8954")}
          {drum(0, 0.84, 0, 0.4, 0.4, 0.08, cream)}
          {oval(0, 0.88, 0, 0.34, 0.12, 0.34, light)}
          {box(0, 0.51, 0.45, 0.44, 0.18, 0.036, "#345841")}
        </>
      );
    case "smokes":
      return (
        <>
          {box(0, 0.61, 0, 1.36, 1.22, 0.32, dark)}
          {repeat(3, (row) => (
            <group position={[0, 0.2 + row * 0.36, 0.12]}>
              {box(0, -0.14, 0, 1.31, 0.04, 0.2, metal)}
              {repeat(6, (i) => (
                <group position={[(i - 2.5) * 0.204, 0, 0]}>
                  {box(0, 0, 0.055, 0.174, 0.25, 0.09, cream)}
                  {box(
                    0,
                    0.065,
                    0.106,
                    0.176,
                    0.083,
                    0.02,
                    [red, blue, wood][(row + i) % 3],
                  )}
                </group>
              ))}
            </group>
          ))}
          {box(0, 0.61, 0.24, 0.055, 1.2, 0.035, metal)}
          {box(0, 0.55, 0.275, 0.14, 0.16, 0.06, gold)}
        </>
      );
    case "pump":
      return (
        <>
          {box(0, 0.08, 0, 1.03, 0.16, 0.8, dark)}
          {box(0, 0.65, 0, 0.84, 1, 0.62, red)}
          {box(0, 1.42, 0, 0.97, 0.69, 0.67, cream)}
          {box(0, 1.77, 0, 1, 0.1, 0.7, red)}
          {box(0, 1.48, 0.345, 0.81, 0.32, 0.04, dark)}
          {repeat(4, (i) =>
            box(-0.26 + i * 0.17, 1.5, 0.37, 0.083, 0.17, 0.022, "#71e9c7"),
          )}
          {drum(0, 0.69, 0.327, 0.19, 0.19, 0.045, cream, "z")}
          {box(0.51, 0.93, 0.07, 0.063, 1, 0.08, dark)}
          {box(0.75, 0.86, 0.07, 0.063, 0.86, 0.08, dark)}
          <group rotation={[0, 0, Math.PI]} position={[0.63, 0.43, 0.07]}>
            {arc([0, 0, 0], 0.12, 0.036, dark)}
          </group>
          {box(0.71, 1.35, 0.07, 0.15, 0.34, 0.14, metal, -0.44)}
        </>
      );
    case "grit":
      return (
        <>
          {box(0, 0.14, 0, 1.16, 0.28, 0.82, red)}
          {box(0, 0.29, 0, 1.08, 0.03, 0.74, "#cda578")}
          {oval(0.19, 0.31, 0, 0.22, 0.015, 0.18, wood)}
          {pile(0.308, 0.33, "#e2c79c")}
        </>
      );
    case "dart":
      return (
        <>
          {box(0, 0.71, 0, 1.41, 1.42, 0.24, wood)}
          {drum(0, 0.71, 0.13, 0.63, 0.63, 0.05, dark, "z")}
          {repeat(20, (i) => (
            <group
              position={[0, 0.71, 0.16]}
              rotation={[0, 0, (i * Math.PI) / 10]}
            >
              <mesh>
                <circleGeometry args={[0.56, 4, 0, Math.PI / 10]} />
                <meshStandardMaterial color={i % 2 ? dark : cream} />
              </mesh>
            </group>
          ))}
          {arc([0, 0.71, 0.17], 0.5, 0.027, red, Math.PI * 2)}
          {arc([0, 0.71, 0.17], 0.32, 0.021, "#29a278", Math.PI * 2)}
          {drum(0, 0.71, 0.18, 0.075, 0.075, 0.04, red, "z")}
        </>
      );
    case "tap":
      return (
        <>
          {box(0, 0.04, 0, 0.96, 0.08, 0.59, dark)}
          {repeat(8, (i) =>
            box((i - 3.5) * 0.102, 0.087, 0.11, 0.047, 0.02, 0.3, metal),
          )}
          {drum(0, 0.45, -0.14, 0.107, 0.15, 0.79, gold)}
          {drum(0, 0.75, -0.12, 0.093, 0.093, 0.86, gold, "x")}
          {repeat(3, (i) => (
            <group position={[(i - 1) * 0.33, 0.75, 0]}>
              {drum(0, 0, 0.02, 0.061, 0.061, 0.38, metal, "z")}
              {drum(0, -0.09, 0.2, 0.04, 0.04, 0.19, metal)}
              {drum(0, 0.15, 0.09, 0.068, 0.04, 0.31, [red, dark, blue][i])}
            </group>
          ))}
        </>
      );
    case "nuts":
      return (
        <>
          {drum(0, 0.133, 0, 0.35, 0.19, 0.25, wood)}
          {drum(0, 0.26, 0, 0.36, 0.36, 0.04, gold)}
          {pile(0.29, 0.265, "#f7d280")}
        </>
      );
    case "chest":
      return (
        <>
          {box(0, 0.33, 0, 1.35, 0.65, 0.87, wood)}
          {drum(0, 0.62, 0, 0.433, 0.433, 1.35, wood, "x")}
          {sides.map((s) => (
            <group key={s}>
              {box(0.46 * s, 0.33, 0, 0.1, 0.65, 0.92, dark)}
              {drum(0.46 * s, 0.62, 0, 0.46, 0.46, 0.1, dark, "x")}
            </group>
          ))}
          {box(0, 0.61, 0.465, 1.4, 0.067, 0.046, gold)}
          {box(0, 0.54, 0.506, 0.22, 0.24, 0.078, gold)}
          {drum(0, 0.56, 0.55, 0.04, 0.04, 0.02, dark, "z")}
        </>
      );
    case "jukebox":
      return (
        <>
          {box(0, 0.69, 0, 1.28, 1.38, 0.74, wood)}
          {drum(0, 1.36, 0, 0.64, 0.64, 0.74, wood, "z")}
          {arc([0, 1.36, 0.38], 0.53, 0.057, gold)}
          {arc([0, 1.36, 0.38], 0.41, 0.042, "#51e0c5")}
          {drum(0, 1.42, 0.4, 0.29, 0.29, 0.04, dark, "z")}
          {drum(0, 1.42, 0.445, 0.098, 0.098, 0.05, red, "z")}
          {box(0, 0.61, 0.39, 1.14, 1.07, 0.06, dark)}
          {repeat(9, (i) =>
            box((i - 4) * 0.119, 0.53, 0.44, 0.047, 0.78, 0.05, metal),
          )}
          {repeat(7, (i) =>
            box(
              (i - 3) * 0.14,
              1.055,
              0.44,
              0.107,
              0.088,
              0.05,
              i === 4 ? red : cream,
            ),
          )}
        </>
      );
    case "tank":
      return (
        <>
          {box(0, 0.35, 0, 1.83, 0.7, 0.8, dark)}
          {box(0, 1.12, -0.36, 1.82, 0.87, 0.048, "#077197")}
          {box(0, 0.77, 0, 1.84, 0.14, 0.78, "#e9ce95")}
          {box(0, 1.6, 0, 1.92, 0.12, 0.86, dark)}
          {sides.map((s) => (
            <group key={s}>
              {box(s * 0.89, 1.14, 0.37, 0.045, 0.8, 0.055, metal)}
              {oval(
                s * 0.36,
                1.2 + s * 0.1,
                0,
                0.219,
                0.107,
                0.06,
                s === 1 ? gold : "#ff7946",
              )}
              {oval(s * 0.36 - 0.22, 1.2 + s * 0.1, 0, 0.06, 0.096, 0.038, red)}
              {oval(
                s * 0.36 + 0.125,
                1.216 + s * 0.1,
                0.047,
                0.022,
                0.022,
                0.021,
                dark,
              )}
              {repeat(3, (i) =>
                oval(
                  s * 0.73,
                  0.95,
                  0.14,
                  0.043,
                  0.19 + i * 0.036,
                  0.05,
                  "#67bd67",
                  i * 0.44 - 0.44,
                ),
              )}
            </group>
          ))}
          <mesh position={[0, 1.18, 0]}>
            <boxGeometry args={[1.82, 0.77, 0.79]} />
            <meshStandardMaterial
              color="#56dcff"
              transparent
              opacity={0.22}
              depthWrite={false}
            />
          </mesh>
        </>
      );
    default:
      throw Error("Unknown shop prop: " + kind);
  }
}
export default function MainStreetProp({
  item,
  active,
  searched,
}: {
  item: ShopItem;
  active: boolean;
  searched: boolean;
}) {
  const group = useRef<Group>(null);
  const started = useRef(0);
  const content = useMemo(() => model(item.model), [item.model]);
  useEffect(() => {
    group.current?.traverse((obj) => {
      if (obj instanceof Mesh && obj.material instanceof MeshStandardMaterial) {
        obj.material.emissive.set(
          active ? "#ffc43b" : searched ? "#44cb86" : "#000000",
        );
        obj.material.emissiveIntensity = active ? 0.44 : 0.19;
      }
    });
  }, [active, searched]);
  useEffect(() => {
    if (searched) started.current = performance.now();
  }, [searched]);
  useFrame(() => {
    const time = (performance.now() - started.current) / 420;
    if (group.current && started.current) {
      group.current.position.x =
        time < 1 ? 0.047 * Math.sin(time * 24) * (1 - time) : 0;
      if (time >= 1) started.current = 0;
    }
  });
  return (
    <group position={item.position} rotation={[0, item.turn * half, 0]}>
      <group ref={group}>{content}</group>
    </group>
  );
}
