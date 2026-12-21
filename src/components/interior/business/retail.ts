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
const stock: Record<string, string> = {
  books: "Bookshelves",
  records: "Record cabinet",
  boots: "Boot display",
  shoes: "Shoe rack",
  jars: "Pantry jars",
  beans: "Coffee bean jars",
  cans: "Canned goods",
  oils: "Massage oils",
  towels: "Folded towels",
  helmets: "Fire helmets",
  batteries: "Battery rack",
  mail: "Mail pigeonholes",
  parcels: "Parcel shelf",
  brochures: "Travel brochures",
  cigars: "Cigar display",
  toothcase: "False teeth display",
  watches: "Watch display",
  rings: "Ring display",
  jewels: "Jewellery case",
  humidor: "Cigar humidor",
  planters: "Garden planters",
  bouquets: "Bouquet stand",
  balls: "Bowling balls",
  audio: "Audio equipment",
  screens: "Monitor display",
};
export function retail(k: Kit, m: string) {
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
    pot,
    bottle,
    wheel,
  } = k;
  if (stock[m]) {
    const rows = [
      "planters",
      "bouquets",
      "screens",
      "helmets",
      "boots",
    ].includes(m)
      ? 2
      : 3;
    const step = rows === 2 ? 0.795 : 0.585;
    rack(
      1.865,
      rows,
      step,
      ["books", "humidor", "records", "jewels"].includes(m) ? wood : steel,
    );
    for (let j = 0; j < rows; j++) {
      const y = 0.125 + j * step;
      if (m === "books" || m === "records") {
        for (let i = -6; i <= 6; i++) {
          const h = 0.314 + ((i + 10 + j) % 3) * 0.063,
            x = i * 0.127;
          box(x, y + h / 2, 0, 0.117, h, 0.392, colors[(i + 7 + j) % 6]);
          box(x, y + 0.096, 0.201, 0.112, 0.031, 0.016, white);
        }
        if (m === "records") disc(0.347, y + 0.22, 0.24, 0.204, 0.053, black);
        continue;
      }
      if (m === "screens") {
        screen(-0.43, y, 0, glass);
        screen(0.43, y, 0, blue);
        continue;
      }
      for (let i = -1; i <= 1; i++) {
        const x = 0.55 * i,
          c = colors[(i + 1 + j) % 6];
        switch (m) {
          case "boots":
          case "shoes":
            ball(x, y + 0.094, 0, 0.331, 0.18, 0.462, m === "boots" ? wood : c);
            box(x, y + 0.033, 0, 0.316, 0.055, 0.492, white);
            tube(
              x,
              y + (m === "boots" ? 0.302 : 0.152),
              -0.096,
              0.124,
              m === "boots" ? 0.545 : 0.22,
              m === "boots" ? wood : c,
            );
            break;
          case "jars":
          case "beans":
          case "cans":
            tube(x, y + 0.194, 0, 0.187, 0.379, m === "beans" ? wood : c);
            tube(x, y + 0.385, 0, 0.193, 0.051, steel);
            box(x, y + 0.211, 0.181, 0.192, 0.119, 0.022, white);
            break;
          case "oils":
            bottle(x, y, 0.069, c);
            bottle(x + 0.186, y, -0.044, yellow);
            break;
          case "helmets":
            ball(x, y + 0.251, 0, 0.467, 0.403, 0.452, red);
            tube(x, y + 0.141, 0, 0.268, 0.056, red);
            box(x, y + 0.286, 0.211, 0.129, 0.148, 0.041, yellow);
            break;
          case "batteries":
            box(x, y + 0.154, 0, 0.462, 0.302, 0.393, dark);
            for (const s of both)
              tube(
                x + s * 0.148,
                y + 0.345,
                0,
                0.043,
                0.086,
                s < 0 ? red : steel,
              );
            box(x, y + 0.144, 0.201, 0.259, 0.13, 0.012, yellow);
            break;
          case "mail":
          case "parcels":
          case "towels":
          case "brochures":
            for (let n = 0; n < 3; n++)
              box(
                x,
                y + 0.072 + n * 0.128,
                0,
                0.49,
                0.117,
                0.42,
                m === "parcels"
                  ? tan
                  : m === "mail"
                    ? white
                    : colors[(j + n) % 5],
              );
            if (m === "mail")
              box(x + 0.259, y + 0.26, 0, 0.03, 0.51, 0.597, steel);
            if (m === "parcels")
              box(x, y + 0.198, 0.219, 0.073, 0.388, 0.025, wood);
            break;
          case "humidor":
          case "cigars":
            box(x, y + 0.102, 0, 0.521, 0.19, 0.489, wood);
            for (let n = -2; n <= 2; n++)
              disc(x + n * 0.091, y + 0.226, 0, 0.043, 0.477, oak);
            break;
          case "rings":
          case "watches":
          case "jewels":
          case "toothcase":
            box(x, y + 0.059, 0, 0.463, 0.111, 0.45, black);
            if (m === "toothcase") {
              ball(x, y + 0.224, 0, 0.346, 0.177, 0.288, pink);
              for (let n = -2; n <= 2; n++)
                box(
                  x + n * 0.059,
                  y + 0.245,
                  0.133,
                  0.054,
                  0.097,
                  0.039,
                  white,
                );
            } else if (m === "watches") {
              box(x, y + 0.254, 0, 0.105, 0.357, 0.109, wood);
              disc(x, y + 0.255, 0.083, 0.129, 0.091, yellow);
              disc(x, y + 0.255, 0.146, 0.098, 0.036, white);
            } else {
              ring(x, y + 0.263, 0, 0.126, yellow);
              ball(
                x,
                y + 0.401,
                0,
                0.115,
                0.102,
                0.116,
                m === "rings" ? glass : c,
              );
            }
            break;
          case "planters":
          case "bouquets":
            pot(x, y, 0, c);
            if (m === "bouquets")
              for (let n = -1; n <= 1; n++)
                ball(
                  x + n * 0.125,
                  y + 0.586,
                  0.095,
                  0.147,
                  0.156,
                  0.138,
                  n ? pink : red,
                );
            break;
          case "balls":
            ball(x, y + 0.207, 0, 0.414, 0.414, 0.414, c);
            disc(x + 0.039, y + 0.282, 0.191, 0.036, 0.026, black);
            break;
          case "audio":
            box(x, y + 0.19, 0, 0.49, 0.37, 0.38, dark);
            disc(x, y + 0.19, 0.196, 0.133, 0.036, steel);
            disc(x, y + 0.19, 0.22, 0.094, 0.028, black);
            break;
        }
      }
    }
    return stock[m];
  }
  switch (m) {
    case "clothes":
    case "mannequin": {
      if (m === "clothes") {
        for (const s of both) tube(s * 0.897, 0.868, 0, 0.042, 1.707, steel);
        box(0, 1.714, 0, 1.893, 0.072, 0.084, dark);
      } else {
        tube(0, 0.071, 0, 0.328, 0.14, dark);
        ball(0, 1.76, 0, 0.333, 0.42, 0.318, tan);
        tube(0, 1.521, 0, 0.078, 0.238, tan);
        for (const s of both)
          box(s * 0.139, 0.516, 0, 0.19, 0.799, 0.209, blue);
      }
      for (let i = -1; i <= 1; i++) {
        if (m === "mannequin" && i !== 0) continue;
        const c = colors[i + 1],
          x = i * 0.567;
        box(x, 1.199, 0, 0.446, 0.683, 0.249, c);
        for (const s of both)
          box(x + s * 0.252, 1.363, 0, 0.164, 0.282, 0.192, c, s * 0.46);
        if (m === "clothes") ring(x, 1.603, 0, 0.095, steel);
      }
      return m === "clothes" ? "Clothing rail" : "Mannequin";
    }
    case "sofa":
    case "recliner":
    case "seats":
    case "dresser": {
      const w = m === "sofa" ? 1.98 : 1.31,
        c = m === "recliner" ? wood : m === "seats" ? dark : mint;
      if (m === "dresser") {
        base(1.58, 1.175, 0.776, wood);
        for (let i = 0; i < 3; i++) {
          box(0, 0.263 + i * 0.31, 0.397, 1.402, 0.283, 0.051, oak);
          for (const s of both)
            disc(0.43 * s, 0.259 + i * 0.31, 0.431, 0.04, 0.036, dark);
        }
        return "Antique dresser";
      }
      box(0, 0.286, 0, w, 0.48, 0.864, c);
      box(0, 0.786, -0.334, w, 0.759, 0.298, c);
      for (const s of both)
        box((w / 2 - 0.086) * s, 0.578, 0, 0.187, 0.552, 0.922, c);
      box(
        0,
        0.532,
        0.074,
        w - 0.35,
        0.149,
        0.674,
        m === "sofa" ? glass : steel,
      );
      return m === "recliner"
        ? "Electric recliner"
        : m === "seats"
          ? "Car seats"
          : "Sofa cushions";
    }
    case "fridge":
    case "flowerCooler":
    case "heater":
    case "sink":
    case "toilet": {
      if (m === "heater") {
        tube(0, 0.96, 0, 0.481, 1.92, white);
        for (const s of both)
          tube(0.24 * s, 2.023, 0, 0.074, 0.212, s < 0 ? red : blue);
        box(0, 0.576, 0.475, 0.29, 0.366, 0.041, dark);
        return "Water heater";
      }
      if (m === "sink") {
        base(1.21, 0.93, 0.863, white);
        box(0, 0.947, 0.016, 0.909, 0.052, 0.511, steel);
        tube(0, 1.13, -0.321, 0.047, 0.436, steel);
        box(0, 1.32, -0.183, 0.084, 0.074, 0.332, steel);
        return "Sink and tap";
      }
      if (m === "toilet") {
        box(0, 0.694, -0.348, 0.792, 0.783, 0.297, white);
        tube(0, 0.289, 0.115, 0.281, 0.578, white);
        ball(0, 0.53, 0.097, 0.843, 0.379, 0.914, white);
        tube(0, 0.716, 0.093, 0.305, 0.021, glass);
        return "Porcelain toilet";
      }
      box(0, 1, 0, 1.176, 2, 0.959, steel);
      box(0, 1.01, 0.481, 1.116, 1.917, 0.065, m === "fridge" ? white : glass);
      box(-0.419, 1.114, 0.538, 0.069, 0.523, 0.06, black);
      if (m === "fridge") box(0, 1.432, 0.53, 1.14, 0.045, 0.041, steel);
      else for (let i = 0; i < 3; i++) pot(0.08, 0.257 + 0.54 * i, 0.519, red);
      return m === "fridge" ? "Refrigerator" : "Flower cooler";
    }
    case "bag":
    case "brief":
    case "luggage":
    case "mailbag":
    case "bags":
    case "boxes":
    case "paperStack":
    case "coolerBox":
    case "hay":
    case "pickle": {
      if (m === "pickle") {
        tube(0, 0.529, 0, 0.454, 1.058, wood);
        for (const y of [0.139, 0.908]) tube(0, y, 0, 0.471, 0.069, dark);
        for (let j = -1; j <= 1; j++)
          ball(j * 0.218, 1.112, 0, 0.179, 0.276, 0.213, green, 0.35);
        return "Pickle barrel";
      }
      if (m === "mailbag" || m === "bag") {
        ball(0, 0.48, 0, 0.866, 0.977, 0.773, m === "mailbag" ? blue : tan);
        tube(0, 0.942, 0, 0.17, 0.183, wood);
        box(0, 0.57, 0.38, 0.313, 0.19, 0.024, white);
        return m === "mailbag" ? "Canvas mailbag" : "Property bag";
      }
      if (m === "brief") {
        table();
        box(0, 1.176, 0, 0.917, 0.572, 0.313, wood);
        ring(0, 1.459, 0, 0.112, dark);
        for (const s of both)
          box(s * 0.294, 1.187, 0.17, 0.08, 0.187, 0.032, yellow);
        return "Leather briefcase";
      }
      if (m === "coolerBox") {
        box(0, 0.295, 0, 1.176, 0.589, 0.752, blue);
        box(0, 0.652, 0, 1.216, 0.146, 0.794, white);
        return "Camping cooler";
      }
      for (let i = 0; i < 3; i++) {
        const x = i === 2 ? 0 : i - 0.5,
          y = i === 2 ? 0.883 : 0.3;
        const c =
          m === "paperStack"
            ? white
            : m === "hay"
              ? yellow
              : m === "luggage"
                ? colors[i]
                : tan;
        box(x, y, 0, 0.963, 0.565, 0.766, c);
        for (const s of both)
          box(
            x + s * 0.29,
            y,
            0,
            0.057,
            0.577,
            0.786,
            m === "hay" ? wood : steel,
          );
        if (m === "luggage") ring(x, y + 0.276, 0, 0.09, dark);
      }
      return (
        {
          hay: "Hay bales",
          boxes: "Packing boxes",
          bags: "Supply sacks",
          luggage: "Stacked luggage",
          paperStack: "Paper bundles",
        } as Record<string, string>
      )[m];
    }
    case "plant":
    case "pig":
    case "house":
    case "cart":
    case "checkout":
    case "wagon": {
      if (m === "plant") {
        tube(0, 0.26, 0, 0.344, 0.519, wood);
        for (let i = -2; i <= 2; i++)
          ball(i * 0.198, 1.006, 0, 0.315, 1.154, 0.359, green, -i * 0.316);
        return "Floor plant";
      }
      if (m === "house") {
        table();
        box(0, 1.166, 0, 1.063, 0.565, 0.649, tan);
        for (const s of both) {
          box(s * 0.281, 1.591, 0, 0.711, 0.086, 0.81, red, -s * 0.48);
          box(0.324 * s, 1.204, 0.334, 0.181, 0.167, 0.036, glass);
        }
        box(0, 1.093, 0.34, 0.201, 0.382, 0.031, wood);
        return "Model house";
      }
      if (m === "pig") {
        table();
        ball(0, 1.245, 0, 0.979, 0.713, 0.678, pink);
        ball(0.425, 1.212, 0.177, 0.324, 0.274, 0.267, red);
        disc(0.242, 1.333, 0.313, 0.037, 0.046, black);
        box(0, 1.596, 0, 0.243, 0.019, 0.044, black);
        return "Piggy bank";
      }
      if (m === "checkout") {
        base(1.962, 0.918, 0.911, mint);
        box(0, 0.941, 0, 1.86, 0.059, 0.75, dark);
        screen(0.522, 0.99, 0);
        box(0.082, 0.992, 0.11, 0.205, 0.034, 0.351, red);
        return "Checkout conveyor";
      }
      for (const s of both) wheel(s * 0.506, 0.199, 0.196, 0.193);
      box(0, 0.462, 0, 1.492, 0.24, 0.726, m === "wagon" ? red : steel);
      box(-0.723, 0.821, 0, 0.067, 0.823, 0.082, steel, 0.142);
      if (m === "wagon")
        for (let i = -1; i <= 1; i++) pot(i * 0.443, 0.59, 0, blue);
      else {
        for (let i = -4; i <= 4; i++)
          box(0.163 * i, 0.773, 0.328, 0.034, 0.544, 0.049, steel);
        box(0, 1.037, 0.321, 1.462, 0.052, 0.071, red);
      }
      return m === "wagon" ? "Garden wagon" : "Shopping cart";
    }
  }
}
