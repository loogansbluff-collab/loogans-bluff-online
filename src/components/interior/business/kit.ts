import type { Vec3 } from "@/data/town";
export type Part = {
  shape: "box" | "tube" | "ball" | "ring" | "disc";
  p: Vec3;
  s: Vec3;
  color: string;
  angle: number;
};
export const dark = "#192d40",
  black = "#101622",
  steel = "#91adba",
  white = "#f8f5df",
  wood = "#935338",
  oak = "#db995b",
  red = "#e7443b",
  yellow = "#ffbc39",
  blue = "#2581ba",
  mint = "#31b69c",
  green = "#4e963f",
  pink = "#ed84a2",
  tan = "#ebcf99",
  glass = "#81d4e0",
  purple = "#80529a";
export const colors = [red, yellow, mint, blue, purple, oak, white];
export const both = [-1, 1];
export function kit() {
  const parts: Part[] = [];
  function put(
    shape: Part["shape"],
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    color: string,
    angle = 0,
  ) {
    parts.push({ shape, p: [x, y, z], s: [w, h, d], color, angle });
  }
  const box = (
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    c: string,
    a = 0,
  ) => put("box", x, y, z, w, h, d, c, a);
  const ball = (
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    c: string,
    a = 0,
  ) => put("ball", x, y, z, w, h, d, c, a);
  const tube = (
    x: number,
    y: number,
    z: number,
    r: number,
    h: number,
    c: string,
    a = 0,
  ) => put("tube", x, y, z, r * 2, h, r * 2, c, a);
  const disc = (
    x: number,
    y: number,
    z: number,
    r: number,
    d: number,
    c: string,
  ) => put("disc", x, y, z, r * 2, r * 2, d, c);
  const ring = (x: number, y: number, z: number, r: number, c: string) =>
    put("ring", x, y, z, r * 2, r * 2, r * 0.32, c);
  function legs(w = 1.65, h = 0.88, d = 0.84, c = steel, wheels = false) {
    for (const s of both)
      for (const t of both) {
        box(s * w * 0.42, h / 2, t * d * 0.4, 0.08, h, 0.08, c);
        if (wheels) disc(s * w * 0.42, 0.09, t * d * 0.4, 0.09, 0.1, dark);
      }
  }
  function table(w = 1.65, h = 0.88, d = 0.84, c = oak, wheels = false) {
    legs(w, h, d, dark, wheels);
    box(0, h - 0.055, 0, w, 0.11, d, c);
  }
  function base(w = 1.55, h = 0.88, d = 0.88, c = wood) {
    box(0, h * 0.5, 0, w * 0.96, h, d * 0.94, c);
    box(0, h - 0.055, 0, w, 0.11, d, c === steel ? white : oak);
    box(0, 0.06, 0, w, 0.12, d, dark);
  }
  function rack(w = 1.7, n = 3, h = 0.54, c = wood) {
    box(0, (n * h + 0.12) / 2, -0.32, w, n * h + 0.12, 0.07, dark);
    for (const s of both)
      box(
        s * (w / 2 - 0.04),
        (n * h + 0.12) / 2,
        0,
        0.08,
        n * h + 0.12,
        0.69,
        c,
      );
    for (let i = 0; i <= n; i++) box(0, 0.08 + i * h, 0, w, 0.084, 0.72, c);
  }
  function screen(x: number, y: number, z: number, c = glass, w = 0.7) {
    box(x, y + 0.11, z, 0.084, 0.22, 0.12, dark);
    box(x, y + 0.36, z, w, 0.46, 0.11, dark);
    box(x, y + 0.36, z + 0.06, w - 0.08, 0.38, 0.024, c);
    box(x, y + 0.025, z, 0.32, 0.05, 0.24, dark);
  }
  function cross(x: number, y: number, z: number, c = red) {
    box(x, y, z, 0.32, 0.098, 0.023, c);
    box(x, y, z, 0.098, 0.32, 0.024, c);
  }
  function wheel(x: number, y: number, z: number, r = 0.32) {
    disc(x, y, z, r, 0.23, black);
    disc(x, y, z + 0.12, r * 0.64, 0.03, steel);
    disc(x, y, z + 0.14, r * 0.24, 0.03, dark);
  }
  function pot(x: number, y: number, z: number, c = wood) {
    tube(x, y + 0.126, z, 0.163, 0.25, c);
    tube(x, y + 0.245, z, 0.177, 0.054, oak);
    for (let j = -1; j <= 1; j++)
      ball(x + j * 0.1, y + 0.4, z, 0.12, 0.4, 0.13, green, -j * 0.54);
  }
  function bottle(x: number, y: number, z: number, c: string) {
    tube(x, y + 0.13, z, 0.086, 0.26, c);
    tube(x, y + 0.296, z, 0.046, 0.09, c);
    tube(x, y + 0.35, z, 0.053, 0.04, white);
    box(x, y + 0.137, z + 0.085, 0.116, 0.088, 0.012, white);
  }
  function tray(c = oak, w = 1.38) {
    table(w, 0.73, 0.85, steel, true);
    box(0, 0.805, 0, w, 0.15, 0.84, c);
    box(0, 0.89, 0, w - 0.09, 0.03, 0.76, dark);
  }
  return {
    parts,
    box,
    ball,
    tube,
    disc,
    ring,
    legs,
    table,
    base,
    rack,
    screen,
    cross,
    wheel,
    pot,
    bottle,
    tray,
  };
}
export type Kit = ReturnType<typeof kit>;
