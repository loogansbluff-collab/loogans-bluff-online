"use client";

import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import { CanvasTexture, Mesh, MeshBasicMaterial, Raycaster, SRGBColorSpace, Vector2 } from "three";
import { useGameStore } from "@/state/gameStore";

// Right shoulder halfway along the route from the west bridge to the barricade.
const X = -145, Z = -50;
export function clearOfBillboard(x: number, z: number) {
  return x < X - 2 || x > X + 17 || z < Z - 5.5 || z > Z + 5;
}

function artwork() {
  const canvas = document.createElement("canvas");
  canvas.width = 1536;
  canvas.height = 768;
  const ctx = canvas.getContext("2d")!;
  const gold = "#ffcf22";
  ctx.fillStyle = "#090b10";
  ctx.fillRect(0, 0, 1536, 768);
  ctx.strokeStyle = gold;
  ctx.lineWidth = 10;
  ctx.strokeRect(20, 20, 1496, 728);
  ctx.textAlign = "center";
  const line = (text: string, y: number, size: number, color = "#fff") => {
    ctx.font = "900 " + size + "px Arial, sans-serif";
    ctx.fillStyle = color;
    ctx.fillText(text, 768, y, 1420);
  };
  line("THE $LSTV TOKEN POWERING THIS GAME", 99, 58);
  line("WAS LAUNCHED ON", 166, 55);
  line("MEME WAR ZONE", 333, 169, gold);
  line("Want to launch your own meme coin?", 442, 72);
  ctx.fillStyle = gold;
  ctx.beginPath();
  ctx.roundRect(407, 485, 722, 144, 24);
  ctx.fill();
  line("TAP HERE", 593, 100, "#090b10");
  line("Opens in a new window without leaving the game.", 708, 49);
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  return texture;
}

export default function RoadsideBillboard() {
  const { camera, gl } = useThree();
  const face = useRef<Mesh>(null);
  const rim = useRef<MeshBasicMaterial>(null);
  const texture = useMemo(artwork, []);
  const ray = useMemo(() => new Raycaster(undefined, undefined, 0, 22), []);
  const aim = useMemo(() => new Vector2(), []);
  useEffect(() => () => texture.dispose(), [texture]);

  useFrame(() => {
    if (!face.current || !rim.current) return;
    let focused = false;
    if (document.pointerLockElement && camera.position.x < X + 23) {
      ray.setFromCamera(aim.set(0, 0), camera);
      focused = ray.intersectObject(face.current, false).length > 0;
    }
    rim.current.color.setHex(focused ? 0xffdc4c : 0x50351e);
  });

  useEffect(() => {
    const canvas = gl.domElement;
    // Locked desktop clicks target the view centre, touch uses the actual tap.
    function activate(event: MouseEvent) {
      if (event.button !== 0 || useGameStore.getState().mode !== "street" || !face.current) return;
      if (!document.pointerLockElement && event.target !== canvas) return;
      const box = canvas.getBoundingClientRect();
      if (document.pointerLockElement) aim.set(0, 0);
      else aim.set(2 * (event.clientX - box.left) / box.width - 1, 1 - 2 * (event.clientY - box.top) / box.height);
      ray.setFromCamera(aim, camera);
      if (!ray.intersectObject(face.current, false).length) return;
      event.stopImmediatePropagation();
      window.dispatchEvent(new Event("loogans-billboard-open"));
      window.open("https://app.memewar.zone/", "_blank", "noopener,noreferrer");
    }
    document.addEventListener("click", activate, true);
    return () => document.removeEventListener("click", activate, true);
  }, [aim, camera, gl, ray]);

  return <group position={[X, 0, Z]} rotation={[0, Math.PI / 2, 0]}>
    {[-2.25, 2.25].map(x => <group key={x} position={[x, 0, -0.26]}>
      <mesh position={[0, 2.6, 0]}>
        <cylinderGeometry args={[0.15, 0.22, 5.2, 10]} />
        <meshStandardMaterial color="#966139" roughness={1} />
      </mesh>
      {[.4, 1.7, 4.9].map(y => <mesh key={y} position={[0, y, 0]}>
        <cylinderGeometry args={[.22, .22, .09, 10]} />
        <meshStandardMaterial color="#525051" />
      </mesh>)}
    </group>)}
    <mesh position={[0, 3.45, 0]}>
      <boxGeometry args={[7.36, 3.76, .23]} />
      <meshBasicMaterial ref={rim} color="#50351e" toneMapped={false} />
    </mesh>
    <mesh ref={face} position={[0, 3.45, .12]}>
      <planeGeometry args={[7.2, 3.6]} />
      <meshBasicMaterial map={texture} toneMapped={false} />
    </mesh>
  </group>;
}
