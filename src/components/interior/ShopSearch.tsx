"use client";
import { venues } from "./business/venues";

import { useEffect, useMemo, useRef, useState } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { CanvasTexture, SRGBColorSpace, Vector3, Ray } from "three";
import { townData, type Vec3 } from "@/data/town";

import { isProtectedInteriorId } from "@/data/interiorLighting";
import { useGameStore } from "@/state/gameStore";

import Laundromat from "./Laundromat";
import {
  laundryId,
  laundryBlocked,
  fixtures,
  baskets,
  laundryItems,
} from "./laundryLayout";
import MainStreetProp from "./MainStreetProp";
import Finish from "./business/Finish";
import { shopItems, shelvesFor, businesses } from "./shopLayouts";
const brass = "#ffc765",
  ink = "#142633",
  oak = "#834b32";
const players = ["Larry", "Barry", "Garry"];
const rooms = new Map(townData.buildings.map((b) => [b.id, shopItems(b.id)]));
for (const [id, room] of businesses) rooms.set(id, room.targets);
const shelves = new Map(
  townData.buildings.map((b) => [b.id, shelvesFor(b.id)]),
);
export function furnitureBlocks(id: string | null, x: number, z: number) {
  const room = id && rooms.get(id);
  if (!room) return false;
  const business = businesses.get(id!);
  if (business)
    return business.pieces.some(
      ({ box: { min, max } }) =>
        x > min.x - 0.36 &&
        x < max.x + 0.36 &&
        z > min.z - 0.36 &&
        z < max.z + 0.36,
    );
  if (
    id === laundryId
      ? laundryBlocked(x, z)
      : !isProtectedInteriorId(id) &&
        shelves
          .get(id)
          ?.some(
            (s) => x * s.side > 3.54 && Math.abs(z - s.z) < s.width / 2 + 0.36,
          )
  )
    return true;
  return room.some(
    ({ box: { min, max }, solid }) =>
      solid &&
      x > min.x - 0.36 &&
      x < max.x + 0.36 &&
      z > min.z - 0.36 &&
      z < max.z + 0.36,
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

export default function ShopSearch({
  id,
  paused = false,
}: {
  id: string;
  paused?: boolean;
}) {
  const { camera, gl } = useThree();
  const venue = venues[id];
  const custom = venue?.targets ?? rooms.get(id)!;
  const names = useMemo(() => custom.map((item) => item.name), [custom]);
  const shop = townData.buildings.find((b) => b.id === id.split("/")[0])!;
  const [aim, setAim] = useState(-1);
  const [opened, setOpened] = useState<number[]>([]);
  const [message, setMessage] = useState("");
  const character = useGameStore((s) => s.testCharacter);
  const target = useRef(-1);
  const ray = useMemo(() => new Ray(), []);
  const hit = useMemo(() => new Vector3(), []);
  useFrame(() => {
    if (paused) return;
    ray.origin.copy(camera.position);
    camera.getWorldDirection(ray.direction);
    let nearest = 3.65,
      index = -1;
    if (id === laundryId) {
      for (const obstacle of fixtures) {
        if (ray.intersectBox(obstacle, hit))
          nearest = Math.min(nearest, hit.distanceTo(ray.origin));
      }
    }
    const business = venue ?? businesses.get(id);
    if (business)
      for (const { box } of business.decor) {
        if (ray.intersectBox(box, hit))
          nearest = Math.min(nearest, hit.distanceTo(ray.origin));
      }
    custom.forEach(({ box }, i) => {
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
    if (paused) return;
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
            players[aim] +
            " (" +
            (aim + 1) +
            ") • " +
            custom[aim].key +
            " or Click / tap");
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
      if (character !== players[i].toLowerCase()) {
        setMessage("Switch to " + players[i] + " (" + (i + 1) + ")");
        return;
      }
      if (
        event.type === "loogans-interior-impact" &&
        (event as CustomEvent).detail.key !== custom[i].key
      ) {
        setMessage("Use " + custom[i].key + " or click / tap • " + names[i]);
        return;
      }
      setOpened((old) => [...old, i]);
      setMessage("Found • " + custom[i].find);
    };
    document.addEventListener("click", activate);
    window.addEventListener("loogans-interior-impact", activate);
    return () => {
      hint.remove();
      document.removeEventListener("click", activate);
      window.removeEventListener("loogans-interior-impact", activate);
    };
  }, [
    paused,
    aim,
    opened,
    character,
    message,
    gl,
    id,
    shop.name,
    custom,
    names,
  ]);

  return (
    <>
      {venue ? (
        venue.decor.map((item, i) => (
          <MainStreetProp key={i} item={item} active={false} searched={false} />
        ))
      ) : businesses.has(id) ? (
        <Finish id={id} name={shop.name} />
      ) : id === laundryId ? (
        <>
          <Laundromat />
          <group position={[0, 2.77, -5.855]}>
            <Sign
              title="WE WASH EVERYTHING"
              line="EXCEPT YOUR CRIMINAL RECORD."
              width={5.36}
            />
          </group>
          {baskets.slice(0, 2).map((position, i) => (
            <MainStreetProp
              key={i}
              item={{ ...laundryItems[2], position }}
              active={false}
              searched={false}
            />
          ))}
        </>
      ) : (
        !isProtectedInteriorId(id) && (
          <>
            <group position={[0, 2.8, -5.86]}>
              <Sign
                title={shop.name}
                line={"FRONT DESK  •  CHECK-OUT 11 AM"}
                width={6.1}
              />
            </group>
            <Block p={[0, 0.012, 1.1]} s={[3.4, 0.018, 4.3]} c={shop.color} />
            {shelves
              .get(id)
              ?.map(({ side, rows, columns, width, height, z }) => (
                <group
                  key={side}
                  position={[side * 4.35, 0, z]}
                  rotation={[0, (-side * Math.PI) / 2, 0]}
                >
                  <Block
                    p={[0, height / 2, -0.38]}
                    s={[width, height, 0.12]}
                    c={ink}
                  />
                  {Array.from({ length: rows }, (_, r) => (
                    <group key={r} position={[0, 0.25 + r * 0.78, 0]}>
                      <Block p={[0, 0, 0]} s={[width, 0.1, 0.87]} c={oak} />
                      {Array.from({ length: columns }, (_, n) => (
                        <group
                          key={n}
                          position={[(n - (columns - 1) / 2) * 0.91, 0.33, 0]}
                        >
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
        )
      )}
      {custom.map((item, i) => (
        <MainStreetProp
          key={item.model}
          item={item}
          active={!paused && aim === i}
          searched={opened.includes(i)}
        />
      ))}
    </>
  );
}
