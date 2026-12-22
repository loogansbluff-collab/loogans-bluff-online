"use client";
import { venueBlocked } from "./business/venues";

import DoorwayMessage from "@/components/scene/DoorwayMessage";

import { useEffect, useLayoutEffect, useMemo, useRef } from "react";
import { CanvasTexture, InstancedMesh, Object3D, SRGBColorSpace } from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { NewInteriorControls } from "./NewShopInterior";

type XYZ = [number, number, number];
const rows = [-2.1, -0.65, 0.8, 2.25];
const sides = [-1, 1];
const seats = rows.flatMap(z => sides.flatMap(s => [1.36, 2.16, 2.96, 3.76].map(x => [s*x, z])));
const gold = "#ffbd55";
const dark = "#190e1a";

// Include clearance for the player around seat banks, stage and concessions.
function blocked(x: number, z: number) {
  return venueBlocked("LB-THEATER-001",x,z) || z < -4.55 || (x < -1.65 && z > 3.87) ||
    (Math.abs(x) > 0.67 && Math.abs(x) < 4.45 && rows.some(row => Math.abs(z-row) < 0.62));
}

function Box({ p, size, color, lit = false }: { p: XYZ; size: XYZ; color: string; lit?: boolean }) {
  return <mesh position={p}>
    <boxGeometry args={size} />
    {lit ? <meshBasicMaterial color={color} toneMapped={false} /> : <meshStandardMaterial color={color} />}
  </mesh>;
}

function SeatPart({ offset, size, color, tilt = 0 }: { offset: XYZ; size: XYZ; color: string; tilt?: number }) {
  const ref = useRef<InstancedMesh>(null);
  const [w,h,d] = size;
  const geometry = useMemo(() => new RoundedBoxGeometry(w,h,d,2,0.085), [w,h,d]);
  useLayoutEffect(() => {
    const obj = new Object3D();
    obj.rotation.x = tilt;
    seats.forEach(([x,z], i) => {
      obj.position.set(x+offset[0], offset[1], z+offset[2]);
      obj.updateMatrix();
      ref.current!.setMatrixAt(i, obj.matrix);
    });
    ref.current!.instanceMatrix.needsUpdate = true;
  }, [offset, tilt]);
  return <instancedMesh ref={ref} args={[geometry, undefined, seats.length]}>
    <meshStandardMaterial color={color} roughness={0.82} />
  </instancedMesh>;
}

function Sign({ title, p, width, reverse = false, screen = false }: {
  title: string; p: XYZ; width: number; reverse?: boolean; screen?: boolean;
}) {
  const map = useMemo(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 1280;
    canvas.height = screen ? 720 : 240;
    const c = canvas.getContext("2d")!;
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.fillStyle = "#620e29";
    c.fillRect(0,0,1280,canvas.height);
    c.fillStyle = "#fff2c3";
    if (screen) {
      const bg = c.createRadialGradient(640,340,10,640,340,740);
      bg.addColorStop(0,"#673047");
      bg.addColorStop(1,"#110f25");
      c.fillStyle = bg;
      c.fillRect(0,0,1280,720);
      c.strokeStyle = gold;
      c.lineWidth = 4;
      for (const n of [30,46]) c.strokeRect(n,n,1280-2*n,720-2*n);
      c.fillStyle = gold;
      c.font = "68px sans-serif";
      c.fillText("✦    ★    ✦",640,169);
      c.font = "bold 52px sans-serif";
      c.fillText("T H E A T R E",640,433);
      c.fillRect(355,492,570,3);
      c.font = "bold 36px sans-serif";
      c.fillStyle = "#ffeac9";
      c.fillText("WALK UP TO CHOOSE",640,562);
    }
    c.font = screen ? "bold 148px Georgia, serif" : "bold 165px Arial, sans-serif";
    c.fillText(title,640,screen ? 310 : 128,1120);
    const texture = new CanvasTexture(canvas);
    texture.colorSpace = SRGBColorSpace;
    return texture;
  }, [screen,title]);
  useEffect(() => () => map.dispose(), [map]);
  return <mesh position={p} rotation={[0,reverse ? Math.PI : 0,0]}>
    <planeGeometry args={[width, width*(screen ? 9 : 3)/16]} />
    <meshBasicMaterial map={map} toneMapped={false} />
  </mesh>;
}

export default function TheatreInterior() {
  return <>
    <NewInteriorControls blocked={blocked} />
    <hemisphereLight intensity={0.85} color="#ffecd7" groundColor="#804562" />
    <directionalLight position={[2,5,4]} intensity={1.2} />
    <pointLight position={[0,3,-4]} intensity={14} distance={8} color="#ffc895" />
    <pointLight position={[-3,2.6,4.5]} intensity={5} distance={4} color={gold} />
    <Box p={[0,-0.06,0]} size={[10,0.12,12]} color="#410e24" />
    <Box p={[0,0.006,0.5]} size={[1.76,0.01,11]} color="#b20f30" />
    <Box p={[0,4.06,0]} size={[10,0.12,12]} color={dark} />
    <Box p={[0,2,-6]} size={[10,4,0.1]} color={dark} />
    <Box p={[0,2,6]} size={[10,4,0.1]} color="#441124" />
    <Box p={[0,0.16,-5.49]} size={[9.85,0.32,1.02]} color={dark} />
    <Box p={[0,0.27,-4.97]} size={[9.8,0.04,0.02]} color={gold} lit />
    <Box p={[0,2.08,-5.74]} size={[5.94,3.39,0.15]} color="#070611" />
    <Sign screen title="LOOGANS TV" p={[0,2.08,-5.65]} width={5.76} />
    {sides.map(s => <group key={s}>
      <Box p={[s*4.95,2,0]} size={[0.1,4,12]} color="#50142c" />
      <Box p={[s*4.86,1,0]} size={[0.08,0.045,12]} color={gold} />
      <Box p={[s*4.78,3.85,0]} size={[0.22,0.046,12]} color={gold} lit />
      <Box p={[s*0.83,0.014,0.5]} size={[0.033,0.005,11]} color={gold} />
      {rows.map(z => <Box key={z} p={[s*0.92,0.07,z]} size={[0.08,0.08,0.28]} color={gold} lit />)}
      {[-3.6,-1,1.6,4.2].map(z => <group key={z}>
        <Box p={[s*4.85,2.44,z]} size={[0.11,1.25,0.5]} color={dark} />
        <Box p={[s*4.75,2.44,z]} size={[0.13,0.82,0.23]} color="#ffe2a0" lit />
      </group>)}
      {Array.from({length:9},(_,i) => <mesh key={i} position={[s*(3.1+i*0.22),2.14,-5.47]}>
        <cylinderGeometry args={[0.16,0.18,3.72,12]} />
        <meshStandardMaterial color={i%2 ? "#930621" : "#c81031"} />
      </mesh>)}
      <Box p={[s*3.91,1.65,-5.27]} size={[1.94,0.11,0.08]} color={gold} />
      <Box p={[s*0.51,1.22,5.86]} size={[0.99,2.44,0.12]} color={dark} />
      <Box p={[s*0.51,1.12,5.77]} size={[0.83,0.08,0.07]} color={gold} />
    </group>)}
    <SeatPart offset={[0,0.26,0]} size={[0.65,0.5,0.54]} color={dark} />
    <SeatPart offset={[0,0.51,-0.05]} size={[0.66,0.19,0.57]} color="#ca1436" />
    <SeatPart offset={[0,0.87,0.24]} size={[0.69,0.92,0.2]} tilt={0.12} color="#a5082c" />
    <SeatPart offset={[0,1.19,0.28]} size={[0.65,0.25,0.22]} tilt={0.12} color="#d52043" />
    {sides.map(s => <SeatPart key={s} offset={[s*0.35,0.65,0]} size={[0.095,0.16,0.66]} color={dark} />)}
    <DoorwayMessage buildingId="LB-THEATER-001" kind="exit" position={[0,1.76,5.77]} rotation={[0,Math.PI,0]} width={1.54} />
    <Sign title="EXIT" p={[0,2.77,5.83]} width={1.65} reverse />
    <Sign title="★ POPCORN ★" p={[-3.36,2.65,5.83]} width={2.84} reverse />
    <Box p={[-3.4,0.5,4.83]} size={[2.65,1,1.13]} color="#a4122c" />
    <Box p={[-3.4,1.03,4.83]} size={[2.76,0.09,1.22]} color={gold} />
    {Array.from({length:8},(_,i) => <Box key={i} p={[-4.55+i*0.33,0.5,4.25]} size={[0.14,0.97,0.04]} color="#fff0bf" />)}
    {[-4.2,-3.54,-2.88,-2.37].map(x => <group key={x} position={[x,1.28,4.6]}>
      <mesh><cylinderGeometry args={[0.17,0.12,0.4,12]} /><meshStandardMaterial color="#d4192d" /></mesh>
      <mesh position={[0,0.19,0]}><dodecahedronGeometry args={[0.175]} /><meshStandardMaterial color="#ffe9a7" /></mesh>
    </group>)}
  </>;
}
