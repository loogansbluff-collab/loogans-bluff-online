import {
  type Kit,
  steel,
  white,
  dark,
  black,
  oak,
  red,
  yellow,
  blue,
  mint,
  glass,
  purple,
  both,
  colors,
} from "./kit";

export function venueModel(k: Kit, m: string) {
  const { box, disc, ring, tube, ball, base, table } = k;
  switch (m) {
    case "stubs":
      base(0.91, 1.04, 0.66, red);
      box(0, 0.56, 0.32, 0.72, 0.44, 0.05, dark);
      for (let i = -2; i <= 2; i++)
        box(i * 0.132, 0.56, 0.35, 0.081, 0.24, 0.025, yellow);
      box(0, 1.24, 0, 0.82, 0.4, 0.56, "#842238");
      box(0, 1.45, 0, 0.86, 0.045, 0.61, yellow);
      box(0, 1.48, 0, 0.48, 0.024, 0.07, black);
      for (let i = 0; i < 3; i++)
        box(0.065 * i, 1.55, 0, 0.19, 0.22, 0.025, white, i * 0.22);
      return "Ticket stub box";
    case "projector":
      table(1.37, 0.83, 0.69, steel, true);
      box(-0.13, 1.15, 0, 0.94, 0.64, 0.56, dark);
      for (const s of both) {
        const x = s * 0.36 - 0.12;
        disc(x, 1.71, 0, 0.35, 0.21, steel);
        disc(x, 1.71, 0.11, 0.072, 0.04, black);
        for (let i = 0; i < 6; i++)
          disc(
            x + Math.cos((i * Math.PI) / 3) * 0.21,
            1.71 + Math.sin((i * Math.PI) / 3) * 0.21,
            0.11,
            0.074,
            0.03,
            dark,
          );
      }
      for (let i = 0; i < 5; i++)
        box(-0.46 + i * 0.1, 1.19, 0.29, 0.046, 0.27, 0.03, steel);
      tube(0.45, 1.19, 0, 0.146, 0.31, black, Math.PI / 2);
      tube(0.62, 1.19, 0, 0.128, 0.04, glass, Math.PI / 2);
      disc(0.16, 1.02, 0.3, 0.063, 0.06, red);
      return "Film projector";
    case "sweets":
      box(0, 0.165, -0.05, 1.08, 0.33, 0.46, red);
      for (let j = 0; j < 3; j++) {
        box(0, 0.405 + j * 0.17, -j * 0.1, 1.08, 0.15, 0.44 - j * 0.1, dark);
        for (let i = -2; i <= 2; i++) {
          box(
            i * 0.2,
            0.51 + j * 0.17,
            0.09 - j * 0.15,
            0.172,
            0.18,
            0.142,
            colors[i + 2 + j],
          );
          box(
            i * 0.2,
            0.52 + j * 0.17,
            0.165 - j * 0.15,
            0.115,
            0.059,
            0.014,
            white,
          );
        }
      }
      return "Candy display";
    case "film":
      base(0.97, 0.68, 0.63, dark);
      for (let i = 0; i < 5; i++) {
        tube(0, 0.76 + i * 0.16, 0, 0.31, 0.15, steel);
        tube(0, 0.817 + i * 0.16, 0, 0.321, 0.035, i % 2 ? red : yellow);
      }
      return "Film canisters";
    case "velvet":
      for (const s of both) {
        tube(0.71 * s, 0.04, 0, 0.19, 0.08, yellow);
        tube(0.71 * s, 0.49, 0, 0.042, 0.91, yellow);
        ball(0.71 * s, 1, 0, 0.18, 0.18, 0.18, yellow);
      }
      for (let i = -7; i <= 7; i++)
        ball(i * 0.095, 0.61 + i * i * 0.005, 0, 0.156, 0.095, 0.095, red);
      return "Velvet rope";
    case "vinyl":
      base(1.35, 0.8, 0.8, dark);
      for (let i = 0; i < 6; i++) {
        box(0, 1.22 - i * 0.032, -0.33 + i * 0.118, 1, 0.82, 0.053, colors[i]);
        disc(0, 1.22 - i * 0.032, -0.3 + i * 0.118, 0.353, 0.018, black);
        disc(0, 1.22 - i * 0.032, -0.287 + i * 0.118, 0.126, 0.02, yellow);
      }
      box(0, 0.92, 0.39, 1.34, 0.24, 0.05, oak);
      return "Vinyl record bin";
    case "flight":
      box(0, 0.48, 0, 1.42, 0.85, 0.78, black);
      for (const y of [0.11, 0.67, 0.89])
        box(0, y, 0, 1.48, 0.054, 0.83, steel);
      for (const s of both) {
        box(s * 0.66, 0.49, 0.402, 0.048, 0.81, 0.04, steel);
        box(s * 0.42, 0.66, 0.425, 0.135, 0.19, 0.039, yellow);
        disc(s * 0.56, 0.086, 0, 0.086, 0.28, black);
      }
      box(0, 0.44, 0.434, 0.35, 0.077, 0.06, steel);
      return "Touring road case";
    case "keysStage":
      table(1.92, 0.96, 0.64, black);
      box(0, 1, 0, 1.94, 0.144, 0.68, dark);
      for (let i = 0; i < 22; i++) {
        const x = (i - 10.5) * 0.079;
        box(x, 1.083, 0.088, 0.072, 0.046, 0.45, white);
        if (![2, 6].includes(i % 7))
          box(x + 0.04, 1.13, -0.04, 0.045, 0.058, 0.24, black);
      }
      for (let i = 0; i < 8; i++)
        tube(i * 0.115 - 0.4, 1.096, -0.23, 0.032, 0.055, i % 2 ? red : steel);
      return "Stage keyboard";
    case "guitar":
      tube(0, 0.05, 0, 0.33, 0.1, black);
      tube(0, 0.68, -0.15, 0.034, 1.25, steel);
      for (const s of both) {
        const x = 0.34 * s;
        ball(x, 0.59, 0, 0.61, 0.69, 0.21, s < 0 ? red : blue);
        ball(x, 0.92, 0, 0.46, 0.48, 0.2, s < 0 ? red : blue);
        disc(x, 0.78, 0.109, 0.12, 0.028, black);
        box(x, 1.4, 0.04, 0.117, 1.03, 0.1, oak);
        box(x, 1.99, 0.04, 0.18, 0.31, 0.12, oak);
        for (let i = 0; i < 3; i++) {
          box(x, 1.91 + i * 0.081, 0.04, 0.245, 0.031, 0.04, steel);
          box(x + (i - 1) * 0.032, 1.24, 0.127, 0.008, 1.47, 0.012, white);
        }
      }
      return "Guitar stand";
    case "drums":
      disc(0, 0.48, 0, 0.48, 0.56, purple);
      disc(0, 0.48, 0.29, 0.44, 0.032, white);
      disc(0, 0.48, 0.313, 0.15, 0.02, black);
      for (const s of both) {
        tube(0.34 * s, 0.94, 0, 0.25, 0.92, steel);
        tube(0.34 * s, 1.13, 0, 0.269, 0.37, red);
        tube(0.34 * s, 1.33, 0, 0.28, 0.04, white);
        tube(0.84 * s, 0.79, 0, 0.027, 1.58, steel);
        tube(0.84 * s, 1.59, 0, 0.25, 0.042, yellow);
        tube(0.84 * s, 0.029, 0, 0.16, 0.058, black);
      }
      return "Drum kit";
    case "lockers":
      for (let i = -1; i <= 1; i++) {
        let x = 0.53 * i;
        box(x, 1.03, 0, 0.52, 2.06, 0.66, dark);
        box(x, 1.04, 0.344, 0.474, 1.96, 0.04, i ? blue : mint);
        for (let j = 0; j < 4; j++)
          box(x, 1.67 + j * 0.065, 0.373, 0.3, 0.029, 0.024, dark);
        box(x + 0.14, 1.06, 0.395, 0.064, 0.235, 0.067, white);
        disc(x + 0.14, 1.03, 0.44, 0.032, 0.023, black);
      }
      return "Pool lockers";
    case "filterPump":
      box(0, 0.09, 0, 1.69, 0.18, 0.8, dark);
      tube(-0.38, 0.72, 0, 0.36, 1.17, blue);
      for (const y of [0.29, 1.21]) tube(-0.38, y, 0, 0.375, 0.083, steel);
      tube(-0.38, 1.49, 0, 0.051, 0.4, steel);
      disc(-0.38, 1.64, 0, 0.165, 0.16, dark);
      disc(-0.38, 1.64, 0.085, 0.14, 0.02, white);
      box(-0.35, 1.66, 0.101, 0.019, 0.16, 0.016, red, -0.67);
      tube(0.42, 0.46, 0, 0.257, 0.63, dark, Math.PI / 2);
      tube(0.42, 0.76, 0, 0.094, 0.72, steel);
      tube(0.144, 1.07, 0, 0.094, 0.724, steel, Math.PI / 2);
      return "Pool filter pump";
    case "floatCart":
      table(1.68, 0.48, 0.87, steel, true);
      for (const s of both) box(0.8 * s, 0.71, 0, 0.06, 0.57, 0.82, blue);
      for (let i = -1; i <= 1; i++)
        for (let j = 0; j < 3; j++) {
          const x = i * 0.47,
            y = 0.69 + 0.36 * j;
          ball(x, y, 0, 0.427, 0.427, 0.427, colors[i + j + 1]);
          tube(x, y, 0, 0.22, 0.061, white, 0.48);
        }
      return "Beach ball cart";
    case "rescue":
      for (const s of both) {
        tube(s * 0.56, 0.89, 0, 0.043, 1.78, steel);
        box(s * 0.56, 0.055, 0, 0.22, 0.11, 0.83, dark);
      }
      box(0, 1.49, 0, 1.31, 0.61, 0.72, red);
      box(0, 1.94, -0.295, 1.31, 0.68, 0.13, red);
      box(0, 1.84, 0, 1.29, 0.095, 0.72, white);
      for (const h of [0.27, 0.62, 0.97])
        box(0, h, 0.18, 1.14, 0.063, 0.23, white);
      ring(0, 1.03, 0.41, 0.466, "#f5541f");
      for (const s of both) {
        box(0.397 * s, 1.03, 0.41, 0.133, 0.16, 0.138, white);
        box(0, 1.03 + s * 0.397, 0.41, 0.16, 0.133, 0.138, white);
      }
      return "Lifeguard chair and buoy";
    case "kickboards":
      base(1.67, 0.28, 0.72, steel);
      for (let i = 0; i < 5; i++) {
        box((i - 2) * 0.29, 0.85, 0, 0.26, 1.29, 0.153, colors[i]);
        box((i - 2) * 0.29, 1.33, 0.078, 0.14, 0.054, 0.017, dark);
      }
      return "Kickboard rack";
  }
}
