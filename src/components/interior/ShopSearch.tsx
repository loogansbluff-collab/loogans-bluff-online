"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { Box3, CanvasTexture, SRGBColorSpace, Vector3, Ray } from "three";
import { townData, type Vec3 } from "@/data/town";
import { doorwayJokes } from "@/data/doorwayJokes";
import { isProtectedInteriorId } from "@/data/interiorLighting";
import { useGameStore } from "@/state/gameStore";

import MainStreetProp from "./MainStreetProp";
import { mainStreet } from "./mainStreetItems";
const brass = "#ffc765",
  ink = "#142633",
  oak = "#834b32";
const players = ["Larry", "Barry", "Garry"];
const defaultNames = [
  "Locked safe",
  "Service cabinet",
  "False-bottom drawer",
  "Loogans TV • Open looganstv.com",
];
const finds: Record<string, string> = {
  REPAIR: "Grandma’s gold teeth",
  COPSHOP: "Missing evidence",
  JAIL: "A spare key",
  MEDICAL: "A two-year waiting list",
  TOWNHALL: "Last year’s budget",
  "HOME-001": "Larry’s declined loan",
  "HOME-002": "A rain cheque",
  "HOME-003": "The secret gravy recipe",
  "HOME-004": "Room 13’s key",
  DUMPHOUSE: "A foundation inspection",
  "BARN-001": "A missing 10 mm socket",
  "BARN-002": "Prize bull papers",
  GROCERY: "A coupon for one grape",
  PHARMACY: "A prescription for patience",
  FIREHALL: "A burnt cookbook",
  POST: "A letter from 1987",
  DENTIST: "A gold crown",
  VET: "A cat’s ninth life",
  FUNERAL: "An expired warranty",
  LAUNDRY: "The other sock",
  BAKERY: "A sourdough starter",
  COFFEE: "A bottomless cup",
  PIZZA: "The missing slice",
  BURGER: "A golden spatula",
  ICECREAM: "A melted sundae",
  CHINESE: "Tomorrow’s fortune",
  BUTCHER: "A mystery sausage",
  CLOTHING: "Larry’s spare plaid shirt",
  SHOE: "A left boot",
  FURNITURE: "Loose couch change",
  APPLIANCE: "A fridge light",
  ELECTRONICS: "A tangled charger",
  OUTDOOR: "A bear bell",
  AUTOPARTS: "A blinker fluid invoice",
  TIRE: "A square spare",
  CARWASH: "A soggy air freshener",
  USEDCAR: "The real mileage",
  TAXI: "A runaway meter",
  BUSDEPOT: "A one-way ticket",
  HOTEL: "A two-dollar price tag",
  INSURANCE: "The fine print",
  ACCOUNTANT: "A second set of books",
  LAWYER: "A bill for reading this",
  NEWSPAPER: "Tomorrow’s headline",
  RADIO: "A banned jingle",
  JEWELRY: "A cubic zirconia",
  FLORIST: "A plastic rose",
  PHOTO: "An embarrassing negative",
  PRINT: "A misprint",
  BUILDSUPPLY: "A crooked two-by-four",
  PLUMBING: "A leaky valve",
  ELECTRICAL: "A blown fuse",
  GARDEN: "A bag of magic beans",
  PET: "A chewed collar",
  SMOKE: "An empty lighter",
  ARCADE: "A high-score slip",
  BOWLING: "A lucky pin",
  POOL: "A crooked cue",
  BINGO: "The winning card",
  GYM: "An unused membership",
  TATTOO: "A spelling correction",
  SPA: "A cucumber slice",
  TRAVEL: "A cancelled flight",
  STORAGE: "A forgotten padlock",
  DONUTS: "A police discount card",
  CHICKEN: "A wishbone",
  FISH: "A very tall fishing story",
};

function layout(id: string) {
  if (mainStreet[id]) return { boxes: mainStreet[id].map((item) => item.box) };
  const boxes = [-2.45, 0, 2.45].map((x, i) => {
    const w = i === 1 ? 2.6 : 1.45;
    const h = i === 1 ? 1.24 : 1.64;
    return new Box3(
      new Vector3(x - w / 2, 0, -2.3),
      new Vector3(x + w / 2, h, -1.3),
    );
  });
  boxes.push(
    new Box3(new Vector3(1.27, 1.93, -1.84), new Vector3(3.63, 2.76, -1.76)),
  );
  return { boxes };
}

const rooms = new Map(townData.buildings.map((b) => [b.id, layout(b.id)]));
export function furnitureBlocks(id: string | null, x: number, z: number) {
  const room = id && rooms.get(id);
  if (!room) return false;
  if (!isProtectedInteriorId(id) && Math.abs(x) > 3.46 && z > -5.3 && z < 0.5)
    return true;
  return room.boxes.some(
    ({ min, max }, i) =>
      i < 3 &&
      x > min.x - 0.36 &&
      x < max.x + 0.36 &&
      z > min.z - 0.52 &&
      z < max.z + 0.52,
  );
}

function Block({ p, s, c }: { p: Vec3; s: Vec3; c: string }) {
  return (
    <mesh position={p}>
      <boxGeometry args={s} />
      <meshStandardMaterial color={c} />
    </mesh>
  );
}

export function Sign({
  title,
  line,
  width,
  lit = false,
}: {
  title: string;
  line: string;
  width: number;
  lit?: boolean;
}) {
  const map = useMemo(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 1024;
    canvas.height = 360;
    const ctx = canvas.getContext("2d")!;
    ctx.fillStyle = ink;
    ctx.fillRect(0, 0, 1024, 360);
    ctx.strokeStyle = brass;
    ctx.lineWidth = 8;
    ctx.strokeRect(14, 14, 996, 332);
    ctx.textAlign = "center";
    ctx.fillStyle = brass;
    ctx.font = "900 93px sans-serif";
    ctx.fillText(title.toUpperCase(), 512, 158, 925);
    ctx.fillStyle = "white";
    ctx.font = "bold 54px sans-serif";
    ctx.fillText(line, 512, 265, 924);
    const texture = new CanvasTexture(canvas);
    texture.colorSpace = SRGBColorSpace;
    return texture;
  }, [title, line]);
  useEffect(() => () => map.dispose(), [map]);
  return (
    <mesh>
      <planeGeometry args={[width, width * 0.35]} />
      <meshBasicMaterial
        map={map}
        color={lit ? "white" : "#d1d5db"}
        toneMapped={false}
      />
    </mesh>
  );
}

export default function ShopSearch({ id }: { id: string }) {
  const { camera, gl } = useThree();
  const { boxes } = rooms.get(id)!;
  const custom = mainStreet[id];
  const names = useMemo(
    () => custom?.map((item) => item.name) ?? defaultNames,
    [custom],
  );
  const shop = townData.buildings.find((b) => b.id === id)!;
  const [aim, setAim] = useState(-1);
  const [opened, setOpened] = useState<number[]>([]);
  const [message, setMessage] = useState("");
  const character = useGameStore((s) => s.testCharacter);
  const target = useRef(-1);
  const ray = useMemo(() => new Ray(), []);
  const hit = useMemo(() => new Vector3(), []);
  useFrame(() => {
    ray.origin.copy(camera.position);
    camera.getWorldDirection(ray.direction);
    let nearest = 3.65,
      index = -1;
    boxes.forEach((box, i) => {
      if (ray.intersectBox(box, hit)) {
        const distance = hit.distanceTo(ray.origin);
        if (distance < nearest) {
          nearest = distance;
          index = i;
        }
      }
    });
    if (index !== target.current) {
      target.current = index;
      setAim(index);
      setMessage("");
    }
  });

  useEffect(() => setMessage(""), [character]);
  useEffect(() => {
    const canvas = gl.domElement;
    const hint = document.createElement("div");
    hint.style.cssText =
      "position:absolute;left:50%;top:59%;transform:translateX(-50%);background:#10232ef2;border:1px solid #ffc765;color:white;font:bold 15px sans-serif;text-align:center;padding:9px 16px;border-radius:8px;pointer-events:none;width:max-content;max-width:88%;z-index:5";
    hint.textContent =
      message ||
      (aim < 0
        ? ""
        : opened.includes(aim)
          ? names[aim] + " • Searched"
          : names[aim] +
            " • " +
            (aim === 3
              ? "Click / tap"
              : players[aim] +
                " (" +
                (aim + 1) +
                ") • " +
                (custom ? custom[aim].key + " or " : "") +
                "Click / tap"));
    if (hint.textContent) canvas.parentElement?.appendChild(hint);
    const activate = (event: Event) => {
      if (
        event.type === "click" &&
        event.target !== canvas &&
        (!document.pointerLockElement ||
          event.target !== document.pointerLockElement)
      )
        return;
      const i = target.current;
      if (i < 0 || opened.includes(i)) return;
      if (i === 3) {
        if (event.type === "click")
          window.open("https://looganstv.com", "_blank", "noopener,noreferrer");
        return;
      }
      if (character !== players[i].toLowerCase()) {
        setMessage("Switch to " + players[i] + " (" + (i + 1) + ")");
        return;
      }
      if (
        custom &&
        event.type === "loogans-interior-impact" &&
        (event as CustomEvent).detail.key !== custom[i].key
      ) {
        setMessage("Use " + custom[i].key + " or click / tap • " + names[i]);
        return;
      }
      const key = id.slice(3).replace(/-001$/, "");
      const item = finds[id.slice(3)] || finds[key] || shop.name + " receipt";
      setOpened((old) => [...old, i]);
      setMessage(
        "Found • " +
          (custom
            ? custom[i].find
            : [
                item,
                shop.name + " repair log",
                "Garry’s lost " + shop.name + " souvenir",
              ][i]),
      );
    };
    document.addEventListener("click", activate);
    window.addEventListener("loogans-interior-impact", activate);
    return () => {
      hint.remove();
      document.removeEventListener("click", activate);
      window.removeEventListener("loogans-interior-impact", activate);
    };
  }, [aim, opened, character, message, gl, id, shop.name, custom, names]);

  if (custom)
    return (
      <>
        {custom.map((item, i) => (
          <MainStreetProp
            key={item.model}
            item={item}
            active={aim === i}
            searched={opened.includes(i)}
          />
        ))}
      </>
    );

  return (
    <>
      {!isProtectedInteriorId(id) && (
        <>
          <group position={[-1.24, 2.8, -5.86]}>
            <Sign
              title={shop.name}
              line={doorwayJokes[id]?.entrance.join(" ") || "Open for business"}
              width={6.1}
            />
          </group>
          <Block p={[0, 0.012, 1.1]} s={[3.4, 0.018, 4.3]} c={shop.color} />
          {[-1, 1].map((side) => (
            <group
              key={side}
              position={[side * 4.35, 0, -2.4]}
              rotation={[0, (-side * Math.PI) / 2, 0]}
            >
              <Block p={[0, 1.3, -0.38]} s={[4.8, 2.6, 0.12]} c={ink} />
              {[0, 1, 2].map((r) => (
                <group key={r} position={[0, 0.25 + r * 0.78, 0]}>
                  <Block p={[0, 0, 0]} s={[4.8, 0.1, 0.87]} c={oak} />
                  {[-2, -1, 0, 1, 2].map((n) => (
                    <group key={n} position={[n * 0.91, 0.33, 0]}>
                      <Block
                        p={[0, 0, 0]}
                        s={[0.79, 0.55, 0.6]}
                        c={
                          [shop.color, "#d09a62", "#557679"][
                            Math.abs(n + r) % 3
                          ]
                        }
                      />
                      <Block
                        p={[0, 0.04, 0.31]}
                        s={[0.34, 0.12, 0.03]}
                        c="#ffe9c0"
                      />
                    </group>
                  ))}
                </group>
              ))}
            </group>
          ))}
        </>
      )}
      {boxes.map(({ min, max }, i) => {
        const w = max.x - min.x,
          h = max.y - min.y,
          d = max.z - min.z,
          front = d / 2;
        const open = opened.includes(i);
        return (
          <group
            key={i}
            position={[(min.x + max.x) / 2, min.y, (min.z + max.z) / 2]}
            rotation={[0, 0, 0]}
          >
            {i === 3 ? (
              <group position={[0, h / 2, front]}>
                <Block p={[0, 0, -0.072]} s={[2.4, 0.87, 0.12]} c={ink} />
                {[-0.55, 0.55].map((x) => (
                  <Block
                    key={x}
                    p={[x, -0.55, -0.08]}
                    s={[0.07, 0.32, 0.08]}
                    c={brass}
                  />
                ))}
                <Sign
                  title="Loogans TV"
                  line="WATCH  /  looganstv.com"
                  width={w}
                  lit={aim === i}
                />
              </group>
            ) : (
              <>
                <Block
                  p={[0, h / 2, 0]}
                  s={[w, h, d]}
                  c={aim === i ? brass : i === 0 ? ink : oak}
                />
                <Block
                  p={[0, h, 0.0]}
                  s={[w + 0.06, 0.09, d + 0.06]}
                  c={i === 0 ? "#546778" : "#bf8552"}
                />
                <Block
                  p={[0, h * 0.48, front]}
                  s={[w - 0.14, h * 0.82, 0.03]}
                  c="#101820"
                />
                {open && (
                  <>
                    <Block
                      p={[0, 0.18, front + 0.16]}
                      s={[w - 0.23, 0.08, 0.32]}
                      c={oak}
                    />
                    {[-1, 1].map((side) => (
                      <Block
                        key={side}
                        p={[side * (w / 2 - 0.14), 0.37, front + 0.16]}
                        s={[0.05, 0.39, 0.32]}
                        c={oak}
                      />
                    ))}
                    {i === 2 && (
                      <Block
                        p={[0, 0.28, front + 0.16]}
                        s={[w - 0.27, 0.05, 0.29]}
                        c={brass}
                      />
                    )}
                  </>
                )}
                <group position={[0, h * 0.48, front + (open ? 0.33 : 0.04)]}>
                  <Block
                    p={[0, 0, 0]}
                    s={[w - 0.2, h * 0.77, 0.07]}
                    c={open ? "#26765c" : i === 0 ? "#455567" : shop.color}
                  />
                  <Block
                    p={[0, -0.23, 0.07]}
                    s={[0.39, 0.07, 0.09]}
                    c={brass}
                  />
                  <group position={[0, 0.11, 0.045]}>
                    <Sign
                      title={
                        open ? "Searched" : ["SAFE", "SERVICE", "DRAWER"][i]
                      }
                      line={players[i] + "  /  " + (i + 1)}
                      width={1.1}
                    />
                  </group>
                </group>
              </>
            )}
          </group>
        );
      })}
    </>
  );
}
