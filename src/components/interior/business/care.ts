import {
  type Kit,
  dark,
  black,
  steel,
  white,
  wood,
  oak,
  red,
  yellow,
  blue,
  mint,
  green,
  pink,
  tan,
  glass,
  purple,
  colors,
  both,
} from "./kit";
export function care(k: Kit, m: string) {
  const {
    box,
    ball,
    tube,
    disc,
    ring,
    table,
    base,
    rack,
    screen,
    cross,
    pot,
    bottle,
    tray,
  } = k;
  switch (m) {
    case "bed":
    case "bedHome":
    case "exam":
    case "massage": {
      const clinic = m === "bed",
        home = m === "bedHome",
        spa = m === "massage";
      const c = home ? wood : spa ? oak : steel,
        h = home ? 0.52 : 0.85,
        d = home ? 1.27 : 0.89;
      table(2.09, h, d, c, clinic || m === "exam");
      box(0, h + 0.095, 0, 2, 0.19, d - 0.035, spa ? tan : white);
      box(0.28, h + 0.203, 0, 1.36, 0.055, d, home ? blue : spa ? mint : glass);
      ball(-0.73, h + 0.252, 0, 0.52, 0.171, d * 0.89, white);
      if (home) box(-1.01, 0.6, 0, 0.097, 1.2, d, wood);
      if (clinic) {
        for (const z of [-0.435, 0.435]) {
          for (const x of [-0.71, 0.71]) tube(x, 1, z, 0.029, 0.59, steel);
          box(0, 1.28, z, 1.49, 0.052, 0.054, steel);
        }
        // Wheeled IV stand with hanging blood bag and tubing
        box(0.94, 0.146, -0.51, 0.5, 0.07, 0.33, dark);
        for (const x of [0.77, 1.11])
          disc(x, 0.072, -0.46, 0.074, 0.095, black);
        tube(0.99, 1.22, -0.54, 0.026, 2.22, steel);
        box(0.84, 2.32, -0.54, 0.37, 0.044, 0.041, steel);
        ring(0.703, 2.254, -0.54, 0.063, steel);
        box(0.703, 1.994, -0.54, 0.28, 0.426, 0.088, white);
        box(0.703, 1.947, -0.487, 0.242, 0.287, 0.028, "#b01a2a");
        box(0.703, 2, -0.466, 0.162, 0.061, 0.016, white);
        tube(0.703, 1.52, -0.54, 0.014, 0.56, red);
        box(0.58, 1.24, -0.54, 0.27, 0.022, 0.03, red);
      }
      if (m === "exam") {
        box(0, 0.456, 0, 1.21, 0.676, 0.74, white);
        cross(0, 0.47, 0.385);
      }
      if (spa)
        for (let i = 0; i < 5; i++)
          ball(-0.16 + i * 0.19, 1.123, 0, 0.183, 0.077, 0.157, dark);
      return {
        bed: "Wheeled hospital bed and IV trolley with blood bag",
        bedHome: "Bed with duvet and pillow",
        exam: "Veterinary exam table",
        massage: "Heated massage table",
      }[m];
    }
    case "medcab":
    case "supplies":
    case "pill":
      rack(1.42, 3, 0.552, steel);
      for (let j = 0; j < 3; j++)
        for (let i = 0; i < 5; i++)
          bottle(
            (i - 2) * 0.245,
            0.123 + j * 0.552,
            0,
            [white, mint, oak, blue][(i + j) % 4],
          );
      if (m === "medcab") {
        box(0, 1.2, 0.37, 1.31, 1.067, 0.08, white);
        cross(0, 1.2, 0.43);
        box(0.53, 1.18, 0.447, 0.034, 0.24, 0.06, steel);
      }
      if (m === "supplies")
        for (const s of both) {
          box(s * 0.326, 1.972, 0, 0.53, 0.427, 0.35, red);
          cross(s * 0.326, 1.98, 0.18, white);
        }
      if (m === "pill") {
        box(0, 0.45, 0.327, 1.3, 0.715, 0.29, white);
        box(0, 0.5, 0.49, 0.8, 0.18, 0.04, dark);
        tube(0, 1.016, 0.369, 0.207, 0.42, glass);
      }
      return m === "pill"
        ? "Pill counter"
        : m === "supplies"
          ? "First-aid kits and medicine shelf"
          : "Medicine cabinet";
    case "heart":
    case "trolley":
    case "toolsMed":
    case "scope":
    case "drill":
    case "tattoo":
      table(1.17, 0.94, 0.72, steel, true);
      box(0, 0.31, 0, 1.13, 0.075, 0.674, steel);
      for (let i = 0; i < 3; i++)
        box((i - 1) * 0.28, 0.45, 0, 0.25, 0.22, 0.39, white);
      if (m === "heart") {
        screen(0, 0.94, 0, "#0a2434", 1);
        for (const [x, y, l, a] of [
          [-0.33, 1.29, 0.21, 0],
          [-0.18, 1.34, 0.16, 1.1],
          [-0.09, 1.29, 0.27, -1.21],
          [0.013, 1.23, 0.15, 1],
          [0.247, 1.29, 0.406, 0],
        ])
          box(x, y, 0.09, l, 0.021, 0.013, "#63f1b0", a);
        return "ECG monitor cart";
      }
      if (m === "scope") {
        box(0, 1.36, -0.15, 1.11, 0.81, 0.064, white);
        disc(0, 1.37, -0.091, 0.24, 0.08, blue);
        disc(0, 1.37, -0.041, 0.149, 0.03, glass);
        return "Exam lamp cart";
      }
      if (m === "drill" || m === "tattoo") {
        tube(-0.37, 1.33, -0.1, 0.037, 0.82, steel);
        box(-0.093, 1.718, -0.1, 0.63, 0.078, 0.101, steel);
        tube(0.21, 1.551, -0.103, 0.069, 0.34, m === "drill" ? steel : black);
        tube(0.21, 1.333, -0.103, 0.014, 0.15, steel);
        ring(-0.245, 1.297, 0.04, 0.233, dark);
        return m === "drill" ? "Dental drill station" : "Tattoo machine";
      }
      box(0, 0.971, 0, 1, 0.06, 0.58, dark);
      for (let i = 0; i < 5; i++) {
        box((i - 2) * 0.18, 1.023, 0, 0.035, 0.039, 0.413, white);
        ring((i - 2) * 0.18, 1.04, 0.174, 0.058, steel);
      }
      return m === "trolley"
        ? "Surgical instruments trolley"
        : "Dental tool tray";
    case "chairDent":
      tube(0, 0.32, 0, 0.179, 0.64, steel);
      tube(0, 0.052, 0, 0.42, 0.104, dark);
      box(0, 0.692, 0, 0.85, 0.18, 0.747, mint);
      box(-0.597, 1, 0, 0.24, 0.956, 0.79, mint, 0.58);
      box(-0.932, 1.45, 0, 0.208, 0.293, 0.5, mint, 0.55);
      box(0.665, 0.602, 0, 0.645, 0.172, 0.682, mint, -0.3);
      return "Reclining treatment chair";
    case "kennel":
    case "carrier":
    case "cage": {
      const tall = m === "cage";
      if (tall) base(0.92, 0.56, 0.8);
      const y = tall ? 0.56 : 0,
        w = m === "kennel" ? 1.51 : 1.04,
        h = m === "carrier" ? 0.72 : 1.22;
      for (const v of [0, h]) box(0, y + v + 0.06, 0, w, 0.12, 0.81, blue);
      for (const z of [-0.39, 0.39])
        for (let i = -4; i <= 4; i++)
          tube(i * w * 0.116, y + h / 2, z, 0.018, h, steel);
      for (const s of both)
        box(s * w * 0.48, y + h / 2, 0, 0.047, h, 0.79, steel);
      if (tall) ring(0, 2.03, 0, 0.139, yellow);
      else ball(0, y + 0.21, 0, 0.75, 0.16, 0.59, tan);
      return tall ? "Bird cage" : m === "carrier" ? "Pet carrier" : "Kennel";
    }
    case "coffin":
    case "pew":
    case "urns":
    case "wreath":
      if (m === "coffin") {
        table(2, 0.63, 0.82, wood);
        box(0, 0.842, 0, 1.96, 0.49, 0.82, "#563529");
        box(0, 1.135, 0, 2.07, 0.154, 0.9, wood);
        for (const x of [-0.71, 0, 0.71])
          box(x, 0.87, 0.433, 0.277, 0.05, 0.048, yellow);
        return "Coffin on stand";
      }
      if (m === "pew") {
        table(2, 0.5, 0.69, wood);
        box(0, 0.78, -0.298, 2, 0.66, 0.088, wood);
        return "Memorial pew";
      }
      if (m === "urns") {
        base();
        for (let i = -1; i <= 1; i++) {
          ball(i * 0.48, 1.185, 0, 0.353, 0.551, 0.353, steel);
          tube(i * 0.48, 1.43, 0, 0.159, 0.085, yellow);
        }
        return "Memorial urns";
      }
      for (const s of both)
        box(s * 0.228, 0.797, 0, 0.067, 1.66, 0.11, wood, s * 0.268);
      ring(0, 1.393, 0.1, 0.538, green);
      for (let i = 0; i < 15; i++)
        ball(
          0.53 * Math.sin(i * 0.419),
          1.395 + 0.53 * Math.cos(i * 0.419),
          0.17,
          0.182,
          0.19,
          0.152,
          i % 2 ? pink : white,
        );
      return "Floral wreath";
  }
}
