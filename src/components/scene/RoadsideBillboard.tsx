"use client";

import { useThree } from "@react-three/fiber";
import { useWorldFrame } from "@/lib/useWorldFrame";
import { useCallback, useEffect, useMemo, useRef } from "react";
import { CanvasTexture, Mesh, MeshBasicMaterial, Raycaster, SRGBColorSpace, Vector2, Vector3 } from "three";
import { useGameStore } from "@/state/gameStore";
import { countryWestRoadPose, nearestCountryWestRoad } from "@/lib/westWorld";
import { hospitalJunction } from "@/lib/northFacilities";

// Place well beyond the hospital turnoff, on the trail side of the road.
const hospitalDistance=nearestCountryWestRoad(hospitalJunction.x,hospitalJunction.z,8)?.along??35;
const {point,tangent}=countryWestRoadPose(hospitalDistance+62);
const nx=-tangent.z,nz=tangent.x;
const X=point.x-nx*9.4,Z=point.z-nz*9.4;
const YAW=Math.atan2(-tangent.x+nx,-tangent.z+nz);
export function clearOfBillboard(x:number,z:number,padding=7.5){
  return Math.hypot(x-X,z-Z)>padding;
}

type BillboardAd = {
  headline: string;
  subheading: string;
  sponsor: string;
  question: string;
  url: `https://${string}`;
};

const memeWarZone: BillboardAd = {
  headline: "THE $LSTV TOKEN POWERING THIS GAME",
  subheading: "WAS LAUNCHED ON",
  sponsor: "MEME WAR ZONE",
  question: "Want to launch your own meme coin?",
  url: "https://app.memewar.zone/",
};

function artwork(ad: BillboardAd, focused: boolean) {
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
  line(ad.headline, 91, 58);
  line(ad.subheading, 154, 54);
  line(ad.sponsor, 308, 165, gold);
  line(ad.question, 403, 72);
  ctx.save();
  if (focused) {
    ctx.shadowColor = gold;
    ctx.shadowBlur = 42;
  }
  ctx.fillStyle = focused ? gold : "#343b48";
  ctx.beginPath();
  ctx.roundRect(82, 452, 1372, 152, 24);
  ctx.fill();
  ctx.restore();
  // Keep both prompts on the sign itself, using the same aim state as the glow.
  if (focused) {
    line("LEFT-CLICK OR TAP TO VISIT", 555, 83, "#090b10");
  } else {
    line("FACE THE SIGN AND MOVE CLOSER", 552, 70);
  }
  line("Opens in a new tab without leaving the game.", 702, 56);
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  return texture;
}

// Future sponsors supply only placement and copy. All signs share the same controls.
export function SponsorBillboard({ ad, x, z, yaw }: {
  ad: BillboardAd; x: number; z: number; yaw: number;
}) {
  const { camera, gl } = useThree();
  const face = useRef<Mesh>(null);
  const rim = useRef<MeshBasicMaterial>(null);
  const textures = useMemo(() => [artwork(ad, false), artwork(ad, true)], [ad]);
  const panel = useRef<MeshBasicMaterial>(null);
  const ray = useMemo(() => new Raycaster(undefined, undefined, 0, 22), []);
  const aim = useMemo(() => new Vector2(), []);
  useEffect(() => () => textures.forEach(texture => texture.dispose()), [textures]);

  // The road boundary keeps players away from the poles. Use heading on
  // the ground plane so the glow and locked clicks never require looking up.
  const forward = useMemo(() => new Vector3(), []);
  const facingSign = useCallback(() => {
    const dx = x - camera.position.x, dz = z - camera.position.z;
    const distance = Math.hypot(dx, dz);
    if (distance > 22 || dx * Math.sin(yaw) + dz * Math.cos(yaw) >= -0.12) return false;
    camera.getWorldDirection(forward);
    const alignment = dx * forward.x + dz * forward.z;
    const tolerance = distance <= 10 ? 45 : 25;
    return alignment > distance * Math.hypot(forward.x, forward.z) * Math.cos(tolerance * Math.PI / 180);
  }, [camera, forward, x, z, yaw]);

  useWorldFrame(() => {
    if (!face.current || !rim.current || !panel.current) return;
    const focused = useGameStore.getState().mode === "street" && facingSign();
    panel.current.map = textures[focused ? 1 : 0];
    rim.current.color.setHex(focused ? 0xffdc4c : 0x50351e);
  });

  useEffect(() => {
    const canvas = gl.domElement;
    // Locked clicks follow the glow. Touch uses the actual tap.
    function activate(event: MouseEvent) {
      if (event.button !== 0 || useGameStore.getState().mode !== "street" || !face.current) return;
      if (document.pointerLockElement) {
        if (!facingSign()) return;
      } else {
        // Free pointers and touch must still hit the board, never the road or HUD.
        if (event.target !== canvas) return;
        const box = canvas.getBoundingClientRect();
        aim.set(2 * (event.clientX - box.left) / box.width - 1, 1 - 2 * (event.clientY - box.top) / box.height);
        ray.setFromCamera(aim, camera);
        if (!ray.intersectObject(face.current, false).length) return;
      }
      event.stopImmediatePropagation();
      window.dispatchEvent(new Event("loogans-billboard-open"));
      window.open(ad.url, "_blank", "noopener,noreferrer");
    }
    document.addEventListener("click", activate, true);
    return () => document.removeEventListener("click", activate, true);
  }, [ad.url, aim, camera, facingSign, gl, ray]);

  return <group position={[x, 0, z]} rotation={[0, yaw, 0]}>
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
      <meshBasicMaterial ref={panel} map={textures[0]} toneMapped={false} />
    </mesh>
  </group>;
}


export default function RoadsideBillboard() {
  return <SponsorBillboard ad={memeWarZone} x={X} z={Z} yaw={YAW} />;
}
