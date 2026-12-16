import {
  BoxGeometry,
  BufferGeometry,
  Color,
  CylinderGeometry,
  Float32BufferAttribute,
  IcosahedronGeometry,
  TorusGeometry,
} from "three";

// Local dimensions in centimetres. Bake each prop into one vertex-coloured
// mesh so the town doesn't issue a draw call for every bolt, leg and wheel.
export function buildExterior(kind: string) {
  const positions: number[] = [],
    colors: number[] = [];
  const ink = 0x202839,
    steel = 0x9caab5,
    white = 0xfaf3db,
    red = 0xd73738,
    blue = 0x2074bb,
    gold = 0xffbc27,
    wood = 0x985731,
    pine = 0xd2995d,
    green = 0x329568,
    pink = 0xee5988,
    glass = 0x65cee4,
    black = 0x16191e,
    purple = 0x904abe,
    orange = 0xf16a27;
  const pi = Math.PI;
  function add(g: BufferGeometry, c: number, x: number, y: number, z: number, angle = 0, tilt = 0) {
    g.rotateX(tilt);
    g.rotateZ(angle);
    g.translate(x, y, z);
    const a = g.attributes.position,
      rgb = new Color(c);
    for (let i = 0; i < (g.index?.count ?? a.count); i++) {
      const j = g.index ? g.index.getX(i) : i;
      positions.push(a.getX(j), a.getY(j), a.getZ(j));
      colors.push(rgb.r, rgb.g, rgb.b);
    }
    g.dispose();
  }
  function box(c: number, x: number, y: number, z: number, w: number, h: number, d: number, a = 0, t = 0) {
    add(new BoxGeometry(w, h, d), c, x, y, z, a, t);
  }
  function drum(c: number, x: number, y: number, z: number, r: number, h: number, top = r, a = 0, t = 0) {
    add(new CylinderGeometry(top, r, h, 14), c, x, y, z, a, t);
  }
  function ball(c: number, x: number, y: number, z: number, r: number, h = r, d = r) {
    add(new IcosahedronGeometry(1, 1).scale(r, h, d), c, x, y, z);
  }
  function ring(c: number, x: number, y: number, z: number, r: number, t = 4, flat = false) {
    add(new TorusGeometry(r, t, 6, 18), c, x, y, z, 0, flat ? pi / 2 : 0);
  }
  function disc(c: number, x: number, y: number, z: number, r: number, d = 4) {
    drum(c, x, y, z, r, d, r, 0, pi / 2);
  }
  function pair(f: (s: number) => void) {
    f(-1);
    f(1);
  }
  function row(n: number, step: number, f: (x: number, i: number) => void) {
    for (let i = 0; i < n; i++) f((i - (n - 1) / 2) * step, i);
  }
  function base(w = 72, d = 55) {
    box(ink, 0, 6, 0, w, 12, d);
    box(steel, 0, 14, 0, w + 4, 5, d + 4);
  }
  function post(h = 118, c = steel) {
    drum(ink, 0, 5, 0, 18, 10);
    drum(c, 0, h / 2, 0, 5, h);
  }
  function wheels(w = 43, r = 14, z = 24) {
    pair((s) =>
      pair((k) => {
        disc(black, s * w, r, k * z, r, 8);
        disc(steel, s * w, r, k * (z + 5), r * 0.48);
      }),
    );
  }
  function legs(w = 40, h = 60, d = 22, c = wood) {
    pair((s) => pair((k) => box(c, s * w, h / 2, k * d, 6, h, 6)));
  }
  function board(c: number, w = 90, h = 64, y = 110) {
    box(ink, 0, y, 0, w + 7, h + 7, 10);
    box(c, 0, y, 6, w, h, 4);
  }
  function machine(c: number, w = 68, h = 130, d = 54) {
    box(ink, 0, 5, 0, w + 2, 10, d + 2);
    box(c, 0, h / 2 + 5, 0, w, h, d);
    box(ink, 0, h + 6, 0, w + 4, 6, d + 4);
  }
  function roof(c: number, y: number, w = 100) {
    pair((s) => box(c, (25 * s * w) / 100, y, 0, w * 0.61, 7, 80, -s * 0.52));
  }
  function cross(c: number, y: number, z: number) {
    box(c, 0, y, z, 13, 42, 3);
    box(c, 0, y, z, 42, 13, 3);
  }
  function awning(c: number, y: number) {
    pair((s) => box(steel, s * 49, y / 2, -20, 4, y, 4));
    row(7, 15, (x, i) => {
      box(i % 2 ? white : c, x, y, 0, 15, 8, 74, 0, 0.18);
      box(i % 2 ? white : c, x, y - 10, 35, 15, 12, 5);
    });
  }
  function bike(c: number) {
    pair((s) => {
      ring(ink, 46 * s, 24, 0, 21, 4);
      disc(steel, 46 * s, 24, 0, 6);
    });
    box(c, 0, 34, 0, 90, 7, 6);
    box(c, 39, 52, 0, 6, 65, 6, 0.22);
    box(ink, 31, 84, 0, 7, 6, 40);
    box(ink, -22, 62, 0, 28, 7, 17);
    box(c, -22, 47, 0, 6, 27, 6);
  }
  function basket(c: number, y: number) {
    box(c, 0, y, 0, 88, 9, 54);
    pair((s) => {
      box(c, s * 42, y + 15, 0, 5, 32, 55);
      box(c, 0, y + 15, 25 * s, 88, 31, 5);
    });
  }
  function flower(x: number, y: number, z: number, c: number) {
    drum(green, x, y - 13, z, 2, 27);
    for (let j = 0; j < 5; j++) ball(c, x + 7 * Math.cos(j * 1.257), y + 7 * Math.sin(j * 1.257), z, 6);
    ball(gold, x, y, z + 4, 5);
  }
  function letters(text: string, y: number, z: number, size: number) {
    labels.push({ text, y, z, size });
  }
  const labels: { text: string; y: number; z: number; size: number }[] = [];
  switch (kind) {
    case "keg":
      drum(steel, 0, 41, 0, 32, 82);
      [5, 25, 56, 79].forEach((y) => drum(white, 0, y, 0, 34, 5));
      drum(ink, 0, 85, 0, 8, 7);
      box(gold, 0, 93, 0, 28, 6, 6);
      break;
    case "ashtray":
      drum(ink, 0, 24, 0, 21, 48, 16);
      drum(steel, 0, 60, 0, 16, 24, 6);
      drum(ink, 0, 88, 0, 6, 32);
      drum(steel, 0, 105, 0, 14, 8, 12);
      disc(black, 0, 106, 13, 4);
      break;
    case "compressor":
      wheels(31, 10, 20);
      drum(red, 0, 37, 0, 24, 78, 24, pi / 2);
      pair((s) => ball(red, 39 * s, 37, 0, 10, 24, 24));
      box(ink, 0, 69, 0, 43, 20, 30);
      disc(steel, 0, 72, 17, 10);
      disc(white, 0, 72, 20, 7);
      box(black, 0, 72, 23, 2, 10, 2, -0.4);
      ring(ink, -31, 66, 17, 17, 3);
      break;
    case "meter":
      post(130);
      drum(steel, 0, 112, 0, 12, 28, 17);
      disc(ink, 0, 139, 0, 24, 18);
      disc(white, 0, 139, 10, 19);
      box(red, 0, 144, 14, 3, 21, 2, 0.4);
      box(black, 0, 110, 16, 14, 4, 4);
      break;
    case "barricade":
      pair((s) => {
        box(steel, s * 54, 40, 0, 7, 80, 8);
        box(ink, s * 54, 5, 0, 20, 10, 54);
        ball(orange, s * 54, 87, 0, 9);
      });
      box(white, 0, 53, 0, 142, 32, 8);
      row(6, 22, (x) => box(orange, x, 53, 5, 12, 31, 3, -0.45));
      break;
    case "wanted":
      pair((s) => box(wood, s * 36, 75, 0, 8, 150, 8));
      board(pine, 87, 98, 99);
      box(white, 0, 98, 10, 66, 86, 2);
      letters("WANTED", 128, 12, 13);
      disc(ink, 0, 97, 13, 14);
      ball(ink, 0, 72, 12, 24, 11, 4);
      break;
    case "dropbox":
      machine(blue, 55, 91, 42);
      box(steel, 0, 85, 26, 51, 13, 14, 0, 0.3);
      box(ink, 0, 79, 24, 44, 4, 6);
      letters("DROP", 53, 22, 12);
      break;
    case "wheelchair":
      pair((s) => {
        ring(black, -10, 32, s * 30, 29, 4);
        disc(steel, -10, 32, s * 30, 7);
        for (let j = 0; j < 5; j++) box(steel, -10, 32, s * 30, 2, 55, 2, (j * pi) / 5);
        disc(ink, 37, 9, s * 20, 9);
        box(steel, 30, 25, s * 20, 4, 41, 4, 0.34);
        box(steel, 0, 67, s * 24, 44, 4, 4);
        box(steel, -26, 58, s * 24, 4, 87, 4, 0.08);
      });
      box(blue, 0, 48, 0, 52, 7, 52);
      box(blue, -26, 77, 0, 6, 43, 50);
      box(ink, 47, 13, 0, 21, 4, 40);
      break;
    case "ambulance":
      post(135);
      board(white, 74, 86, 126);
      cross(red, 139, 10);
      letters("AMBULANCE", 102, 10, 11);
      break;
    case "flag":
      post(232);
      ball(gold, 0, 235, 0, 7);
      box(red, 42, 195, 0, 84, 52, 4);
      box(white, 42, 195, 0, 45, 53, 5);
      box(red, 42, 195, 4, 22, 22, 3, 0.78);
      break;
    case "monument":
      base(91, 75);
      drum(steel, 0, 81, 0, 44, 132, 23, 0.0);
      drum(white, 0, 167, 0, 25, 40, 0);
      box(gold, 0, 65, 40, 35, 26, 5);
      break;
    case "atm":
      machine(ink, 80, 150);
      box(blue, 0, 109, 28, 73, 76, 8);
      box(glass, 0, 114, 33, 44, 26, 3);
      box(steel, 0, 83, 38, 60, 6, 24, 0, 0.26);
      box(black, 0, 57, 28, 42, 6, 4);
      letters("ATM", 138, 34, 17);
      break;
    case "safe":
      machine(steel, 86, 89, 63);
      box(ink, 0, 50, 33, 74, 74, 6);
      box(steel, 0, 50, 37, 68, 68, 4);
      ring(ink, 0, 47, 43, 18);
      row(3, 1, (_, i) => box(black, 0, 47, 43, 4, 38, 4, (i * pi) / 3));
      box(ink, 0, 77, 41, 42, 6, 4);
      break;
    case "cart":
      wheels(38, 9, 23);
      box(steel, 0, 19, 0, 87, 5, 46);
      pair((s) => {
        box(steel, -39, 59, s * 23, 5, 89, 5, 0.15);
        row(4, 10, (_, i) => box(steel, 2, 49 + 10 * i, s * 23, 93, 3, 3));
        row(9, 11, (x) => box(steel, x + 2, 64, s * 23, 2, 34, 2));
      });
      box(red, -46, 101, 0, 8, 7, 56);
      box(steel, 0, 48, 0, 89, 4, 48);
      break;
    case "gumball":
      drum(red, 0, 30, 0, 29, 60, 21);
      disc(steel, 0, 35, 23, 12);
      box(black, 0, 13, 28, 17, 9, 3);
      ball(glass, 0, 88, 0, 33);
      row(5, 11, (x, i) =>
        row(3, 13, (_, j) =>
          ball([red, gold, blue, green, pink][(i + 2 * j) % 5], x, 73 + j * 12, 28 - (x * x) / 44, 7),
        ),
      );
      drum(red, 0, 119, 0, 20, 9, 13);
      break;
    case "forsale":
      box(white, -40, 79, 0, 9, 158, 9);
      box(white, 0, 137, 0, 110, 9, 9);
      pair((s) => box(ink, s * 23, 125, 0, 2, 20, 3));
      board(red, 75, 46, 94);
      letters("FOR SALE", 94, 9, 14);
      break;
    case "listings":
      post();
      board(blue, 104, 86);
      row(3, 32, (x) =>
        pair((s) => {
          box(white, x, 110 + s * 19, 10, 27, 32, 2);
          box(glass, x, 116 + s * 19, 12, 22, 14, 1);
          box(ink, x, 102 + s * 19, 12, 16, 3, 1);
        }),
      );
      break;
    case "jack":
      wheels(40, 8, 17);
      box(red, 0, 15, 0, 98, 15, 37);
      box(steel, 14, 31, 0, 58, 11, 22, 0.42);
      drum(ink, 40, 48, 0, 13, 9);
      box(red, -51, 59, 0, 6, 100, 6, 0.25);
      box(black, -62, 103, 0, 9, 24, 9, 0.25);
      break;
    case "hoist":
      wheels(49, 7, 26);
      pair((s) => box(orange, 0, 15, s * 25, 110, 9, 9));
      box(orange, -47, 90, 0, 11, 159, 11);
      box(orange, 0, 165, 0, 118, 11, 12, 0.15);
      box(steel, -19, 108, 0, 8, 119, 8, -0.46);
      drum(ink, 50, 145, 0, 2, 50);
      ring(ink, 50, 113, 0, 9, 3);
      break;
    case "hay":
      box(gold, 0, 36, 0, 114, 72, 74);
      pair((s) => box(wood, s * 31, 36, 0, 4, 74, 76));
      row(7, 8, (_, i) => box(pine, 0, 10 + i * 8, 38, 112, 2, 2));
      break;
    case "trough":
      legs(46, 24);
      box(steel, 0, 37, 0, 124, 40, 58);
      box(glass, 0, 58, 0, 113, 3, 49);
      pair((s) => box(ink, s * 45, 37, 0, 6, 42, 60));
      break;
    case "picnic":
      legs(45, 68);
      box(pine, 0, 69, 0, 134, 8, 48);
      pair((s) => {
        box(wood, 0, 37, s * 39, 130, 7, 18);
        box(wood, 45 * s, 31, 0, 9, 9, 90);
      });
      break;
    case "menu":
      pair((s) => box(wood, s * 35, 50, 0, 7, 102, 7));
      board(0x183b32, 68, 83, 62);
      letters("MENU", 89, 9, 17);
      row(4, 1, (_, i) => box(white, 0, 68 - i * 11, 10, 48 - i * 4, 2, 2));
      break;
    case "luggage":
      wheels(42, 9, 26);
      box(red, 0, 21, 0, 106, 10, 60);
      pair((s) => drum(gold, s * 46, 84, 0, 3, 122));
      box(gold, 0, 145, 0, 98, 6, 6);
      ball(gold, 0, 153, 0, 7);
      box(wood, -16, 46, 0, 69, 39, 46);
      box(pine, 5, 79, 0, 57, 25, 40);
      break;
    case "icebox":
      machine(white, 122, 102, 65);
      pair((s) => {
        box(blue, s * 29, 54, 34, 53, 84, 5);
        box(glass, s * 29, 54, 37, 44, 74, 3);
      });
      letters("ICE", 59, 41, 37);
      break;
    case "corral":
      pair((s) => {
        pair((k) => drum(steel, s * 58, 43, k * 30, 4, 86));
        box(steel, 0, 83, s * 30, 120, 7, 7);
      });
      box(blue, 0, 83, -30, 85, 30, 8);
      letters("CARTS", 83, -25, 17);
      break;
    case "produce":
      legs();
      basket(wood, 58);
      row(5, 16, (x, i) => row(3, 14, (z) => ball([red, orange, green][i % 3], x, 90, z, 9)));
      awning(green, 152);
      break;
    case "prescription":
      machine(white, 76, 142);
      cross(green, 117, 29);
      row(3, 24, (x) => row(3, 23, (y) => box(blue, x, 49 + y, 29, 21, 20, 5)));
      break;
    case "bikeRack":
      pair((s) => box(steel, s * 48, 5, 0, 10, 10, 70));
      row(4, 32, (x) => ring(steel, x, 35, 0, 29, 4));
      break;
    case "hydrant":
      drum(red, 0, 44, 0, 17, 88);
      [8, 76].forEach((y) => drum(ink, 0, y, 0, 22, 6));
      ball(red, 0, 84, 0, 21, 16, 21);
      drum(gold, 0, 98, 0, 6, 9);
      drum(red, 0, 55, 0, 12, 67, 12, pi / 2);
      disc(steel, 0, 51, 18, 11, 12);
      break;
    case "hose":
      post(79);
      disc(red, 0, 83, 0, 37, 18);
      [12, 21, 30].forEach((r) => ring(white, 0, 83, 11, r, 4));
      box(white, 34, 51, 11, 7, 66, 7);
      box(ink, 34, 18, 11, 11, 19, 10);
      break;
    case "mailbox":
      legs(26, 33, 19, ink);
      box(red, 0, 79, 0, 69, 100, 52);
      drum(red, 0, 128, 0, 26, 69, 26, pi / 2);
      box(black, 0, 112, 27, 49, 8, 4);
      letters("POST", 73, 28, 15);
      break;
    case "parcels":
      machine(blue, 105, 151);
      row(3, 33, (x, i) =>
        row(4, 35, (y, j) => {
          box(i === 1 && j === 2 ? gold : steel, x, 79 + y, 30, 30, 32, 6);
          box(ink, x + 9, 80 + y, 34, 3, 8, 2);
        }),
      );
      break;
    case "tooth":
      base();
      pair((s) => {
        drum(white, 17 * s, 48, 0, 6, 65, 21, s * 0.12);
        ball(white, 16 * s, 87, 0, 28, 34, 32);
      });
      break;
    case "toothbrush":
      base();
      box(blue, 0, 91, 0, 15, 152, 13, -0.18);
      row(6, 1, (_, i) => box(i % 2 ? white : glass, 24 + i * 2, 122 + i * 9, 0, 30, 7, 14, -0.18));
      break;
    case "carrier":
      box(blue, 0, 20, 0, 75, 40, 64);
      box(white, 0, 55, 0, 74, 30, 63);
      box(ink, 0, 36, 33, 48, 48, 3);
      row(7, 7, (x) => box(steel, x, 36, 36, 2, 49, 2));
      box(black, 0, 77, 0, 30, 10, 8);
      break;
    case "doghouse":
      box(pine, 0, 41, 0, 86, 81, 68);
      roof(red, 91);
      box(ink, 0, 25, 35, 36, 50, 2);
      disc(ink, 0, 48, 35, 18, 2);
      break;
    case "headstone":
      base(87, 50);
      box(steel, 0, 58, 0, 68, 88, 20);
      disc(steel, 0, 102, 0, 34, 20);
      letters("RIP", 80, 11, 25);
      break;
    case "wreath":
      pair((s) => box(wood, s * 23, 55, 0, 5, 112, 6, -s * 0.29));
      ring(green, 0, 103, 0, 35, 11);
      row(14, 1, (_, i) => ball(i % 2 ? pink : white, 35 * Math.cos(i * 0.45), 103 + 35 * Math.sin(i * 0.45), 10, 8));
      break;
    case "clothesline":
      pair((s) => drum(wood, 71 * s, 81, 0, 4, 162));
      box(ink, 0, 154, 0, 143, 2, 2);
      row(3, 44, (x, i) => {
        box([glass, pink, white][i], x, 124, 0, 34, 58, 4);
        pair((s) => box(pine, x + s * 11, 153, 3, 4, 12, 4));
      });
      break;
    case "detergent":
      machine(glass, 58, 122);
      row(3, 16, (x, i) => {
        box([pink, blue, white][i], x, 92, 29, 13, 31, 5);
        disc(ink, x, 62, 30, 5);
      });
      box(ink, 0, 32, 29, 42, 18, 6);
      break;
    case "bread":
      wheels(39, 17);
      basket(pine, 37);
      row(6, 13, (x, i) => ball(i % 2 ? gold : pine, x, 79, 0, 8, 36 - (i % 3) * 5, 10));
      box(wood, 50, 50, 0, 34, 6, 7, 0.25);
      break;
    case "baker":
      base();
      ball(white, 0, 57, 0, 34, 47, 25);
      ball(pine, 0, 113, 0, 27);
      pair((s) => {
        ball(ink, 10 * s, 118, 25, 3);
        ball(white, s * 21, 147, 0, 22);
        ball(black, s * 10, 104, 25, 12, 4, 4);
      });
      ball(white, 0, 158, 0, 23);
      drum(red, 0, 87, 0, 23, 7);
      break;
    case "umbrella":
      post(157, wood);
      drum(red, 0, 166, 0, 82, 45, 4);
      drum(white, 0, 144, 0, 82, 7);
      ball(gold, 0, 190, 0, 5);
      break;
    case "mug":
      base(105);
      ring(white, 42, 56, 0, 23, 7);
      drum(white, -9, 54, 0, 32, 76, 43);
      drum(wood, -9, 93, 0, 39, 3);
      letters("JAVA", 61, 41, 17);
      break;
    case "scooter":
      bike(ink);
      ball(red, -27, 42, 0, 34, 18, 22);
      box(red, 38, 54, 0, 17, 54, 23, 0.22);
      box(gold, -43, 83, 0, 36, 39, 42);
      disc(white, 35, 79, 9, 10);
      break;
    case "pizza":
      post(91);
      disc(pine, 0, 103, 0, 53, 10);
      disc(gold, 0, 103, 6, 46);
      row(7, 1, (_, i) => disc(red, 31 * Math.sin(i), 103 + 31 * Math.cos(i), 10, 8));
      disc(red, 0, 103, 10, 9);
      break;
    case "grill":
      legs(26, 66, 20, steel);
      ball(ink, 0, 76, 0, 49, 23, 36);
      ball(red, 0, 89, 0, 49, 23, 36);
      box(black, 0, 114, 0, 25, 7, 5);
      box(steel, 0, 83, 0, 99, 4, 67);
      break;
    case "burger":
      base(112, 80);
      ball(pine, 0, 44, 0, 57, 26, 48);
      drum(wood, 0, 65, 0, 56, 17);
      box(gold, 0, 75, 0, 100, 7, 95, 0.04);
      drum(green, 0, 84, 0, 60, 9);
      ball(pine, 0, 98, 0, 56, 30, 49);
      row(6, 14, (x) => ball(white, x, 116, 29 - (x * x) / 80, 3));
      break;
    case "cone":
      base();
      drum(pine, 0, 66, 0, 5, 103, 36);
      ball(pink, 0, 130, 0, 42);
      ball(white, 0, 166, 0, 29);
      ball(red, 0, 195, 0, 9);
      break;
    case "iceBike":
      bike(blue);
      box(glass, 23, 55, 0, 70, 45, 44);
      box(white, 23, 80, 0, 75, 6, 48);
      drum(steel, 34, 116, 0, 2, 71);
      drum(pink, 34, 151, 0, 42, 23, 3);
      break;
    case "lantern":
      post(180, ink);
      box(ink, 22, 177, 0, 62, 8, 8);
      ball(red, 39, 126, 0, 32, 43, 32);
      [86, 166].forEach((y) => drum(gold, 39, y, 0, 18, 10));
      drum(gold, 39, 67, 0, 5, 32);
      break;
    case "lion":
      base();
      ball(steel, 0, 59, 0, 34, 50, 30);
      ball(ink, 0, 115, 0, 45);
      ball(steel, 0, 114, 23, 33);
      pair((s) => {
        ball(steel, 30 * s, 144, 10, 11);
        ball(black, 13 * s, 120, 53, 5);
        ball(steel, 21 * s, 25, 25, 16);
      });
      ball(ink, 0, 104, 55, 9);
      break;
    case "smoker":
      legs(37, 46, 18, ink);
      drum(black, 0, 73, 0, 34, 113, 34, pi / 2);
      drum(ink, 42, 127, 0, 8, 60);
      box(steel, 0, 83, 36, 51, 4, 5);
      disc(white, 0, 94, 30, 7);
      break;
    case "cooler":
      base(117);
      box(white, 0, 59, 0, 111, 86, 74);
      box(blue, 0, 103, 0, 116, 9, 77);
      pair((s) => box(steel, 44 * s, 60, 39, 7, 95, 5));
      letters("COLD", 70, 38, 20);
      break;
    case "donation":
      machine(green, 80, 147, 66);
      box(ink, 0, 116, 35, 65, 27, 6);
      box(steel, 0, 104, 40, 65, 11, 14);
      letters("DONATE", 71, 34, 15);
      break;
    case "clothing":
      wheels(54, 7, 19);
      pair((s) => drum(steel, s * 54, 78, 0, 3, 143));
      box(steel, 0, 147, 0, 115, 6, 6);
      row(4, 26, (x, i) => {
        ring(ink, x, 143, 0, 6, 2);
        box([red, blue, gold, pink][i], x, 98, 0, 24, 78, 36);
        box(white, x, 109, 19, 3, 55, 2);
      });
      break;
    case "scraper":
      box(wood, 0, 12, 0, 84, 24, 49);
      row(11, 7, (x) => box(black, x, 32, 0, 4, 18, 37));
      pair((s) => drum(steel, 40 * s, 42, 0, 3, 78));
      box(ink, 0, 79, 0, 83, 5, 6);
      break;
    case "boot":
      box(ink, 0, 11, 0, 107, 19, 56);
      ball(pine, 14, 30, 0, 48, 24, 28);
      box(pine, -24, 53, 0, 54, 70, 52);
      box(wood, -24, 90, 0, 58, 12, 55);
      row(5, 8, (y) => box(ink, 0, 62 + y, 0, 12, 3, 54));
      break;
    case "rocker":
      pair((s) => {
        box(wood, s * 28, 7, 0, 7, 7, 85);
        pair((k) => box(wood, s * 28, 15, k * 46, 7, 7, 19, 0, -k * 0.45));
        box(pine, s * 28, 62, 0, 8, 7, 61);
      });
      legs(27, 60);
      box(pine, 0, 41, 0, 61, 8, 57);
      row(6, 10, (x) => box(wood, x, 78, -28, 5, 76, 6));
      box(pine, 0, 115, -28, 66, 9, 7);
      break;
    case "swing":
      pair((s) => {
        pair((k) => box(wood, s * 66, 76, k * 19, 7, 157, 7, 0, -k * 0.24));
        drum(ink, s * 49, 96, 0, 2, 114);
      });
      box(wood, 0, 152, 0, 147, 8, 10);
      box(green, 0, 43, 0, 109, 9, 45);
      box(green, 0, 64, -21, 109, 38, 7);
      break;
    case "fridge":
      machine(white, 75, 161, 67);
      box(ink, 0, 113, 0, 76, 5, 68);
      [84, 134].forEach((y) => box(steel, -27, y, 36, 6, 25, 7));
      box(red, 17, 142, 35, 15, 10, 2, 0.2);
      break;
    case "ac":
      machine(steel, 94, 76, 58);
      disc(ink, 0, 42, 30, 33);
      row(5, 1, (_, i) => box(steel, 0, 42, 34, 6, 60, 3, (i * pi) / 5));
      disc(white, 0, 42, 38, 9);
      break;
    case "dish":
      post(97);
      ball(white, 0, 111, 0, 53, 51, 15);
      drum(steel, 0, 110, 26, 4, 51, 4, 0, pi / 2);
      ball(ink, 0, 110, 51, 9);
      break;
    case "ewaste":
      machine(green, 92, 86);
      box(black, 0, 94, 0, 69, 5, 30);
      box(steel, 0, 111, 0, 56, 47, 19, 0.23);
      box(ink, 0, 114, 12, 48, 31, 5, 0.23);
      letters("E-WASTE", 56, 29, 16);
      break;
    case "canoe":
      ball(orange, 0, 26, 0, 107, 26, 32);
      ball(wood, 0, 41, 0, 84, 14, 29);
      pair((s) => box(pine, 36 * s, 54, 0, 12, 4, 57));
      break;
    case "tent":
      pair((s) => box(green, s * 30, 51, 0, 118, 6, 87, s * 1.03));
      box(ink, 0, 34, 0, 40, 68, 81);
      box(orange, 0, 98, 0, 9, 9, 95);
      break;
    case "engine":
      box(steel, 0, 40, 0, 72, 65, 44);
      pair((s) => box(ink, s * 33, 68, 0, 26, 33, 61, -s * 0.52));
      row(4, 17, (x) => drum(steel, x, 84, 0, 7, 29));
      disc(ink, 0, 37, 25, 19);
      disc(steel, 0, 37, 29, 9);
      break;
    case "battery":
      machine(black, 89, 60);
      pair((s) => drum(s > 0 ? red : steel, s * 31, 72, 0, 7, 14));
      box(gold, 0, 38, 29, 62, 35, 5);
      letters("+   −", 38, 33, 26);
      break;
    case "tires":
      row(4, 23, (y) => {
        drum(black, 0, 48 + y, 0, 36, 21);
        ring(ink, 0, 59 + y, 0, 25, 4, true);
      });
      break;
    case "rims":
      base();
      row(2, 68, (x) => {
        ring(steel, x, 48, 0, 30, 5);
        row(4, 1, (_, i) => box(steel, x, 48, 0, 4, 60, 10, (i * pi) / 4));
      });
      break;
    case "vacuum":
      drum(steel, 0, 57, 0, 30, 110);
      ball(blue, 0, 113, 0, 30, 23, 30);
      ring(ink, 28, 70, 12, 32, 5);
      box(black, 0, 75, 32, 22, 25, 6);
      break;
    case "washer":
      wheels(25, 13);
      box(gold, 0, 47, 0, 58, 71, 45);
      ring(black, 0, 53, 24, 19, 5);
      pair((s) => box(ink, 25 * s, 91, 0, 5, 47, 5));
      box(ink, 0, 114, 0, 56, 6, 6);
      break;
    case "car":
      wheels(53, 18, 34);
      box(0xb24a2e, 0, 37, 0, 155, 36, 69);
      box(ink, -6, 67, 0, 89, 33, 64);
      box(wood, -6, 85, 0, 94, 6, 68);
      box(wood, -8, 69, 0, 6, 31, 66);
      disc(gold, 69, 43, 36, 7);
      break;
    case "inflatable":
      base();
      drum(red, 0, 94, 0, 18, 164, 22, 0.08);
      pair((s) => {
        box(red, s * 40, 142, 0, 16, 77, 16, -s * 0.89);
        ball(white, 9 * s - 6, 158, 20, 6);
        ball(black, 9 * s - 6, 158, 25, 3);
      });
      box(ink, -6, 140, 21, 22, 5, 3);
      row(5, 9, (x) => box(gold, x - 6, 185, 0, 5, 20, 4, x * 0.03));
      break;
    case "payphone":
      post(98);
      box(blue, 0, 133, 0, 60, 82, 36);
      box(steel, 0, 133, 19, 49, 70, 4);
      box(black, -15, 137, 26, 7, 43, 8);
      pair((s) => ball(ink, -15, 137 + s * 20, 29, 9));
      row(3, 8, (x) => row(4, 8, (y) => box(ink, 8 + x, 132 + y, 23, 5, 5, 3)));
      break;
    case "taxi":
      post(161);
      board(gold, 83, 42, 156);
      letters("TAXI", 156, 9, 28);
      row(8, 9, (x, i) => box(i % 2 ? black : white, x, 137, 10, 9, 7, 2));
      break;
    case "shelter":
      legs(76, 183, 36, ink);
      box(blue, 0, 184, 0, 166, 10, 85);
      box(glass, 0, 104, -37, 145, 147, 4);
      box(steel, 0, 47, -12, 132, 10, 37);
      letters("BUS", 150, -33, 26);
      break;
    case "tickets":
      machine(orange, 57, 138);
      box(ink, 0, 101, 30, 45, 38, 8);
      box(glass, 0, 102, 35, 37, 24, 3);
      box(black, 0, 50, 30, 41, 8, 6);
      box(white, 0, 44, 35, 19, 15, 3);
      letters("TICKETS", 131, 29, 11);
      break;
    case "flamingo":
      pair((s) => drum(ink, s * 12, 34, 0, 2, 68));
      ball(pink, 0, 74, 0, 37, 24, 20);
      drum(pink, 26, 106, 0, 7, 66);
      ball(pink, 31, 139, 0, 16);
      box(black, 50, 134, 0, 17, 10, 10, -0.42);
      ball(ink, 35, 143, 14, 3);
      break;
    case "bargain":
      legs(38, 52);
      basket(red, 50);
      row(4, 19, (x, i) => ball([glass, green, gold, pink][i], x, 84, 0, 12, 15, 15));
      letters("$1", 66, 29, 24);
      break;
    case "bumper":
      pair((s) => box(steel, s * 46, 24, 0, 57, 27, 16, s * 0.23));
      box(steel, 0, 17, 0, 43, 27, 16);
      box(white, 0, 16, 10, 28, 15, 3);
      pair((s) => disc(red, s * 57, 27, 9, 8));
      break;
    case "sos":
      post(134, orange);
      box(gold, 0, 122, 0, 40, 68, 26);
      disc(red, 0, 110, 16, 9);
      letters("SOS", 139, 14, 14);
      break;
    case "shred":
      machine(steel, 64, 113, 50);
      box(blue, 0, 92, 27, 54, 21, 6);
      box(black, 0, 94, 31, 44, 4, 3);
      box(white, 0, 103, 36, 29, 19, 2, 0, 0.4);
      disc(gold, 0, 65, 28, 6);
      break;
    case "calculator":
      base();
      box(ink, 0, 81, 0, 84, 130, 19);
      box(0x94c6a0, 0, 123, 12, 72, 26, 6);
      letters("632", 123, 16, 20);
      row(4, 18, (x) => row(4, 19, (y) => box(x > 24 ? orange : white, x, y + 66, 12, 14, 14, 8)));
      break;
    case "scales":
      post(145, gold);
      box(gold, 0, 130, 0, 111, 6, 6);
      pair((s) => {
        pair((k) => box(steel, 46 * s + 10 * k, 101, 0, 2, 61, 2, k * 0.32));
        drum(gold, 46 * s, 67, 0, 9, 13, 25);
      });
      break;
    case "column":
      base(84, 74);
      drum(white, 0, 89, 0, 26, 149, 23);
      [27, 153, 163].forEach((y) => drum(steel, 0, y, 0, 31, 8));
      box(white, 0, 172, 0, 72, 11, 70);
      break;
    case "newsBundle":
      row(10, 5, (y, i) => box(i % 2 ? steel : white, 0, y + 26, 0, 81, 5, 53));
      pair((s) => box(wood, 23 * s, 26, 0, 4, 54, 56));
      box(black, 0, 53, 0, 65, 2, 9);
      break;
    case "recycling":
      machine(blue, 95, 91);
      box(ink, 0, 96, 0, 82, 8, 25);
      row(4, 16, (x, i) => box(white, x, 104, 0, 9, 18 + 7 * i, 18, 0.1 * i));
      letters("PAPER", 58, 28, 22);
      break;
    case "tower":
      base(98);
      pair((s) => box(steel, 22 * s, 115, 0, 6, 211, 8, s * 0.19));
      row(7, 25, (y, i) => box(i % 2 ? white : red, 0, 116 + y, 0, 78 - i * 10, 6, 7));
      drum(ink, 0, 217, 0, 3, 37);
      ball(red, 0, 241, 0, 9);
      break;
    case "mic":
      post(94);
      ball(steel, 0, 129, 0, 31, 50, 26);
      row(6, 10, (y) => box(ink, 0, y + 129, 24, 42, 5, 4));
      pair((s) => box(black, 35 * s, 111, 0, 6, 53, 8));
      box(black, 0, 86, 0, 76, 7, 8);
      break;
    case "clock":
      post(152);
      disc(gold, 0, 155, 0, 45, 18);
      disc(white, 0, 155, 11, 39);
      row(12, 1, (_, i) => ball(ink, 33 * Math.sin((i * pi) / 6), 155 + 33 * Math.cos((i * pi) / 6), 14, 2));
      box(black, 0, 167, 16, 4, 27, 3);
      box(black, 9, 151, 16, 21, 4, 3, -0.4);
      break;
    case "diamond":
      base();
      drum(ink, 0, 42, 0, 22, 52);
      add(new CylinderGeometry(51, 0, 52, 8), glass, 0, 93, 0);
      add(new CylinderGeometry(27, 51, 23, 8), 0xb9f6ff, 0, 130, 0);
      break;
    case "flowers":
      wheels(41, 21);
      basket(wood, 43);
      row(4, 21, (x, i) => flower(x, 92 + (i % 2) * 14, 0, [red, pink, gold, purple][i]));
      break;
    case "watering":
      ring(green, -29, 39, 0, 24, 5);
      drum(green, 0, 30, 0, 28, 57, 23);
      box(green, 42, 40, 0, 11, 71, 11, -0.87);
      ball(steel, 71, 64, 0, 11);
      break;
    case "camera":
      pair((s) => box(wood, s * 23, 51, 0, 6, 111, 5, s * 0.39));
      box(pine, 0, 52, -12, 5, 104, 6, 0, 0.25);
      box(ink, 0, 119, 0, 75, 49, 44);
      disc(black, 0, 118, 32, 23, 26);
      disc(glass, 0, 118, 47, 15);
      box(white, 0, 153, 0, 34, 18, 9);
      break;
    case "booth":
      machine(red, 107, 186, 72);
      box(black, 0, 88, 37, 91, 163, 5);
      row(6, 10, (x) => box(purple, x + 16, 101, 41, 9, 137, 7));
      letters("PHOTOS", 183, 40, 19);
      break;
    case "posters":
      post(86);
      drum(steel, 0, 105, 0, 39, 106);
      row(6, 1, (_, i) => {
        const a = (i * pi) / 3;
        add(new BoxGeometry(40, 86, 5).rotateY(a), [pink, blue, gold][i % 3], 36 * Math.sin(a), 105, 36 * Math.cos(a));
      });
      drum(ink, 0, 162, 0, 45, 8);
      letters("PRINT", 108, 40, 10);
      break;
    case "banner":
      base();
      drum(steel, -25, 103, 0, 3, 186);
      box(purple, 1, 126, 0, 52, 135, 6);
      row(3, 32, (y, i) => box([glass, white, pink][i], 1, 126 + y, 5, 54, 16, 4, 0.32));
      break;
    case "lumber":
      row(6, 11, (y, i) => row(3, 20, (z) => box(i % 2 ? pine : wood, (i % 2) * 5, y + 34, z, 138, 10, 18)));
      pair((s) => box(ink, 44 * s, 34, 0, 4, 69, 62));
      break;
    case "mixer":
      wheels(39, 15);
      legs(39, 61, 20, ink);
      drum(orange, 0, 85, 0, 42, 77, 31, -0.62);
      drum(black, 23, 118, 0, 26, 4, 26, -0.62);
      ring(steel, -49, 75, 18, 18);
      break;
    case "pipes":
      row(4, 18, (x) =>
        pair((s) => {
          drum(0xbb6038, x, 50 + s * 21, 0, 9, 98 + s * x, 9);
          drum(ink, x, 51 + s * 21 + (98 + s * x) / 2, 0, 7, 2);
        }),
      );
      box(steel, 0, 39, 0, 77, 8, 23);
      break;
    case "valve":
      drum(steel, 0, 32, 0, 14, 109, 14, pi / 2);
      pair((s) => drum(ink, s * 43, 32, 0, 25, 10, 25, pi / 2));
      drum(steel, 0, 61, 0, 11, 61);
      ring(red, 0, 96, 0, 29, 5, true);
      box(red, 0, 96, 0, 57, 5, 7);
      break;
    case "pole":
      drum(wood, 0, 153, 0, 12, 306, 8);
      [228, 272].forEach((y) => {
        box(pine, 0, y, 0, 108, 9, 12);
        pair((s) => drum(glass, 46 * s, y + 11, 0, 6, 16));
      });
      break;
    case "cable":
      drum(ink, 0, 45, 0, 35, 55, 35, 0, pi / 2);
      pair((s) => {
        disc(pine, 0, 45, s * 31, 45, 8);
        disc(black, 0, 45, s * 36, 11);
      });
      row(6, 8, (z) => ring(black, 0, 45, z, 35, 3));
      break;
    case "barrow":
      disc(black, 42, 22, 0, 22, 15);
      disc(steel, 42, 22, 9, 10);
      pair((s) => {
        box(wood, -18, 48, 23 * s, 139, 6, 6, -0.24);
        drum(ink, -34, 23, 23 * s, 3, 46);
      });
      box(green, 0, 64, 0, 88, 32, 61, -0.18);
      break;
    case "gnome":
      pair((s) => ball(ink, 14 * s, 9, 0, 13, 10, 19));
      ball(blue, 0, 33, 0, 26, 27, 20);
      ball(white, 0, 51, 11, 20, 26, 14);
      ball(pine, 0, 66, 0, 21);
      ball(pink, 0, 63, 23, 9);
      pair((s) => ball(black, 9 * s, 70, 20, 3));
      drum(red, 0, 104, 0, 29, 56, 0);
      break;
    case "bowl":
      drum(red, 0, 13, 0, 41, 26, 32);
      drum(glass, 0, 26, 0, 28, 2);
      letters("DOG", 14, 39, 12);
      break;
    case "cage":
      post(63);
      [62, 127].forEach((y) => drum(gold, 0, y, 0, 34, 7));
      row(14, 1, (_, i) => drum(steel, 31 * Math.sin(i * 0.45), 94, 31 * Math.cos(i * 0.45), 1.6, 63));
      drum(gold, 0, 140, 0, 33, 25, 6);
      ring(ink, 0, 161, 0, 9, 2);
      break;
    case "tobacco":
      drum(wood, 0, 50, 0, 39, 100, 37);
      [9, 90].forEach((y) => drum(gold, 0, y, 0, 41, 8));
      box(white, 0, 50, 38, 57, 27, 5);
      letters("TOBACCO", 50, 42, 10);
      break;
    case "tinSign":
      post();
      disc(red, 0, 116, 0, 43, 12);
      ring(gold, 0, 116, 8, 39, 3);
      letters("CIGARS", 116, 9, 17);
      break;
    case "ride":
      base(110);
      drum(red, 0, 41, 0, 8, 51);
      ball(blue, 0, 75, 0, 52, 23, 23);
      ball(glass, 3, 94, 0, 21);
      pair((s) => box(gold, 40 * s, 62, 0, 26, 14, 19, s * 0.7));
      disc(white, 0, 76, 23, 11);
      break;
    case "claw":
      machine(purple, 87, 164, 69);
      box(glass, 0, 108, 0, 89, 97, 71);
      row(4, 19, (x, i) => ball([pink, green, red, gold][i], x, 72, 34, 10));
      drum(ink, 0, 139, 37, 2, 36);
      pair((s) => box(steel, s * 9, 115, 37, 4, 24, 5, s * 0.63));
      box(ink, 0, 29, 36, 39, 21, 5);
      break;
    case "pin":
      ball(white, 0, 45, 0, 32, 48, 32);
      drum(white, 0, 88, 0, 21, 44, 12);
      ball(white, 0, 122, 0, 20, 24, 20);
      [93, 103].forEach((y) => drum(red, 0, y, 0, 18, 6));
      break;
    case "bowling":
      base();
      ball(purple, 0, 62, 0, 46);
      pair((s) => disc(black, 11 * s, 78, 42, 6));
      disc(black, 0, 55, 46, 7);
      break;
    case "eight":
      drum(green, 0, 23, 0, 40, 46, 32);
      ball(black, 0, 84, 0, 42);
      disc(white, 0, 84, 41, 19);
      letters("8", 84, 44, 31);
      break;
    case "cues":
      base();
      pair((s) => {
        drum(pine, 0, 89, s * 5, 4, 165, 2, s * 0.48);
        drum(wood, s * 29, 35, s * 5, 5, 41, 4, s * 0.48);
      });
      disc(gold, 0, 89, 12, 14);
      break;
    case "movies":
      legs(39, 38, 12, ink);
      board(ink, 90, 131, 100);
      box(purple, 0, 97, 10, 76, 101, 3);
      disc(gold, 0, 108, 14, 26);
      row(3, 19, (x, i) => ball([red, blue, green][i], x, 108 - 6 * (i % 2), 20, 7));
      letters("LOOGANS", 68, 18, 14);
      letters("SHOWS", 157, 12, 16);
      break;
    case "popcorn":
      wheels(34, 16);
      box(red, 0, 55, 0, 87, 49, 59);
      row(5, 17, (x) => box(white, x, 54, 31, 7, 47, 2));
      legs(41, 148, 26, steel);
      row(7, 11, (x, i) => ball(gold, x, 87, 0, 11, 15 + (i % 2) * 14, 25));
      box(red, 0, 149, 0, 99, 28, 69);
      letters("POPCORN", 149, 36, 17);
      break;
    case "bingo":
      base();
      ball(red, 0, 63, 0, 49);
      disc(white, 0, 63, 47, 29);
      letters("B12", 63, 51, 24);
      break;
    case "jackpot":
      post(106);
      board(ink, 120, 80);
      row(7, 17, (x) => pair((s) => disc(gold, x, 110 + s * 35, 11, 4)));
      letters("JACKPOT", 123, 10, 20);
      letters("$632", 96, 10, 24);
      break;
    case "pullups":
      pair((s) => drum(ink, s * 63, 107, 0, 6, 214));
      box(red, 0, 209, 0, 143, 8, 8);
      pair((s) => box(steel, 33 * s, 210, 0, 27, 10, 10));
      break;
    case "tractor":
      ring(black, 0, 59, 0, 41, 18);
      row(18, 1, (_, i) =>
        box(ink, 56 * Math.cos((i * pi) / 9), 60 + 56 * Math.sin((i * pi) / 9), 0, 11, 10, 49, (i * pi) / 9),
      );
      break;
    case "tattoo":
      post(98);
      board(black, 82, 111);
      pair((s) => disc(red, s * 13, 129, 11, 17));
      box(red, 0, 114, 11, 32, 32, 5, 0.785);
      letters("INK", 77, 12, 23);
      break;
    case "skull":
      base();
      ball(white, 0, 79, 0, 46, 47, 35);
      box(white, 0, 39, 0, 58, 37, 49);
      pair((s) => ball(black, 18 * s, 83, 31, 13, 15, 7));
      row(5, 11, (x) => box(ink, x, 34, 26, 3, 19, 4));
      break;
    case "bamboo":
      drum(steel, 0, 15, 0, 45, 30);
      drum(glass, 0, 31, 0, 39, 3);
      row(3, 14, (x, i) => drum(green, x, 64 + i * 7, -16, 7, 122 + i * 14));
      drum(pine, 0, 97, 5, 6, 55, 6, 0, 1.85);
      drum(glass, 0, 58, 31, 2, 55);
      break;
    case "zen":
      box(wood, 0, 10, 0, 123, 20, 78);
      box(white, 0, 21, 0, 112, 5, 68);
      row(5, 1, (_, i) => ball(steel, -18, 32 + 17 * i, 0, 33 - i * 5, 10, 23 - i * 3));
      ball(green, 35, 32, 0, 19);
      break;
    case "globe":
      post(83);
      ball(blue, 0, 120, 0, 45);
      ball(green, -15, 132, 33, 19, 17, 9);
      ball(green, 11, 103, 34, 13, 22, 9);
      ring(gold, 0, 120, 0, 51, 3);
      break;
    case "plane":
      post(85);
      ball(white, 0, 97, 0, 76, 16, 16);
      box(blue, 0, 98, 0, 30, 6, 117);
      box(red, -59, 115, 0, 19, 35, 6, 0.3);
      row(6, 13, (x) => disc(ink, x, 101, 16, 4));
      break;
    case "container":
      box(orange, 0, 51, 0, 150, 102, 82);
      row(14, 10, (x) => box(red, x, 51, 42, 5, 93, 4));
      pair((s) => box(ink, 72 * s, 51, 42, 6, 102, 6));
      break;
    case "dolly":
      wheels(22, 12, 9);
      box(steel, 0, 9, 20, 58, 5, 46);
      pair((s) => box(red, 23 * s, 64, -6, 5, 126, 5, 0, -0.14));
      row(4, 28, (y) => box(red, 0, 74 + y, -7 - y * 0.14, 49, 6, 5));
      break;
    case "donut":
      base();
      ring(pine, 0, 73, 0, 39, 23);
      ring(pink, 0, 73, 10, 39, 18);
      row(15, 1, (_, i) =>
        box([white, gold, glass][i % 3], 39 * Math.sin(i * 0.42), 73 + 39 * Math.cos(i * 0.42), 29, 4, 10, 3, i),
      );
      break;
    case "trike":
      bike(pink);
      pair((s) => ring(ink, -46, 24, s * 27, 21, 4));
      box(pine, -35, 61, 0, 55, 37, 60);
      ring(pink, -35, 61, 32, 12, 5);
      break;
    case "rooster":
      pair((s) => drum(gold, 11 * s, 22, 0, 3, 42));
      ball(white, 0, 60, 0, 37);
      ball(white, 23, 97, 0, 21);
      row(3, 10, (x) => ball(red, 23 + x, 116, 0, 7, 11, 6));
      ball(ink, 30, 99, 17, 4);
      box(gold, 46, 94, 0, 17, 10, 14, 0.2);
      ball(green, -34, 83, 0, 17, 34, 15);
      break;
    case "coop":
      legs(39, 41);
      box(wood, 0, 72, 0, 97, 71, 67);
      roof(red, 117, 115);
      box(ink, 0, 59, 35, 31, 46, 4);
      box(pine, 0, 20, 51, 33, 5, 51, 0, 0.76);
      break;
    case "trap":
      box(wood, 0, 5, 0, 106, 10, 61);
      row(7, 16, (x) => box(pine, x, 33, 0, 4, 55, 60));
      row(4, 16, (y) => pair((s) => box(ink, 0, 33 + y, s * 31, 109, 4, 4)));
      ring(gold, 0, 64, 0, 12, 3);
      break;
    case "boat":
      drum(blue, 0, 29, 0, 36, 54, 49);
      box(white, 0, 51, 0, 126, 15, 74);
      box(white, 0, 73, 0, 54, 37, 48);
      box(glass, 0, 77, 25, 39, 17, 3);
      box(red, 0, 96, 0, 63, 9, 57);
      drum(ink, 0, 121, 0, 3, 50);
      break;
    case "lifering":
      post(117);
      ring(orange, 0, 97, 17, 41, 12);
      pair((s) => {
        box(white, 41 * s, 97, 17, 25, 19, 25);
        box(white, 0, 97 + 41 * s, 17, 19, 25, 25);
      });
      break;
    case "shower":
      base(76, 76);
      drum(steel, 0, 111, -28, 5, 218);
      box(steel, 0, 218, -5, 10, 9, 55);
      drum(steel, 0, 208, 20, 17, 14, 5);
      disc(blue, 0, 109, -17, 8);
      break;
    case "guitar":
      base();
      ball(pink, 0, 53, 0, 42, 36, 10);
      ball(pink, 0, 91, 0, 31, 25, 9);
      box(wood, 0, 139, 0, 13, 93, 8);
      box(gold, 0, 192, 0, 20, 31, 9);
      disc(ink, 0, 72, 10, 15);
      row(4, 3, (x) => box(white, x, 119, 14, 1, 145, 1));
      break;
    case "speaker":
      machine(black, 80, 151);
      [49, 117].forEach((y, i) => {
        disc(ink, 0, y, 32, i ? 23 : 33, 10);
        ring(steel, 0, y, 39, i ? 20 : 30, 3);
        disc(purple, 0, y, 42, i ? 9 : 14);
      });
      break;
    default:
      throw new Error("Missing exterior model " + kind);
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute(positions, 3));
  geometry.setAttribute("color", new Float32BufferAttribute(colors, 3));
  geometry.computeVertexNormals();
  geometry.computeBoundingBox();
  const bounds = geometry.boundingBox!;
  const scale = Math.min(
    0.01,
    1.55 / (bounds.max.x - bounds.min.x),
    0.84 / (bounds.max.z - bounds.min.z),
    2.35 / (bounds.max.y - bounds.min.y),
  );
  const floor = bounds.min.y;
  geometry.translate(0, -floor, 0);
  geometry.scale(scale, scale, scale);
  return { geometry, labels, scale, floor };
}
