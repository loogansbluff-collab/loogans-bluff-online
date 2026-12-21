"use client";
import { Display } from "./business/Display";
import { Machine, CoinSlide } from "./Laundromat";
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
  if (kind.startsWith("shop/")) return <Display code={kind.slice(5)} />;
  switch (kind) {
    case "coinSlide":
      return <CoinSlide />;
    case "washer":
      return <Machine number={2} />;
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
    case "case":
      return (
        <>
          {box(0, 0.39, 0, 1.1, 0.77, 0.49, "#763646")}
          {arc([0, 0.76, 0], 0.14, 0.034, dark)}
          {sides.map((s) => (
            <group key={s}>
              {box(s * 0.35, 0.39, 0, 0.075, 0.79, 0.51, light)}
              {box(s * 0.35, 0.45, 0.27, 0.12, 0.13, 0.03, gold)}
            </group>
          ))}
        </>
      );
    case "woodbox":
      return (
        <>
          {box(0, 0.21, 0, 1.07, 0.4, 0.56, wood)}
          {sides.map((s) => (
            <group key={s}>
              {box(s * 0.49, 0.34, 0, 0.09, 0.67, 0.55, light)}
              {box(0, 0.23, s * 0.291, 1.06, 0.06, 0.02, light)}
            </group>
          ))}
          {drum(0, 0.61, 0, 0.054, 0.054, 1.07, wood, "x")}
          {box(-0.22, 0.39, 0.04, 0.1, 0.29, 0.08, red, 0.4)}
        </>
      );
    case "locker":
      return (
        <>
          {box(0, 0.97, 0, 0.82, 1.94, 0.68, dark)}
          {box(0, 0.98, 0.34, 0.75, 1.83, 0.06, "#377d7a")}
          {repeat(4, (i) =>
            box(0, 1.49 + i * 0.073, 0.38, 0.46, 0.03, 0.03, dark),
          )}
          {box(-0.25, 0.88, 0.4, 0.08, 0.28, 0.06, metal)}
        </>
      );
    case "trunk":
      return (
        <>
          {box(0, 0.41, 0, 1.42, 0.81, 0.81, "#315840")}
          {box(0, 0.62, 0, 1.45, 0.068, 0.84, metal)}
          {sides.map((s) => (
            <group key={s}>
              {box(s * 0.63, 0.4, 0, 0.085, 0.82, 0.84, wood)}
              {box(s * 0.36, 0.59, 0.43, 0.14, 0.2, 0.045, gold)}
            </group>
          ))}
          {box(0, 0.33, 0.43, 0.4, 0.065, 0.05, metal)}
        </>
      );
    case "files":
      return (
        <>
          {box(0, 0.73, 0, 0.88, 1.46, 0.74, dark)}
          {repeat(3, (i) => (
            <group position={[0, 0.26 + i * 0.47, 0.375]}>
              {box(0, 0, 0, 0.81, 0.43, 0.045, "#76919a")}
              {box(0, 0.08, 0.03, 0.25, 0.08, 0.02, cream)}
              {box(0, -0.06, 0.054, 0.29, 0.037, 0.07, dark)}
            </group>
          ))}
        </>
      );
    case "pallet":
      return (
        <>
          {repeat(3, (i) =>
            box((i - 1) * 0.69, 0.19, 0, 0.15, 0.29, 1.16, wood),
          )}
          {repeat(7, (i) =>
            box(
              0,
              0.36,
              (i - 3) * 0.169,
              1.57,
              0.078,
              0.139,
              i % 2 ? light : "#c58e54",
            ),
          )}
          {repeat(3, (i) =>
            box(0, 0.04, (i - 1) * 0.49, 1.57, 0.08, 0.16, light),
          )}
        </>
      );
    case "vault":
      return (
        <>
          {box(0, 0.45, 0, 1, 0.9, 0.72, dark)}
          {box(0, 0.45, 0.373, 0.86, 0.76, 0.056, "#58677a")}
          {drum(-0.13, 0.47, 0.422, 0.18, 0.18, 0.06, metal, "z")}
          {drum(-0.13, 0.47, 0.467, 0.12, 0.12, 0.045, dark, "z")}
          {box(0.24, 0.45, 0.44, 0.055, 0.32, 0.08, gold)}
        </>
      );
    case "clock":
      return (
        <>
          {box(0, 0.89, 0, 0.71, 1.78, 0.48, wood)}
          {box(0, 0.16, 0, 0.86, 0.31, 0.57, wood)}
          {box(0, 0.85, 0.247, 0.47, 0.98, 0.03, dark)}
          {box(0, 0.98, 0.27, 0.034, 0.76, 0.04, gold)}
          {drum(0, 0.61, 0.28, 0.16, 0.16, 0.03, gold, "z")}
          {drum(0, 1.76, 0, 0.423, 0.423, 0.5, wood, "z")}
          {drum(0, 1.76, 0.27, 0.338, 0.338, 0.04, cream, "z")}
          {box(0, 1.89, 0.3, 0.035, 0.26, 0.02, dark)}
          {box(0.089, 1.76, 0.3, 0.18, 0.035, 0.02, dark)}
        </>
      );
    case "bench":
      return (
        <>
          {repeat(3, (i) =>
            box(0, 0.48, (i - 1) * 0.224, 1.78, 0.088, 0.206, light),
          )}
          {repeat(2, (i) =>
            box(0, 0.8 + i * 0.211, -0.32, 1.78, 0.176, 0.07, wood),
          )}
          {sides.map((s) => (
            <group key={s}>
              {box(0.71 * s, 0.54, -0.31, 0.096, 1.07, 0.097, dark)}
              {box(0.71 * s, 0.23, 0.26, 0.1, 0.46, 0.1, dark)}
            </group>
          ))}
        </>
      );
    case "till":
      return (
        <>
          {box(0, 0.36, 0, 0.97, 0.72, 0.8, wood)}
          {box(0, 0.84, 0, 0.94, 0.24, 0.79, dark)}
          {box(0, 1.13, -0.16, 0.86, 0.34, 0.38, metal)}
          {box(0, 1.14, 0.042, 0.69, 0.176, 0.04, "#144841")}
          {repeat(6, (i) =>
            box(
              (i - 2.5) * 0.12,
              0.99,
              0.22,
              0.094,
              0.074,
              0.19,
              i === 5 ? red : cream,
            ),
          )}
          {box(0, 0.85, 0.413, 0.26, 0.04, 0.03, gold)}
        </>
      );
    case "ac":
      return (
        <>
          {box(0, 0.51, 0, 1.21, 1.02, 0.8, cream)}
          {box(0, 0.54, 0.404, 1.08, 0.77, 0.03, dark)}
          {repeat(7, (i) =>
            box(0, 0.23 + i * 0.102, 0.44, 1.04, 0.048, 0.045, metal),
          )}
          {box(0.44, 0.082, 0.415, 0.11, 0.052, 0.03, blue)}
        </>
      );
    case "pc":
      return (
        <>
          {box(0, 0.63, 0, 0.67, 1.26, 0.76, dark)}
          {repeat(2, (i) =>
            arc(
              [0, 0.33 + i * 0.48, 0.4],
              0.2,
              0.029,
              i ? blue : red,
              Math.PI * 2,
            ),
          )}
          {box(0, 1.13, 0.39, 0.49, 0.064, 0.03, metal)}
          {drum(0.22, 1.02, 0.407, 0.035, 0.035, 0.025, gold, "z")}
        </>
      );
    case "vend":
      return (
        <>
          {box(0, 1.02, 0, 1.29, 2.04, 0.88, red)}
          {box(-0.15, 1.31, 0.447, 0.87, 1.22, 0.034, dark)}
          {repeat(3, (i) =>
            repeat(4, (j) =>
              drum(
                -0.46 + j * 0.21,
                0.92 + i * 0.39,
                0.46,
                0.077,
                0.077,
                0.28,
                [gold, red, blue, cream][(i + j) % 4],
              ),
            ),
          )}
          {box(0, 0.34, 0.45, 0.92, 0.24, 0.044, dark)}
          {box(0.46, 1.3, 0.45, 0.19, 0.43, 0.052, metal)}
          {box(0.46, 1.4, 0.487, 0.12, 0.04, 0.04, dark)}
        </>
      );
    case "tv":
      return (
        <>
          {box(0, 0.08, 0, 0.91, 0.12, 0.53, dark)}
          {box(0, 0.25, 0, 0.19, 0.4, 0.12, metal)}
          {box(0, 0.826, 0, 1.51, 0.93, 0.14, dark)}
          {repeat(6, (i) =>
            box(
              (i - 2.5) * 0.232,
              0.84,
              0.076,
              0.233,
              0.733,
              0.018,
              [cream, gold, "#63c5bf", "#52a451", red, blue][i],
            ),
          )}
        </>
      );
    case "water":
      return (
        <>
          {box(0, 0.56, 0, 0.69, 1.12, 0.64, cream)}
          {drum(0, 1.41, 0, 0.32, 0.32, 0.53, blue)}
          {oval(0, 1.66, 0, 0.32, 0.11, 0.32, blue)}
          {box(0, 0.74, 0.32, 0.5, 0.4, 0.024, dark)}
          {sides.map((s) => (
            <group key={s}>
              {box(
                s * 0.123,
                0.86,
                0.345,
                0.099,
                0.116,
                0.09,
                s < 0 ? red : blue,
              )}
            </group>
          ))}
        </>
      );
    case "fan":
      return (
        <>
          {drum(0, 0.055, 0, 0.32, 0.35, 0.11, dark)}
          {drum(0, 0.61, 0, 0.048, 0.061, 1.11, metal)}
          {arc([0, 1.1, 0.07], 0.48, 0.034, dark, Math.PI * 2)}
          {repeat(4, (i) => (
            <group position={[0, 1.1, 0.06]} rotation={[0, 0, i * half]}>
              {oval(0.245, 0, 0, 0.212, 0.092, 0.044, blue, 0.34)}
            </group>
          ))}
          {drum(0, 1.1, 0.12, 0.091, 0.091, 0.11, cream, "z")}
        </>
      );
    case "radio":
      return (
        <>
          {box(0, 0.37, 0, 1.29, 0.73, 0.46, wood)}
          {box(0, 0.81, 0, 0.68, 0.1, 0.088, dark)}
          {sides.map((s) => (
            <group key={s}>
              {drum(0.357 * s, 0.35, 0.237, 0.244, 0.244, 0.046, dark, "z")}
              {arc([0.357 * s, 0.35, 0.265], 0.19, 0.021, metal, Math.PI * 2)}
            </group>
          ))}
          {box(0, 0.53, 0.24, 0.19, 0.098, 0.04, gold)}
        </>
      );
    case "vac":
      return (
        <>
          {box(0, 0.114, 0, 0.86, 0.202, 0.72, dark)}
          {oval(0, 0.57, 0, 0.31, 0.48, 0.26, red)}
          {box(0, 1.13, 0, 0.095, 0.52, 0.11, metal)}
          {box(0, 1.36, 0, 0.48, 0.11, 0.134, dark)}
          {arc([0, 0.59, 0.21], 0.19, 0.028, cream, Math.PI * 2)}
        </>
      );
    case "coffee":
      return (
        <>
          {box(0, 0.41, 0, 0.9, 0.82, 0.81, "#594037")}
          {box(0, 1.13, -0.19, 0.87, 0.59, 0.36, dark)}
          {box(0, 1.36, 0, 0.91, 0.28, 0.78, metal)}
          {drum(0, 1.18, 0.21, 0.091, 0.071, 0.13, dark)}
          {drum(0, 0.969, 0.197, 0.124, 0.095, 0.25, cream)}
          {arc([0.13, 0.97, 0.2], 0.067, 0.019, cream, Math.PI * 2)}
        </>
      );
    case "micro":
      return (
        <>
          {box(0, 0.37, 0, 1.14, 0.74, 0.77, wood)}
          {box(0, 1.02, 0, 1.15, 0.57, 0.78, metal)}
          {box(-0.107, 1.02, 0.394, 0.814, 0.458, 0.03, dark)}
          {box(0.272, 1.02, 0.43, 0.045, 0.37, 0.052, cream)}
          {repeat(2, (i) =>
            drum(0.433, 0.92 + i * 0.21, 0.41, 0.077, 0.077, 0.04, dark, "z"),
          )}
        </>
      );
    case "printer":
      return (
        <>
          {box(0, 0.4, 0, 1.16, 0.79, 0.8, "#434f5a")}
          {box(0, 0.92, 0, 1.2, 0.34, 0.86, cream)}
          {box(0, 0.88, 0.436, 0.82, 0.108, 0.03, dark)}
          {box(0, 1.14, 0, 0.91, 0.066, 0.52, metal)}
          {box(0.4, 1.01, 0.445, 0.116, 0.06, 0.03, blue)}
        </>
      );
    case "trash":
      return (
        <>
          {drum(0, 0.51, 0, 0.433, 0.348, 1.02, metal)}
          {drum(0, 1.03, 0, 0.456, 0.456, 0.094, dark)}
          {box(0, 1.108, 0, 0.25, 0.071, 0.097, dark)}
        </>
      );
    case "flowers":
    case "tree": {
      const tree = kind === "tree";
      return (
        <>
          {drum(0, 0.294, 0, 0.41, 0.289, 0.588, "#b85836")}
          {drum(0, 0.566, 0, 0.443, 0.443, 0.12, "#db764b")}
          {drum(0, 0.629, 0, 0.388, 0.388, 0.026, wood)}
          {tree ? (
            <>
              {drum(0, 1, 0, 0.067, 0.096, 0.85, wood)}
              {oval(0, 1.44, 0, 0.574, 0.54, 0.536, "#216544")}
              {oval(0.3, 1.32, 0.13, 0.34, 0.34, 0.37, "#4b9341")}
            </>
          ) : (
            repeat(5, (i) => (
              <group position={[(i - 2) * 0.177, 0, Math.sin(i * 3) * 0.18]}>
                {drum(0, 0.84, 0, 0.019, 0.019, 0.49, "#579847")}
                {oval(
                  0,
                  1.06 + (i % 2) * 0.09,
                  0,
                  0.13,
                  0.126,
                  0.113,
                  i % 2 ? red : gold,
                )}
              </group>
            ))
          )}
        </>
      );
    }
    case "laundry":
    case "basket": {
      const wash = kind === "laundry",
        c = wash ? "#73bbc4" : red;
      return (
        <>
          {box(0, 0.32, 0, 1.102, 0.62, 0.73, c)}
          {box(0, 0.605, 0, 1.16, 0.083, 0.798, c)}
          {repeat(7, (i) =>
            box((i - 3) * 0.145, 0.319, 0, 0.068, 0.32, 0.744, dark),
          )}
          {wash
            ? repeat(3, (i) =>
                oval(
                  (i - 1) * 0.311,
                  0.674,
                  0,
                  0.24,
                  0.161,
                  0.29,
                  [cream, blue, red][i],
                ),
              )
            : arc([0, 0.58, 0], 0.31, 0.028, dark)}
        </>
      );
    }
    case "carton":
      return (
        <>
          {box(0, 0.427, 0, 1.22, 0.846, 0.93, "#c89355")}
          {box(0, 0.427, 0, 0.173, 0.86, 0.94, "#ffdc9d")}
          {box(-0.32, 0.55, 0.476, 0.33, 0.19, 0.023, cream)}
        </>
      );
    case "bucket":
      return (
        <>
          {drum(0, 0.337, 0, 0.423, 0.31, 0.67, blue)}
          {drum(0, 0.67, 0, 0.396, 0.396, 0.02, dark)}
          {arc([0, 0.634, 0], 0.417, 0.026, metal)}
        </>
      );
    case "recycle":
      return (
        <>
          {box(0, 0.534, 0, 0.83, 1.054, 0.83, "#187449")}
          {box(0, 1.12, 0, 0.924, 0.124, 0.92, "#61b755")}
          {arc([0, 0.64, 0.43], 0.226, 0.038, cream, Math.PI * 1.77)}
        </>
      );
    case "flour":
      return (
        <>
          {oval(0, 0.45, 0, 0.48, 0.45, 0.413, cream)}
          {drum(0, 0.858, 0, 0.272, 0.12, 0.271, cream)}
          {drum(0, 0.786, 0, 0.214, 0.222, 0.065, red)}
          {box(0, 0.45, 0.415, 0.392, 0.18, 0.027, blue)}
        </>
      );
    case "soil":
      return (
        <>
          {oval(0, 0.489, 0, 0.508, 0.49, 0.41, "#42713f")}
          {box(0, 0.949, 0, 0.892, 0.117, 0.14, "#78aa4c")}
          {oval(0, 0.5, 0.408, 0.239, 0.09, 0.03, "#a5ce62", 0.63)}
        </>
      );
    case "paper":
      return (
        <>
          {drum(0, 0.37, 0, 0.41, 0.31, 0.74, dark)}
          {drum(0, 0.748, 0, 0.431, 0.431, 0.05, metal)}
          {repeat(6, (i) =>
            oval(
              Math.cos(i) * 0.207,
              0.796,
              Math.sin(i) * 0.205,
              0.135,
              0.108,
              0.149,
              cream,
            ),
          )}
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
