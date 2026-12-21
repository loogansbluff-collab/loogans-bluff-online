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
const bins: Record<string, [string, string, string]> = {
  cotton: ["Cotton ball jar", white, glass],
  teeth: ["Extracted teeth bowl", white, steel],
  litter: ["Litter tray", tan, blue],
  ink: ["Ink cups", black, pink],
  shavings: ["Bedding bin", tan, green],
  grain: ["Feed bin", yellow, oak],
  sand: ["Sand bin", tan, red],
  grounds: ["Used coffee grounds", wood, steel],
  cheese: ["Shredded cheese bin", yellow, steel],
  sugar: ["Powdered sugar bin", white, red],
  bones: ["Chicken bone bucket", white, red],
  gravel: ["Gravel hopper", steel, dark],
  rubber: ["Rubber scraps", black, steel],
  bolts: ["Nuts and bolts", steel, red],
  fittings: ["Pipe fittings", steel, blue],
  gold: ["Gold dust tray", yellow, dark],
  stones: ["Hot stones", dark, oak],
  leaves: ["Tobacco leaves", oak, wood],
  compost: ["Compost bin", wood, green],
  bait: ["Bait bucket", pink, mint],
  foam: ["Soap suds bucket", white, blue],
  laces: ["Shoelace bin", yellow, red],
  lost: ["Lost property tub", blue, steel],
  sale: ["Clearance bin", pink, yellow],
  promo: ["Promo merchandise", purple, red],
  tickets: ["Prize tickets", red, mint],
  potatoes: ["Potato sack", oak, tan],
  apples: ["Apple bin", red, green],
  fortune: ["Fortune cookie crate", tan, wood],
  sausage: ["Sausage tray", red, steel],
  iceTray: ["Ice", white, blue],
  receipts: ["Receipt bin", white, blue],
  pan: ["Oil drain pan", black, red],
  coins: ["Coin tray", yellow, steel],
  toys: ["Discount toy bin", red, blue],
};
export function food(k: Kit, m: string) {
  const {
    box,
    ball,
    tube,
    disc,
    ring,
    table,
    base,
    rack,
    bottle,
    tray,
    screen,
  } = k;
  if (bins[m]) {
    const [name, c, bin] = bins[m];
    const low = [
      "pan",
      "litter",
      "lost",
      "toys",
      "sale",
      "grain",
      "sand",
      "compost",
      "gravel",
      "rubber",
      "shavings",
    ].includes(m);
    const y = low ? 0 : 0.76;
    if (y) table(1.23, y, 0.86, steel);
    const bucket = ["bait", "bones", "foam", "potatoes", "cotton"].includes(m);
    if (bucket) tube(0, y + 0.26, 0, 0.411, 0.51, bin);
    else box(0, y + 0.207, 0, 1.12, 0.409, 0.737, bin);
    const top = y + (bucket ? 0.518 : 0.416);
    if (m === "pan") {
      box(0, top, 0, 1, 0.03, 0.62, black);
      return name;
    }
    const big = [
      "lost",
      "toys",
      "promo",
      "sale",
      "stones",
      "potatoes",
      "apples",
    ].includes(m);
    for (let i = 0; i < (big ? 13 : 30); i++) {
      const r = Math.sqrt((i + 0.5) / (big ? 13 : 30)),
        a = 2.4 * i,
        x = (bucket ? 0.32 : 0.45) * r * Math.cos(a),
        z = 0.278 * r * Math.sin(a),
        h = top + 0.103 * (1 - r);
      const col = ["toys", "promo", "sale", "lost", "ink", "tickets"].includes(
        m,
      )
        ? colors[i % 6]
        : c;
      if (["laces", "bolts", "fittings"].includes(m)) ring(x, h, z, 0.059, col);
      else if (["receipts", "tickets", "cheese", "rubber", "teeth"].includes(m))
        box(x, h, z, 0.119, 0.055, 0.079, col, a);
      else if (m === "ink" || m === "coins")
        tube(x, h, z, 0.059, m === "ink" ? 0.134 : 0.031, c);
      else if (m === "bones") {
        box(x, h, z, 0.198, 0.03, 0.027, c);
        for (const s of both) ball(x + s * 0.088, h, z, 0.046, 0.06, 0.064, c);
      } else
        ball(x, h, z, big ? 0.246 : 0.126, big ? 0.19 : 0.09, 0.138, col, a);
    }
    return name;
  }
  switch (m) {
    case "booth":
    case "table": {
      table(1.073, 0.804, 0.892, oak);
      if (m === "booth")
        for (const s of both) {
          box(s * 0.791, 0.254, 0, 0.469, 0.49, 0.92, red);
          box(s * 0.987, 0.66, 0, 0.14, 0.94, 0.92, red);
          box(s * 0.99, 1.04, 0, 0.15, 0.051, 0.932, white);
        }
      bottle(-0.127, 0.81, 0, red);
      bottle(0.115, 0.81, 0, yellow);
      return m === "booth"
        ? "Diner booth and condiments"
        : "Cafe table and condiments";
    }
    case "twinShake":
    case "soft":
    case "soda":
    case "mixer":
    case "grinder":
    case "mill":
    case "sewing":
    case "polish": {
      base(1.23, 0.805, 0.85, steel);
      box(0, 1.192, -0.201, 1.079, 0.776, 0.346, dark);
      const single = ["mixer", "mill", "grinder", "sewing", "polish"].includes(
        m,
      );
      if (single) {
        box(-0.353, 1.239, 0.068, 0.223, 0.796, 0.408, red);
        box(-0.047, 1.563, 0.068, 0.835, 0.219, 0.411, red);
        if (m === "sewing") {
          tube(0.219, 1.217, 0.108, 0.018, 0.48, steel);
          disc(-0.34, 1.58, 0.303, 0.168, 0.069, white);
          box(0.159, 0.839, 0.182, 0.627, 0.046, 0.346, blue);
        } else if (m === "polish") {
          disc(0.092, 1.124, 0.177, 0.257, 0.284, black);
          disc(0.092, 1.124, 0.331, 0.112, 0.04, steel);
        } else {
          tube(0.188, 1.031, 0.127, 0.233, 0.361, steel);
          tube(0.188, 1.354, 0.13, 0.039, 0.303, steel);
          if (m !== "mixer") {
            tube(-0.3, 1.792, 0, 0.237, 0.292, steel);
            disc(0.213, 1.363, 0.277, 0.124, 0.219, steel);
          }
        }
      } else {
        box(0, 1.619, 0, 1.128, 0.423, 0.617, m === "soft" ? pink : red);
        for (let i = -1; i <= 1; i++) {
          tube(i * 0.346, 1.347, 0.152, 0.062, 0.181, steel);
          tube(
            i * 0.346,
            0.982,
            0.136,
            0.116,
            0.331,
            m === "twinShake" ? steel : white,
          );
          disc(i * 0.346, 1.61, 0.327, 0.11, 0.04, [blue, yellow, mint][i + 1]);
        }
      }
      return (
        {
          twinShake: "Milkshake mixer",
          soft: "Soft serve machine",
          soda: "Soda fountain",
          mixer: "Dough mixer",
          grinder: "Meat grinder",
          mill: "Grain mill",
          sewing: "Sewing machine",
          polish: "Shoe polisher",
        } as Record<string, string>
      )[m];
    }
    case "griddle":
    case "wok":
    case "rice":
    case "fryer":
    case "block":
    case "knives": {
      base(1.55, 0.9, 0.893, m === "block" ? wood : steel);
      box(0, 1.049, -0.39, 1.504, 0.324, 0.081, steel);
      for (const s of both) {
        if (m === "fryer") {
          box(s * 0.351, 0.97, 0, 0.611, 0.163, 0.646, dark);
          box(s * 0.351, 1.041, 0, 0.54, 0.11, 0.54, oak);
          box(s * 0.351, 1.076, 0.362, 0.086, 0.081, 0.444, red);
        }
        if (m === "rice") {
          tube(s * 0.351, 1.12, 0, 0.288, 0.44, white);
          tube(s * 0.351, 1.35, 0, 0.294, 0.067, dark);
          tube(s * 0.351, 1.4, 0, 0.076, 0.088, black);
        }
        if (m === "wok") {
          ball(s * 0.35, 1, 0, 0.682, 0.277, 0.687, black);
          box(s * 0.35, 1.115, 0.328, 0.098, 0.072, 0.495, wood);
        }
        if (m === "griddle") {
          box(s * 0.356, 0.934, 0, 0.68, 0.062, 0.72, black);
          tube(s * 0.356, 0.986, 0, 0.193, 0.066, wood);
        }
        if (m === "block" || m === "knives") {
          box(s * 0.195, 1.07, 0, 0.153, 0.35, 0.067, steel, s * 0.38);
          box(s * 0.303, 1.319, 0, 0.078, 0.233, 0.059, black, s * 0.38);
        }
      }
      return (
        {
          griddle: "Flat top grill",
          wok: "Wok range",
          rice: "Rice cookers",
          fryer: "Twin deep fryer",
          block: "Chopping block",
          knives: "Butcher knives",
        } as Record<string, string>
      )[m];
    }
    case "roast":
    case "oven":
    case "ovenHome":
    case "furnace":
    case "washerHome":
    case "dishwasher": {
      const tall = m === "roast" || m === "oven" || m === "furnace",
        n = tall ? 2 : 1;
      box(0, 0.51 * n, 0, 1.43, 1.02 * n, 0.962, steel);
      for (let i = 0; i < n; i++) {
        if (m === "washerHome") {
          disc(0, 0.457, 0.496, 0.362, 0.061, dark);
          disc(0, 0.457, 0.532, 0.286, 0.048, glass);
        } else
          box(
            0,
            0.442 + i,
            0.496,
            1.237,
            0.641,
            0.058,
            m === "dishwasher" ? white : black,
          );
        for (let j = -2; j <= 2; j++)
          disc(j * 0.23, 0.883 + i, 0.51, 0.063, 0.07, j === -2 ? red : dark);
        if (m === "roast") {
          box(0, 0.426 + i, 0.54, 1.21, 0.039, 0.04, steel);
          for (const s of both)
            ball(s * 0.281, 0.443 + i, 0.551, 0.397, 0.311, 0.19, oak);
        }
        if (m === "oven") {
          disc(0, 0.447 + i, 0.535, 0.247, 0.03, oak);
          disc(0, 0.447 + i, 0.56, 0.201, 0.023, red);
        }
      }
      return (
        {
          roast: "Rotisserie",
          oven: "Pizza and bread oven",
          ovenHome: "Kitchen range",
          furnace: "Furnace controls",
          washerHome: "Front load washer",
          dishwasher: "Dishwasher",
        } as Record<string, string>
      )[m];
    }
    case "cones":
    case "burgers":
    case "fries":
    case "pizza":
    case "pizzas":
    case "bread":
    case "buns":
    case "pastries":
    case "donuts":
    case "cake":
    case "pie":
    case "chicken":
    case "meat":
    case "tubs":
    case "noodles":
    case "fish":
    case "lobster":
    case "produce": {
      base(1.71, 0.812, 1, m === "fish" || m === "lobster" ? blue : wood);
      if (m === "lobster") {
        box(0, 1.19, -0.438, 1.66, 0.802, 0.057, glass);
        box(0, 1.61, 0, 1.72, 0.103, 0.992, dark);
        for (const s of both) {
          box(s * 0.79, 1.18, 0.42, 0.052, 0.78, 0.062, steel);
          ball(s * 0.34, 1.043, 0, 0.27, 0.234, 0.591, red);
          for (const t of both) {
            ball(s * 0.34 + t * 0.174, 1.092, 0.235, 0.153, 0.152, 0.237, red);
            box(
              s * 0.34 + t * 0.142,
              1.194,
              0.299,
              0.016,
              0.258,
              0.017,
              red,
              t * 0.3,
            );
          }
        }
        return "Live lobster tank";
      }
      if (m === "pizzas") {
        for (let i = 0; i < 5; i++) {
          box(0, 0.89 + i * 0.147, 0, 1.02, 0.135, 0.846, white);
          box(0, 0.898 + i * 0.147, 0.43, 0.71, 0.055, 0.017, red);
        }
        return "Pizza delivery boxes";
      }
      if (m === "cake") {
        for (let i = 0; i < 3; i++) {
          tube(
            0,
            0.918 + i * 0.203,
            0,
            0.466 - i * 0.106,
            0.204,
            i % 2 ? pink : white,
          );
        }
        return "Tiered cake stand";
      }
      if (m === "pizza" || m === "pie") {
        for (const s of both) {
          tube(s * 0.401, 0.902, 0, 0.364, 0.152, oak);
          tube(s * 0.401, 0.983, 0, 0.319, 0.039, m === "pie" ? wood : yellow);
          for (let i = 0; i < 6; i++)
            tube(
              s * 0.401 + 0.208 * Math.cos(i * 1.047),
              1.011,
              0.207 * Math.sin(i * 1.047),
              0.06,
              0.024,
              m === "pie" ? tan : red,
            );
        }
        return m === "pizza" ? "Pizza counter" : "Pie case";
      }
      for (let i = 0; i < 6; i++) {
        const x = ((i % 3) - 1) * 0.534,
          z = i < 3 ? -0.227 : 0.227;
        if (m === "fish") {
          ball(x, 0.953, z, 0.393, 0.173, 0.186, steel);
          box(x - 0.188, 0.966, z, 0.104, 0.161, 0.116, blue, 0.67);
          disc(x + 0.108, 0.978, z + 0.09, 0.021, 0.014, black);
        }
        if (m === "fries") {
          box(x, 1, z, 0.281, 0.347, 0.175, red);
          for (let j = -2; j <= 2; j++)
            box(
              x + j * 0.061,
              1.213,
              z,
              0.05,
              0.128 + Math.abs(j) * 0.071,
              0.056,
              yellow,
              -j * 0.119,
            );
        }
        if (m === "burgers") {
          for (let j = 0; j < 4; j++)
            tube(
              x,
              0.858 + j * 0.074,
              z,
              0.174,
              0.073,
              [oak, wood, green, oak][j],
            );
        }
        if (m === "cones") {
          tube(x, 1, z, 0.091, 0.356, oak);
          ball(x, 1.233, z, 0.282, 0.249, 0.277, i % 2 ? pink : white);
        }
        if (m === "tubs" || m === "noodles") {
          tube(x, 0.947, z, 0.194, 0.271, white);
          ball(
            x,
            1.095,
            z,
            0.364,
            0.127,
            0.352,
            m === "tubs" ? colors[i] : yellow,
          );
        }
        if (m === "donuts") ring(x, 1.018, z, 0.16, [pink, wood, tan][i % 3]);
        if (
          ["chicken", "meat", "produce", "bread", "pastries", "buns"].includes(
            m,
          )
        )
          ball(
            x,
            0.977,
            z,
            0.423,
            0.253,
            0.32,
            m === "produce"
              ? i % 2
                ? red
                : green
              : m === "meat"
                ? red
                : m === "bread"
                  ? tan
                  : oak,
          );
      }
      if (["donuts", "bread", "pastries", "buns", "meat"].includes(m)) {
        for (const s of both)
          box(0.813 * s, 1.049, 0, 0.061, 0.542, 0.905, steel);
        box(0, 1.328, 0, 1.7, 0.067, 1, white);
      }
      return (
        {
          cones: "Waffle cone stand",
          burgers: "Burger counter",
          fries: "French fry station",
          bread: "Bread case",
          buns: "Bun rack",
          pastries: "Pastry case",
          donuts: "Donut display",
          chicken: "Chicken delivery counter",
          meat: "Meat counter",
          tubs: "Ice cream tubs",
          noodles: "Noodle bowls",
          fish: "Fish display",
          produce: "Produce stand",
        } as Record<string, string>
      )[m];
    }
  }
}
