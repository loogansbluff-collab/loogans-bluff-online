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
export function office(k: Kit, m: string) {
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
  } = k;
  switch (m) {
    case "desk":
    case "monitorDesk":
    case "radioDesk":
    case "recorder":
    case "adding":
    case "postage":
    case "console":
    case "mic":
    case "scales":
    case "papers": {
      table(1.83, 0.84, 0.92, wood);
      box(-0.602, 0.404, 0, 0.503, 0.806, 0.771, oak);
      for (const y of [0.25, 0.63])
        box(-0.602, y, 0.4, 0.231, 0.032, 0.045, dark);
      if (
        m === "mic" ||
        m === "radioDesk" ||
        m === "console" ||
        m === "recorder"
      ) {
        tube(-0.55, 1.202, 0, 0.034, 0.724, steel);
        tube(-0.55, 1.636, 0, 0.114, 0.322, dark);
        ring(-0.55, 1.661, 0, 0.213, steel);
        box(0.196, 0.953, 0.04, 1.05, 0.207, 0.638, dark);
        for (let j = 0; j < 7; j++) {
          box(-0.22 + j * 0.139, 1.065, 0.09, 0.028, 0.02, 0.405, steel);
          box(
            -0.22 + j * 0.139,
            1.085,
            0.044 + (j % 3) * 0.081,
            0.092,
            0.038,
            0.073,
            colors[j],
          );
        }
        if (m === "radioDesk" || m === "recorder") {
          tube(0.56, 1.385, -0.201, 0.017, 0.744, dark);
          box(0.188, 1.192, -0.192, 0.58, 0.137, 0.08, mint);
        }
        if (m === "console") screen(0.126, 1.07, -0.273, mint);
      } else if (m === "scales") {
        tube(0, 1.404, 0, 0.039, 1.125, yellow);
        box(0, 1.924, 0, 1.347, 0.068, 0.07, yellow);
        for (const s of both) {
          tube(s * 0.539, 1.612, 0, 0.014, 0.619, yellow);
          tube(s * 0.539, 1.289, 0, 0.245, 0.06, yellow);
        }
      } else if (m === "postage" || m === "adding") {
        box(0, 1.017, 0, 0.68, 0.34, 0.583, steel);
        box(0, 1.232, -0.169, 0.621, 0.171, 0.183, dark);
        box(0, 1.227, -0.072, 0.51, 0.103, 0.02, mint);
        for (let i = 0; i < 5; i++)
          box(
            (i - 2) * 0.103,
            1.207,
            0.129,
            0.076,
            0.04,
            0.14,
            i === 4 ? red : black,
          );
        box(0.61, 1.002, 0, 0.445, 0.321, 0.46, m === "postage" ? tan : white);
      } else if (m === "papers") {
        for (let j = 0; j < 4; j++) {
          box((j - 1.5) * 0.419, 0.966, 0, 0.389, 0.236, 0.511, white);
          box((j - 1.5) * 0.419, 1.09, 0, 0.043, 0.018, 0.509, red);
        }
      } else {
        screen(0.196, 0.84, -0.145, m === "monitorDesk" ? mint : glass);
        box(0.18, 0.869, 0.23, 0.58, 0.054, 0.193, black);
        pot(-0.622, 0.84, -0.065);
        if (m === "monitorDesk") ring(0.708, 1.041, 0.03, 0.172, black);
      }
      return (
        {
          desk: "Office desk with computer",
          monitorDesk: "Ankle monitor station",
          radioDesk: "Radio dispatch desk",
          recorder: "Dictation recorder",
          adding: "Adding machine",
          postage: "Postage meter",
          console: "Mixing console",
          mic: "Studio microphone",
          scales: "Scales of justice",
          papers: "Newspaper bundles",
        } as Record<string, string>
      )[m];
    }
    case "badge":
    case "listings":
    case "map":
    case "flash":
    case "keys":
    case "menu":
    case "prints":
    case "tools":
    case "panel":
    case "breaker":
    case "score":
    case "evidence":
    case "mirror":
    case "backdrop":
    case "hooks":
    case "neon": {
      const w = 1.88;
      base(w, 0.693, 0.603, dark);
      box(0, 1.401, -0.176, w, 1.448, 0.12, wood);
      box(
        0,
        1.398,
        -0.1,
        w - 0.096,
        1.334,
        0.04,
        m === "mirror" || m === "backdrop" ? glass : m === "map" ? tan : dark,
      );
      if (
        m === "map" ||
        m === "evidence" ||
        m === "flash" ||
        m === "prints" ||
        m === "listings"
      ) {
        for (let i = 0; i < 6; i++) {
          const x = ((i % 3) - 1) * 0.548,
            y = i < 3 ? 1.09 : 1.709;
          if (m === "map") {
            ball(x, y, -0.067, 0.399, 0.453, 0.058, green, i);
            box(x, y, -0.015, 0.494, 0.043, 0.013, red, 0.58);
            continue;
          }
          box(x, y, -0.056, 0.455, 0.549, 0.041, white);
          if (m === "flash") {
            ring(x, y, -0.015, 0.14, red);
            box(x, y, -0.005, 0.321, 0.045, 0.026, dark, 0.72);
          } else {
            box(x, y + 0.051, -0.026, 0.363, 0.273, 0.031, colors[i]);
            box(x, y - 0.159, -0.022, 0.273, 0.024, 0.02, dark);
          }
          if (m === "evidence") box(x, y, 0, 0.737, 0.02, 0.016, red, 0.815);
        }
      } else if (m === "badge") {
        disc(0, 1.423, -0.036, 0.506, 0.09, yellow);
        disc(0, 1.423, 0.022, 0.339, 0.046, blue);
        for (let i = 0; i < 3; i++)
          box(0, 1.423, 0.052, 0.578, 0.078, 0.024, yellow, i * 1.047);
      } else if (m === "neon") {
        for (let i = -1; i <= 1; i++) {
          ring(i * 0.465, 1.42, 0.02, 0.206, i ? pink : mint);
          disc(i * 0.465, 1.42, 0, 0.063, 0.04, white);
        }
      } else if (m === "tools" || m === "keys" || m === "hooks") {
        for (let i = 0; i < 7; i++) {
          const x = (i - 3) * 0.233;
          if (m === "tools") {
            box(x, 1.348, 0, 0.073, 0.731, 0.087, i % 2 ? red : oak);
            box(x, 1.701, 0, 0.203, 0.16, 0.113, steel);
          } else {
            ring(x, 1.658, 0, 0.091, steel);
            box(x, 1.439, 0, 0.035, 0.352, 0.048, steel);
            box(x + 0.04, 1.292, 0, 0.094, 0.05, 0.046, yellow);
            if (m === "hooks") ball(x, 1.152, 0, 0.181, 0.444, 0.186, red);
          }
        }
      } else if (m === "backdrop") {
        for (const s of both)
          box(0.8 * s, 1.381, 0, 0.237, 1.483, 0.16, purple);
      } else if (m !== "mirror") {
        for (let i = 0; i < 20; i++) {
          const x = ((i % 5) - 2) * 0.315,
            y = 0.974 + Math.floor(i / 5) * 0.291;
          if (m === "score") disc(x, y, 0, 0.103, 0.07, i % 4 ? white : red);
          else {
            box(x, y, 0, 0.177, 0.17, 0.133, steel);
            box(x, y, 0.08, 0.082, 0.134, 0.048, i % 3 ? black : red);
          }
        }
      }
      return (
        {
          badge: "Police badge display",
          listings: "Property listings",
          map: "Route map",
          flash: "Tattoo flash art",
          keys: "Key board",
          menu: "Menu board",
          prints: "Photo proof board",
          tools: "Tool pegboard",
          panel: "Electrical enclosure",
          breaker: "Circuit breakers",
          score: "Bingo board",
          evidence: "Evidence board",
          mirror: "Fitting mirror",
          backdrop: "Photo backdrop",
          hooks: "Butcher hooks",
          neon: "Neon billiard rings",
        } as Record<string, string>
      )[m];
    }
    case "cell":
    case "shutter":
    case "teller":
    case "slots":
    case "vote":
    case "ballot":
    case "podium": {
      const tall = m === "cell" || m === "shutter";
      base(
        tall ? 1.94 : 1.54,
        tall ? 0.14 : 1,
        0.831,
        m === "podium" ? wood : steel,
      );
      if (m === "cell") {
        for (let i = -5; i <= 5; i++)
          tube(i * 0.168, 1.1, 0, 0.038, 2.15, dark);
        box(0, 2.155, 0, 1.93, 0.089, 0.145, dark);
        box(0.531, 1, 0, 0.293, 0.204, 0.15, steel);
      }
      if (m === "shutter") {
        for (let i = 0; i < 13; i++)
          box(0, 0.19 + i * 0.15, 0, 1.87, 0.143, 0.213, i % 2 ? blue : steel);
        box(0, 0.341, 0.127, 0.37, 0.089, 0.091, black);
      }
      if (m === "slots")
        for (let i = 0; i < 12; i++) {
          const x = ((i % 4) - 1.5) * 0.364,
            y = 1.126 + Math.floor(i / 4) * 0.286;
          box(x, y, 0, 0.343, 0.267, 0.551, blue);
          box(x, y, 0.282, 0.18, 0.039, 0.018, dark);
        }
      if (m === "teller") {
        for (const s of both)
          box(0.69 * s, 1.532, 0, 0.082, 1.076, 0.263, dark);
        box(0, 2, 0, 1.511, 0.107, 0.284, dark);
        box(0, 1.615, 0, 1.27, 0.643, 0.058, glass);
        disc(0, 1.53, 0.05, 0.141, 0.04, steel);
      }
      if (m === "podium") {
        disc(0, 0.61, 0.413, 0.26, 0.054, yellow);
        tube(0, 1.22, 0, 0.03, 0.443, dark);
        ball(0, 1.46, 0, 0.14, 0.213, 0.14, black);
      }
      if (m === "vote") screen(0, 1, 0, blue);
      if (m === "ballot") {
        box(0, 1.23, 0, 0.94, 0.452, 0.723, white);
        box(0, 1.472, 0, 0.424, 0.02, 0.043, black);
        box(0, 1.536, 0, 0.34, 0.159, 0.02, red);
      }
      return (
        {
          cell: "Holding cell bars",
          shutter: "Storage unit shutter",
          teller: "Teller window",
          slots: "Parcel lockers",
          vote: "Voting machine",
          ballot: "Ballot box",
          podium: "Council podium",
        } as Record<string, string>
      )[m];
    }
    case "atm":
    case "ticket":
    case "tokens":
    case "news":
    case "shred":
    case "press":
    case "cleaner":
    case "atmBank": {
      const h = m === "press" ? 1.43 : m === "cleaner" ? 1.16 : 1.81;
      base(1.11, h, 0.88, m === "news" ? red : blue);
      box(0, h * 0.67, 0.423, 0.878, h * 0.42, 0.085, dark);
      box(
        0,
        h * 0.7,
        0.47,
        0.738,
        h * 0.244,
        0.03,
        m === "news" ? white : glass,
      );
      box(0, 0.493, 0.439, 0.618, 0.12, 0.07, black);
      if (m === "press" || m === "shred") {
        box(0, h + 0.128, 0, 0.753, 0.31, 0.077, white);
        box(0, h + 0.05, 0, 0.893, 0.07, 0.199, dark);
      }
      if (m === "tokens") ring(0, 1.239, 0.5, 0.191, yellow);
      return (
        {
          atm: "ATM",
          ticket: "Ticket dispenser",
          tokens: "Token dispenser",
          news: "Newspaper box",
          shred: "Shredder",
          press: "Printing press",
          cleaner: "Jewellery cleaner",
        } as Record<string, string>
      )[m];
    }
    case "lamp":
    case "lights":
    case "flag":
    case "rope":
    case "globe":
    case "umbrella":
    case "camera": {
      tube(0, 0.05, 0, 0.39, 0.099, dark);
      tube(0, 0.84, 0, 0.046, 1.683, steel);
      if (m === "lamp") {
        tube(0, 1.577, 0, 0.392, 0.462, tan);
      }
      if (m === "lights") {
        box(0, 1.61, 0, 0.883, 0.774, 0.32, black);
        box(0, 1.61, 0.17, 0.784, 0.689, 0.032, white);
      }
      if (m === "flag") {
        box(0.438, 1.61, 0, 0.875, 0.637, 0.048, red);
        box(0.438, 1.61, 0.032, 0.47, 0.643, 0.032, white);
        disc(0.438, 1.61, 0.059, 0.142, 0.036, red);
        tube(0, 1.883, 0, 0.044, 0.473, yellow);
      }
      if (m === "rope") {
        for (const s of both) {
          tube(0.641 * s, 0.543, 0, 0.042, 1.077, yellow);
          tube(0.641 * s, 0.072, 0, 0.176, 0.143, dark);
          box(0.32 * s, 0.937, 0, 0.683, 0.074, 0.077, red, s * 0.27);
        }
      }
      if (m === "globe") {
        ball(0, 1.39, 0, 1, 1, 1, blue);
        ring(0, 1.39, 0, 0.585, steel);
        ball(0.15, 1.43, 0.441, 0.331, 0.449, 0.161, green, 0.6);
        ball(-0.243, 1.61, 0.406, 0.242, 0.211, 0.179, green);
      }
      if (m === "umbrella") {
        tube(0, 0.365, 0, 0.247, 0.726, wood);
        for (const s of both)
          tube(s * 0.127, 1.06, 0, 0.09, 0.831, blue, s * 0.15);
      }
      if (m === "camera") {
        box(0, 1.48, 0, 0.647, 0.398, 0.301, dark);
        disc(0, 1.488, 0.273, 0.162, 0.339, black);
        disc(0, 1.488, 0.459, 0.124, 0.02, blue);
        for (const s of both)
          tube(s * 0.259, 0.677, 0, 0.034, 1.423, steel, s * 0.394);
      }
      return (
        {
          lamp: "Standing lamp",
          lights: "Studio softbox",
          flag: "Flag stand",
          rope: "Queue barrier",
          globe: "Globe",
          umbrella: "Umbrella stand",
          camera: "Tripod camera",
        } as Record<string, string>
      )[m];
    }
  }
}
