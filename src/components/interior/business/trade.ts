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
export function trade(k: Kit, m: string) {
  const { box, ball, tube, disc, ring, table, base, rack, screen, wheel } = k;
  switch (m) {
    case "tires":
    case "wheels":
    case "tireRack":
    case "balance":
    case "returnBall": {
      if (m === "balance") {
        base(0.978, 1.073, 0.829, red);
        screen(0, 1.073, 0);
        wheel(0, 0.747, 0.501, 0.382);
        return "Tyre balancer";
      }
      if (m === "returnBall") {
        base(1.63, 0.722, 0.825, dark);
        box(-0.449, 0.976, 0, 0.655, 0.694, 0.72, red);
        disc(-0.449, 0.986, 0.369, 0.218, 0.067, black);
        for (const s of both)
          ball(
            0.344 + s * 0.214,
            0.93,
            0,
            0.391,
            0.396,
            0.39,
            s < 0 ? mint : blue,
          );
        return "Bowling ball return";
      }
      if (m === "tires") {
        for (let i = 0; i < 4; i++) {
          tube(0, 0.156 + 0.319 * i, 0, 0.535, 0.299, black);
          tube(0, 0.319 * (i + 1), 0, 0.25, 0.022, dark);
        }
        return "Stacked tyres";
      }
      rack(1.874, 2, 0.819, m === "tireRack" ? wood : steel);
      for (let i = 0; i < 4; i++) {
        const x = ((i % 2) - 0.5) * 0.877,
          y = 0.517 + Math.floor(i / 2) * 0.824;
        if (m === "tireRack") ring(x, y, 0, 0.315, black);
        else wheel(x, y, 0, 0.363);
      }
      return m === "tireRack" ? "Wooden tyre rack" : "Wheel display";
    }
    case "engine":
    case "alternator":
    case "generator":
    case "pressure":
    case "pumpWater":
    case "motor":
    case "saw":
    case "jack": {
      if (m === "jack") {
        for (const s of both) {
          box(0, 0.467, 0, 0.103, 1.043, 0.089, steel, s * 0.741);
          wheel(s * 0.475, 0.131, 0.153, 0.123);
        }
        box(0, 0.829, 0, 0.697, 0.122, 0.467, red);
        box(0, 0.21, 0, 1.199, 0.1, 0.445, red);
        return "Hydraulic jack";
      }
      table(1.52, 0.695, 0.944, steel, true);
      if (m === "saw") {
        disc(0, 0.867, 0, 0.39, 0.07, steel);
        disc(0, 0.867, 0.057, 0.093, 0.04, black);
        box(-0.523, 0.779, 0, 0.102, 0.163, 0.821, yellow);
        return "Table saw";
      }
      const c =
        m === "generator"
          ? yellow
          : m === "pressure"
            ? red
            : m === "pumpWater"
              ? blue
              : steel;
      box(0, 1.051, 0, 1.126, 0.701, 0.656, c);
      if (m === "engine")
        for (let i = -2; i <= 2; i++) {
          tube(i * 0.216, 1.424, 0, 0.085, 0.367, dark);
          disc(i * 0.211, 1.082, 0.344, 0.079, 0.072, black);
        }
      else {
        disc(-0.109, 1.035, 0.342, 0.27, 0.108, dark);
        ring(-0.109, 1.035, 0.397, 0.192, steel);
        disc(-0.109, 1.035, 0.412, 0.075, 0.075, yellow);
        box(0.34, 1.159, 0.342, 0.161, 0.138, 0.036, green);
      }
      if (m === "pumpWater" || m === "pressure") {
        ring(-0.467, 1.464, 0, 0.285, black);
        tube(0.39, 1.453, 0, 0.041, 0.495, steel);
      }
      if (m === "generator") box(0, 1.45, 0, 1.276, 0.118, 0.751, black);
      return (
        {
          engine: "Engine block",
          alternator: "Alternator",
          generator: "Portable generator",
          pressure: "Pressure washer",
          pumpWater: "Irrigation pump",
          motor: "Door motor",
        } as Record<string, string>
      )[m];
    }
    case "carBoot":
    case "dash":
    case "glove": {
      base(1.96, 0.864, 1.15, dark);
      box(0, 1.17, -0.492, 1.91, 0.67, 0.11, glass);
      if (m === "carBoot") {
        box(0, 0.616, 0.548, 1.956, 0.538, 0.168, blue);
        for (const s of both)
          box(0.765 * s, 0.626, 0.65, 0.312, 0.176, 0.062, red);
        box(0, 0.565, 0.644, 0.44, 0.18, 0.047, white);
        box(0, 0.931, 0.024, 1.96, 0.098, 1.153, blue);
        return "Car trunk";
      }
      box(0, 0.883, 0.206, 1.941, 0.367, 0.624, black);
      if (m === "dash") {
        ring(-0.479, 1.013, 0.573, 0.281, steel);
        box(-0.479, 1.013, 0.591, 0.538, 0.052, 0.041, steel);
        for (let i = 0; i < 3; i++)
          disc(0.1 + i * 0.236, 0.914, 0.534, 0.089, 0.041, white);
      } else {
        box(0.23, 0.864, 0.524, 0.883, 0.377, 0.044, wood);
        box(0.23, 0.947, 0.556, 0.228, 0.044, 0.03, steel);
      }
      return m === "dash" ? "Dashboard wiring" : "Glove compartment";
    }
    case "cables":
    case "hoses":
    case "reels":
    case "copper":
    case "brushes":
    case "rods":
    case "cues":
    case "pipes":
    case "ladder":
    case "lumber":
    case "bricks":
    case "fence": {
      if (["hoses", "reels", "cables", "copper"].includes(m)) {
        rack(1.812, 2, 0.771, steel);
        for (let i = 0; i < 4; i++) {
          const x = ((i % 2) - 0.5) * 0.802,
            y = 0.447 + Math.floor(i / 2) * 0.778;
          if (m === "reels") disc(x, y, 0, 0.322, 0.38, wood);
          for (let j = 0; j < 3; j++)
            ring(
              x,
              y,
              0.21,
              0.171 + j * 0.057,
              m === "hoses"
                ? red
                : m === "copper"
                  ? oak
                  : m === "cables"
                    ? blue
                    : yellow,
            );
        }
        return (
          {
            hoses: "Fire hose couplings",
            reels: "Cable reels",
            cables: "Cable bin",
            copper: "Copper wire coils",
          } as Record<string, string>
        )[m];
      }
      if (m === "pipes" || m === "lumber" || m === "bricks") {
        box(0, 0.107, 0, 1.895, 0.211, 0.859, wood);
        for (let j = 0; j < 5; j++) {
          if (m === "pipes") {
            for (let i = -3; i <= 3; i++) {
              disc(i * 0.248, 0.337 + j * 0.239, 0, 0.115, 0.836, steel);
              disc(i * 0.248, 0.337 + j * 0.239, 0.42, 0.078, 0.021, dark);
            }
          } else if (m === "bricks") {
            for (let i = -2; i <= 2; i++)
              box(
                0.357 * i,
                0.316 + j * 0.191,
                0,
                0.343,
                0.176,
                0.712,
                "#b55131",
              );
          } else box(0, 0.298 + j * 0.177, 0, 1.834, 0.162, 0.801, oak);
        }
        return m === "pipes"
          ? "Pipe bundle"
          : m === "bricks"
            ? "Brick stack"
            : "Lumber bundle";
      }
      if (m === "ladder") {
        for (const s of both)
          box(s * 0.388, 1.091, 0, 0.066, 2.166, 0.133, red);
        for (let i = 1; i <= 6; i++)
          box(0, i * 0.311, 0, 0.801, 0.057, 0.112, steel);
        box(0, 0.077, 0, 1, 0.137, 0.51, dark);
        return "Rescue ladder";
      }
      box(0, 0.126, 0, 1.64, 0.242, 0.571, wood);
      for (let i = -3; i <= 3; i++) {
        if (m === "fence") box(i * 0.229, 0.769, 0, 0.192, 1.49, 0.127, white);
        else {
          tube(
            i * 0.217,
            1.127,
            0,
            0.031,
            1.904,
            m === "rods" ? black : oak,
            i * 0.018,
          );
          if (m === "rods") ring(i * 0.217, 0.577, 0.071, 0.071, steel);
          if (m === "brushes")
            box(i * 0.217, 1.871, 0, 0.194, 0.453, 0.354, i % 2 ? blue : red);
        }
      }
      box(0, 0.531, 0.124, 1.661, 0.109, 0.077, wood);
      return m === "cues"
        ? "Pool cues"
        : m === "rods"
          ? "Fishing rods"
          : m === "brushes"
            ? "Wash brushes"
            : "Fence panel";
    }
    case "trough":
    case "saddle":
    case "canoe":
    case "tent":
    case "gear":
    case "extinguisher":
    case "dolly": {
      if (m === "tent") {
        box(0, 0.038, 0, 2.051, 0.074, 1.26, dark);
        for (const s of both)
          box(s * 0.49, 0.724, 0, 0.09, 1.749, 1.264, red, s * 0.622);
        box(0, 0.445, -0.55, 0.731, 0.801, 0.087, oak);
        return "Display tent";
      }
      if (m === "extinguisher") {
        tube(0, 0.558, 0, 0.287, 1.105, red);
        box(0, 0.681, 0.284, 0.249, 0.341, 0.035, white);
        box(0, 1.195, 0, 0.445, 0.144, 0.12, dark);
        ring(0.25, 0.973, 0, 0.209, black);
        return "Fire extinguisher";
      }
      if (m === "dolly") {
        box(0, 0.187, 0, 0.772, 0.124, 0.72, red);
        for (const s of both) {
          box(s * 0.317, 0.822, -0.243, 0.07, 1.623, 0.079, red);
          wheel(s * 0.383, 0.15, -0.202, 0.15);
        }
        box(0, 1.615, -0.23, 0.733, 0.129, 0.082, dark);
        return "Moving dolly";
      }
      table(1.89, 0.532, 0.78, wood);
      if (m === "saddle") {
        ball(0, 0.777, 0, 1.31, 0.469, 0.727, wood);
        ring(0, 0.514, 0.43, 0.18, steel);
        ball(-0.48, 0.911, 0, 0.386, 0.465, 0.521, oak);
        return "Riding saddle";
      }
      if (m === "gear") {
        for (let i = -1; i <= 1; i++) {
          ball(0.564 * i, 1.01, 0, 0.5, 0.895, 0.476, colors[i + 2]);
          box(0.564 * i, 0.951, 0.213, 0.371, 0.294, 0.093, wood);
        }
        return "Hiking packs";
      }
      ball(0, 0.723, 0, 2.107, 0.392, 0.86, m === "canoe" ? red : steel);
      ball(0, 0.832, 0, 1.848, 0.22, 0.659, m === "canoe" ? tan : glass);
      return m === "canoe" ? "Canoe" : "Water trough";
    }
    case "arcade":
    case "claw":
    case "speakers": {
      base(1.24, 0.872, 0.979, m === "claw" ? pink : dark);
      if (m === "speakers") {
        box(0, 1.295, 0, 1.19, 1, 0.936, black);
        for (const y of [0.426, 1.314]) {
          disc(0, y, 0.486, 0.38, 0.077, dark);
          ring(0, y, 0.529, 0.31, steel);
          disc(0, y, 0.531, 0.12, 0.03, black);
        }
        return "Studio speaker";
      }
      box(0, 1.488, -0.362, 1.21, 1.33, 0.198, dark);
      box(0, 2.036, 0, 1.25, 0.253, 0.948, m === "claw" ? pink : purple);
      if (m === "claw") {
        for (const s of both) {
          box(s * 0.563, 1.413, 0.385, 0.055, 1.081, 0.073, steel);
          box(s * 0.084, 1.48, 0, 0.044, 0.236, 0.046, steel, s * 0.62);
        }
        tube(0, 1.756, 0, 0.028, 0.368, steel);
        for (let j = -2; j <= 2; j++)
          ball(j * 0.218, 1.009, 0.089, 0.245, 0.296, 0.245, colors[j + 2]);
        return "Claw machine prize hatch";
      }
      box(0, 1.426, -0.204, 1.049, 0.803, 0.133, blue);
      for (let i = 0; i < 5; i++)
        box(
          (i - 2) * 0.169,
          1.303 + (i % 3) * 0.124,
          -0.124,
          0.103,
          0.102,
          0.022,
          colors[i],
        );
      tube(-0.336, 1.035, 0.236, 0.031, 0.313, steel);
      ball(-0.336, 1.195, 0.236, 0.123, 0.123, 0.123, red);
      for (let i = 0; i < 3; i++)
        tube(0.063 + i * 0.16, 0.904, 0.226, 0.063, 0.062, colors[i]);
      return "Arcade cabinet";
    }
    case "blower":
    case "cards":
    case "pins":
    case "pool":
    case "coinPool": {
      table(2.04, 0.844, 1.179, wood);
      if (m === "blower") {
        ball(0, 1.364, 0, 1.054, 1.054, 1.054, glass);
        for (let i = 0; i < 14; i++)
          ball(
            0.393 * Math.cos(i * 2.4),
            1.255 + 0.266 * Math.sin(i * 2.4),
            0.344,
            0.142,
            0.142,
            0.142,
            colors[i % 6],
          );
        return "Bingo ball blower";
      }
      if (m === "cards") {
        for (let i = -1; i <= 1; i++) {
          box(i * 0.55, 0.866, 0, 0.466, 0.036, 0.641, white);
          for (let j = 0; j < 9; j++)
            tube(
              i * 0.55 + ((j % 3) - 1) * 0.119,
              0.896,
              (Math.floor(j / 3) - 1) * 0.166,
              0.041,
              0.032,
              j % 2 ? red : blue,
            );
        }
        return "Bingo cards";
      }
      if (m === "pins") {
        for (let j = 0; j < 10; j++) {
          const x = ((j % 5) - 2) * 0.321,
            z = j < 5 ? -0.244 : 0.244;
          ball(x, 1.065, z, 0.234, 0.446, 0.234, white);
          tube(x, 1.312, z, 0.063, 0.209, red);
          ball(x, 1.428, z, 0.177, 0.169, 0.177, white);
        }
        return "Pinsetter rack";
      }
      box(0, 0.857, 0, 1.927, 0.04, 1.067, green);
      for (const s of both)
        for (const x of [-0.929, 0, 0.929])
          tube(x, 0.889, s * 0.49, 0.069, 0.022, black);
      for (let j = 0; j < 6; j++)
        ball(
          ((j % 3) - 1) * 0.133,
          0.95,
          Math.floor(j / 3) * 0.164,
          0.136,
          0.136,
          0.136,
          colors[j],
        );
      if (m === "coinPool") {
        box(0, 0.664, 0.572, 0.721, 0.338, 0.104, dark);
        box(0, 0.663, 0.631, 0.328, 0.084, 0.025, steel);
        return "Coin-operated pool table";
      }
      return "Billiard table pockets";
    }
    case "weights":
    case "treadmill": {
      if (m === "weights") {
        rack(1.885, 2, 0.628, steel);
        for (const y of [0.352, 0.979]) {
          box(0, y, 0, 1.712, 0.068, 0.069, steel);
          for (const s of both) {
            tube(0.702 * s, y, 0, 0.241, 0.199, black, Math.PI / 2);
            tube(0.532 * s, y, 0, 0.195, 0.12, red, Math.PI / 2);
          }
        }
        return "Barbell rack";
      }
      box(0, 0.169, 0, 2.04, 0.33, 0.911, dark);
      box(0, 0.342, 0, 1.911, 0.043, 0.758, black);
      for (const s of both)
        box(-0.746, 0.954, s * 0.397, 0.076, 1.46, 0.066, steel, 0.21);
      box(-0.862, 1.613, 0, 0.306, 0.142, 0.94, blue);
      return "Treadmill";
    }
  }
}
