import {
  type Kit,
  oak,
  wood,
  dark,
  white,
  steel,
  yellow,
  red,
  mint,
  blue,
  glass,
  purple,
  both,
} from "./kit";

const quilts = ["#a33949", "#246895", "#197b6e", "#774980", "#c16c26"];
export function motel(k: Kit, key: string) {
  const { box, ball, tube, disc, base, screen, ring } = k;
  if (key.startsWith("suiteBed")) {
    const n = Number(key.slice(-1)) - 1;
    const quilt = quilts[n],
      frame = [wood, dark, oak, wood, dark][n];
    const depth = [1.25, 1.08, 1.28, 1.16, 1.26][n];
    base(2.06, 0.39, depth, frame);
    box(-1, 0.72, 0, 0.1, 1.44, depth, frame);
    for (let i = -2; i <= 2; i++)
      box(
        -0.94,
        1.03,
        i * depth * 0.18,
        0.05,
        0.55 - (n === 3 ? Math.abs(i) * 0.11 : 0),
        depth * 0.166,
        n % 2 ? quilt : oak,
      );
    box(0, 0.52, 0, 1.95, 0.26, depth - 0.04, white);
    box(0.27, 0.68, 0, 1.44, 0.12, depth, quilt);
    for (const s of both) {
      ball(-0.69, 0.725, s * depth * 0.226, 0.43, 0.19, depth * 0.42, white);
      box(0.27, 0.57, s * depth * 0.49, 1.44, 0.3, 0.034, quilt);
    }
    for (let i = 0; i <= n; i++)
      box(
        0.88 - i * 0.21,
        0.747,
        0,
        0.065,
        0.02,
        depth - 0.01,
        n % 2 ? yellow : white,
      );
    if (n === 2 || n === 4)
      for (const s of both)
        tube(0.97 * s, 0.55, depth * 0.46, 0.042, 1.1, frame);
    return [
      "Rose double bed",
      "Blue panel bed",
      "Teal striped bed",
      "Plum sleigh bed",
      "Amber quilt bed",
    ][n];
  }
  if (key.startsWith("nightstand")) {
    const n = Number(key.slice(-1)) - 1;
    base(0.79, 0.72, 0.63, n % 2 ? dark : wood);
    for (const y of [0.25, 0.54]) {
      box(0, y, 0.31, 0.69, 0.237, 0.06, oak);
      disc(0, y, 0.36, 0.047, 0.075, yellow);
    }
    tube(0, 0.77, 0, 0.17, 0.083, dark);
    tube(0, 1, 0, 0.028, 0.46, yellow);
    tube(0, 1.28, 0, 0.235, 0.31, quilts[n]);
    tube(0, 1.123, 0, 0.24, 0.03, "#fff0ab");
    return "Bedside drawers and lamp";
  }
  if (key === "reception") {
    base(2.07, 1, 0.87, wood);
    for (let i = -4; i <= 4; i++)
      box(i * 0.207, 0.51, 0.42, 0.17, 0.76, 0.047, oak);
    box(-0.29, 1.03, 0, 1, 0.06, 0.68, "#4b3030");
    for (const s of both) {
      box(-0.29 + s * 0.24, 1.07, 0, 0.46, 0.04, 0.61, white);
      for (let i = -2; i <= 2; i++)
        box(-0.29 + s * 0.24, 1.095, i * 0.095, 0.35, 0.008, 0.012, steel);
    }
    tube(0.68, 1.05, 0, 0.175, 0.1, dark);
    ball(0.68, 1.13, 0, 0.29, 0.19, 0.29, yellow);
    tube(0.68, 1.23, 0, 0.033, 0.08, steel);
    return "Reception counter and guest register";
  }
  if (key === "security") {
    base(1.93, 0.89, 0.8, dark);
    for (const s of both) {
      screen(s * 0.46, 0.89, 0, glass, 0.84);
      for (let i = -2; i <= 2; i++)
        box(
          s * 0.46 + i * 0.13,
          1.21,
          0.085,
          0.079,
          0.16 + i * 0.04,
          0.01,
          steel,
        );
    }
    box(0, 0.92, 0.28, 0.65, 0.045, 0.17, steel);
    return "Security monitors";
  }
  if (key === "roomKeys") {
    // The bottom is the local origin. The reception wall sets the mounting height.
    box(0, 0.45, 0, 1.93, 0.9, 0.07, wood);
    for (let i = 0; i < 6; i++) {
      const x = (i - 2.5) * 0.306;
      disc(x, 0.74, 0.05, 0.044, 0.09, steel);
      ring(x, 0.65, 0.112, 0.082, yellow);
      box(x, 0.45, 0.11, 0.04, 0.29, 0.04, yellow);
      box(x + 0.039, 0.337, 0.11, 0.088, 0.052, 0.042, yellow);
      box(
        x,
        0.181,
        0.053,
        0.21,
        0.12,
        0.04,
        [red, blue, mint, purple, oak, white][i],
      );
    }
    return "Room key rack";
  }
}
