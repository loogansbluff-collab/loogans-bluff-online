"use client";
import { useMemo,useEffect } from "react";
import { CanvasTexture,SRGBColorSpace } from "three";
import TreeScenery,{type TreePlacement} from "./TreeScenery";
import { islandX,trees } from "@/lib/resort";

function texture(
  w: number,
  h: number,
  paint: (c: CanvasRenderingContext2D) => void,
) {
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  paint(canvas.getContext("2d")!);
  const map = new CanvasTexture(canvas);
  map.colorSpace = SRGBColorSpace;
  map.anisotropy = 4;
  return map;
}

function directions(reverse = false) {
  return texture(1536, 640, (c) => {
    c.textAlign = "center";
    c.textBaseline = "middle";
    for (const side of [-1, 1]) {
      c.save();
      c.translate(768, side < 0 ? 154 : 486);
      const arrow = reverse ? -side : side;
      c.beginPath();
      c.moveTo(arrow * 758, 0);
      c.lineTo(arrow * 566, -145);
      c.lineTo(-arrow * 658, -145);
      c.lineTo(-arrow * 658, 145);
      c.lineTo(arrow * 566, 145);
      c.closePath();
      c.fillStyle = side < 0 ? "#103e32" : "#702438";
      c.fill();
      c.lineWidth = 10;
      c.strokeStyle = "#ebc273";
      c.stroke();
      c.fillStyle = "#fff5d9";
      c.font = "900 129px Georgia, serif";
      c.fillText(side < 0 ? "GOLF COURSE" : "CASINO", -arrow * 38, -44, 1160);
      c.font = "bold 74px sans-serif";
      c.fillStyle = "#ffda89";
      c.fillText(
        side < 0
          ? "This way if you dare."
          : "This way if you still have money.",
        -arrow * 38,
        69,
        1180,
      );
      c.restore();
    }
  });
}

export default function ResortEntrance(){
  const sign=useMemo(()=>directions(),[]),back=useMemo(()=>directions(true),[]);
  const resortTrees=useMemo<TreePlacement[]>(()=>trees.map((z,i)=>({x:islandX,z,kind:"linden",height:4.8+i%2*.22,radius:1.35,variant:i+80})),[]);
  useEffect(()=>()=>{sign.dispose();back.dispose();},[sign,back]);
  return <group>
    <TreeScenery trees={resortTrees}/>
    {/* Retain the original directional humor off the roadway, not in the new through junction. */}
    <group position={[175.8,0,-74.5]}>
      {[-1,1].map(s=><group key={s}>
        <mesh position={[0,2,s*2.1]}><boxGeometry args={[.32,4,.32]}/><meshStandardMaterial color="#77462c"/></mesh>
        <mesh position={[0,4,s*2.1]}><sphereGeometry args={[.23,12,8]}/><meshStandardMaterial color="#efb553"/></mesh>
        <mesh position={[s*.19,2.41,0]} rotation={[0,s*Math.PI/2,0]}><planeGeometry args={[7.2,3]}/><meshBasicMaterial map={s<0?sign:back} alphaTest={.5} toneMapped={false}/></mesh>
      </group>)}
    </group>
  </group>;
}
