"use client";

import { RING_EDGE_X } from "@/lib/streetDimensions";
import { curbWidth } from "@/lib/streetLayout";
import DoorwayMessage from "@/components/scene/DoorwayMessage";

import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import { CanvasTexture, MathUtils, SRGBColorSpace, type Group } from "three";
import { bluffTunes, tunesDoorWidth, tunesFront, type Vec3 } from "@/data/town";
import { useGameStore } from "@/state/gameStore";

const ink = "#121329", steel = "#353753", pink = "#ff359f", blue = "#43faff";
const sides = [-1, 1];
const half = tunesDoorWidth / 2;

function Bar({ p, size, color = ink, neon = false }: { p: Vec3; size: Vec3; color?: string; neon?: boolean }) {
  return <mesh position={p}><boxGeometry args={size} />
    {neon ? <meshBasicMaterial color={color} toneMapped={false} /> : <meshStandardMaterial color={color} />}
  </mesh>;
}

type Art = "logo" | "stage" | "poster" | "admission" | "exit";
function Panel({ kind, p, w, h, yaw = 0 }: { kind: Art; p: Vec3; w: number; h: number; yaw?: number }) {
  const map = useMemo(() => {
    const canvas = document.createElement("canvas");
    const W = canvas.width = kind === "poster" ? 512 : 1536;
    const H = canvas.height = Math.round(W*h/w);
    const c = canvas.getContext("2d")!;
    const gradient = c.createLinearGradient(0,0,W,H);
    gradient.addColorStop(0,blue);
    gradient.addColorStop(0.5,"#ad72ff");
    gradient.addColorStop(1,pink);
    c.fillStyle = "#090927";
    c.fillRect(0,0,W,H);
    c.textAlign = "center";
    c.textBaseline = "middle";
    function label(text: string, y: number, size: number, color: string) {
      c.font = "900 " + size + "px Arial, sans-serif";
      c.fillStyle = color;
      c.shadowColor = color;
      c.shadowBlur = 10;
      c.fillText(text,W/2,H*y,W*0.94);
      c.shadowBlur = 0;
    }
    if (kind === "admission" || kind === "exit") {
      label(kind === "exit" ? "EXIT" : "★   FREE ADMISSION   ★",0.53,H*0.69,blue);
    } else if (kind === "poster") {
      c.fillStyle = gradient;
      c.fillRect(0,0,W,H);
      c.fillStyle = ink;
      c.beginPath(); c.arc(W/2,H*0.38,W*0.45,0,Math.PI*2); c.fill();
      for (let i=1;i<10;i++) {
        c.strokeStyle = "#454064"; c.lineWidth=2;
        c.beginPath(); c.arc(W/2,H*0.38,65+i*17,0,Math.PI*2); c.stroke();
      }
      label("♫",0.38,160,blue);
      c.fillStyle = ink;
      c.fillRect(0,H*0.71,W,H*0.29);
      label("BLUFF TUNES",0.81,66,"#ffffff");
      label("INDEPENDENT MUSIC",0.92,34,blue);
    } else {
      const stage = kind === "stage";
      c.fillStyle = gradient;
      for (let i=0;i<120;i++) {
        const a = 0.06+0.21*Math.pow(Math.sin(i*0.17),2)+0.10*Math.sin(i*1.4)**2;
        if (!stage && i>9 && i<110) continue;
        c.fillRect(i*W/120,(stage ? 1-a : 0.43-a/2)*H,7,a*H);
      }
      label("BLUFF TUNES",stage ? 0.34 : 0.4,stage ? 182 : H*0.62,"#f9f7ff");
      label(stage ? "WALK UP TO CHOOSE AN ARTIST" : "YOUR MUSIC. OUR STAGE.",stage ? 0.56 : 0.81,stage ? 62 : H*0.19,blue);
    }
    const texture = new CanvasTexture(canvas);
    texture.colorSpace = SRGBColorSpace;
    texture.anisotropy = 4;
    return texture;
  },[kind,w,h]);
  useEffect(() => () => map.dispose(),[map]);
  return <mesh position={p} rotation={[0,yaw,0]}><planeGeometry args={[w,h]} />
    <meshBasicMaterial map={map} toneMapped={false} />
  </mesh>;
}

function SlidingGlass({ side }: { side: number }) {
  const panel = useRef<Group>(null);
  useFrame((_,dt) => {
    if (!panel.current) return;
    const { mode, playerPosition: [x,,z], businessEntryLockUntil } = useGameStore.getState();
    const open = mode === "street" && Date.now()>=businessEntryLockUntil && x <= tunesFront && x > tunesFront-3.6 &&
      Math.abs(z-bluffTunes.position[2]) < half+0.5;
    const pos = panel.current.position;
    pos.x = MathUtils.damp(pos.x,side*(half/2+(open ? half+0.04 : 0)),12,dt);
  });
  return <group ref={panel} name={"tunes-glass-"+side} position={[side*half/2,1.61,0.16]}>
    <mesh><planeGeometry args={[half,3]} /><meshBasicMaterial transparent opacity={0.42} color="#53cbff" /></mesh>
    {sides.map(s => <group key={s}>
      <Bar p={[s*(half/2-0.025),0,0]} size={[0.05,3,0.06]} color={steel} />
      <Bar p={[0,s*1.45,0]} size={[half,0.1,0.06]} color={steel} />
    </group>)}
    <Bar p={[-side*0.45,-0.15,0.07]} size={[0.045,0.64,0.06]} color={blue} neon />
  </group>;
}

export default function BluffTunes() {
  const [depth,height,width] = bluffTunes.size;
  const apron = 1.8;
  const pathLength = tunesFront - RING_EDGE_X - curbWidth - apron;
  const pathCentre = apron + pathLength / 2;
  return <group position={bluffTunes.position} rotation={[0,-Math.PI/2,0]}>
    <Bar p={[0,height/2,0]} size={[width,height,depth]} />
    <Bar p={[0,height,0]} size={[width+0.2,0.16,depth+0.2]} color={steel} />
    <Bar p={[0,height-0.17,0]} size={[width+0.08,0.09,depth+0.08]} neon color={pink} />
    <group position={[0,0,depth/2]}>
      <Bar p={[0,0.05,apron / 2]} size={[17.98,0.1,apron]} color="#808497" />
      <Bar p={[0,0.035,pathCentre]} size={[3.5,0.07,pathLength]} color="#bbc1cc" />
      {[0.25,0.5,0.75].map(f => <Bar key={f} p={[0,0.074,apron + f * pathLength]} size={[3.5,0.005,0.032]} color={steel} />)}
      <Bar p={[0,1.62,0.025]} size={[5.6,3.04,0.04]} color="#080722" />
      <DoorwayMessage buildingId="LB-TUNES-001" kind="entrance" position={[0,1.64,0.065]} rotation={[0,0,0]} width={2.1} />
      <Bar p={[0,3.56,0.43]} size={[9,0.8,0.86]} color={steel} />
      <Bar p={[0,3.19,0.44]} size={[9.03,0.055,0.90]} color={pink} neon />
      <Panel kind="admission" p={[0,3.56,0.87]} w={8.85} h={0.62} />
      <Panel kind="logo" p={[0,5.34,0.09]} w={12.6} h={2.5} />
      {sides.map(s => <group key={s}>
        <SlidingGlass side={s} />
        <Bar p={[s*1.68,0.08,pathCentre]} size={[0.055,0.02,pathLength]} neon color={blue} />
        <Bar p={[s*2.77,1.6,0.08]} size={[0.06,3,0.1]} neon color={blue} />
        <Panel kind="poster" p={[s*4.98,1.88,0.08]} w={1.72} h={2.94} />
        <Bar p={[s*7.56,3.65,0.12]} size={[2.65,7.3,0.32]} color={steel} />
        {[3.1,4.8,6.9,5.6,3.9].map((y,i) => <Bar key={i} p={[s*(6.63+i*0.46),y/2+0.2,0.3]}
          size={[0.19,y,0.09]} color={i%2 ? pink : blue} neon />)}
        <Panel kind="logo" p={[s*(width/2+0.02),4.4,-6]} w={10.8} h={2.35} yaw={s*Math.PI/2} />
      </group>)}
    </group>
  </group>;
}

// A walkable concert floor ready for the artist browser in the next phase.
export function TunesStage() {
  return <>
    <ambientLight intensity={1.2} />
    <pointLight position={[0,4,-2]} intensity={28} color="#b48cff" />
    <Bar p={[0,-0.05,0]} size={[10,0.1,12]} color="#252142" />
    <Bar p={[0,5.55,0]} size={[10,0.1,12]} />
    <Bar p={[0,2.75,-6]} size={[10,5.5,0.1]} />
    <Bar p={[0,2.75,6]} size={[10,5.5,0.1]} />
    <Bar p={[0,1.25,5.87]} size={[1.9,2.5,0.12]} color={steel} />
    <DoorwayMessage buildingId="LB-TUNES-001" kind="exit" position={[0,1.51,5.78]} rotation={[0,Math.PI,0]} width={1.68} />
    <Panel kind="exit" p={[0,2.82,5.79]} w={1.8} h={0.44} yaw={Math.PI} />
    <Bar p={[0,0.29,-5.26]} size={[10,0.58,1.48]} color={steel} />
    <Bar p={[0,0.52,-4.5]} size={[10,0.045,0.04]} neon color={blue} />
    <Panel kind="stage" p={[0,2.99,-5.84]} w={9.46} h={4.58} />
    {sides.map(s => <group key={s}>
      <Bar p={[s*4.97,2.75,0]} size={[0.1,5.5,12]} />
      <Bar p={[s*0.89,1.25,5.79]} size={[0.04,2.5,0.04]} color={blue} neon />
      <Bar p={[s*4.28,1.22,-4.18]} size={[1.12,2.44,0.76]} color="#090915" />
      {[0.65,1.8].map(y => <mesh key={y} position={[s*4.28,y,-3.78]}>
        <ringGeometry args={[0.41,0.45,32]} /><meshBasicMaterial color={pink} toneMapped={false} />
      </mesh>)}
      {[-3,-1,1,3,5].map(z => <group key={z}>
        <Bar p={[s*4.87,2.65,z]} size={[0.07,5.3,0.07]} color={z%4===1 ? pink : blue} neon />
        <Bar p={[s*4.34,0.008,z]} size={[1,0.01,0.06]} color={blue} neon />
      </group>)}
    </group>)}
  </>;
}
