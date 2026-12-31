"use client";
import { venues } from "./business/venues";

import { useEffect, useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { CanvasTexture, SRGBColorSpace, Vector3, Ray, Group } from "three";
import { townData, type Vec3 } from "@/data/town";

import { isProtectedInteriorId } from "@/data/interiorLighting";
import { interiorSource } from "@/lib/playerInventory";
import { COLLECTIBLE_SHAKE_MS, collectibleShakeOffset } from "@/lib/collectibleShake";
import { doorMessageId } from "@/data/doorwayJokes";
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
  const { camera } = useThree();
  const venue = venues[id];
  const custom = venue?.targets ?? rooms.get(id)!;
  const shop = townData.buildings.find((b) => b.id === id.split("/")[0])!;
  const target = useRef(-1);
  const shakeGroups = useRef<(Group | null)[]>([]);
  const shakeStarts = useRef(new Map<number, number>());
  // The same component can be reused in another room. Never carry a shake into it.
  useEffect(() => {
    shakeStarts.current.clear();
    shakeGroups.current.forEach(group => group?.position.set(0, 0, 0));
    target.current = -1;
  }, [id]);
  const ray = useMemo(() => new Ray(), []);
  const hit = useMemo(() => new Vector3(), []);
  useFrame(() => {
    const now = performance.now();
    for (const [index, started] of shakeStarts.current) {
      const elapsed = now - started;
      shakeGroups.current[index]?.position.set(...collectibleShakeOffset(elapsed));
      if (elapsed >= COLLECTIBLE_SHAKE_MS) shakeStarts.current.delete(index);
    }
    if (paused) {target.current=-1;return;}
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
    target.current = index;
  });

  useEffect(() => {
    if (paused) return;
    const activate = (event: Event) => {
      const state=useGameStore.getState();
      if(state.mode!=="interior"||doorMessageId(state.interiorId,state.interiorUnit)!==id)return;
      if(target.current<0||target.current>=custom.length)return;
      if(!(event instanceof CustomEvent)||!event.detail)return;
      const {character,side}=event.detail;
      if(character!==state.testCharacter||(side!==-1&&side!==1))return;
      // The targeted object's role is fixed by its room layout, never by the current player.
      // Visual feedback is independent of matching the required character/tool.
      shakeStarts.current.set(target.current, performance.now());
      state.requestCollection(interiorSource(id,target.current),{character,side});
    };
    window.addEventListener("loogans-interior-impact", activate);
    return () => window.removeEventListener("loogans-interior-impact", activate);
  }, [paused, id, custom]);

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
      {custom.map((item,index) => (
        <group key={index} ref={group => { shakeGroups.current[index] = group; }}>
          <MainStreetProp
            item={item}
            active={false}
            searched={false}
          />
        </group>
      ))}
    </>
  );
}
