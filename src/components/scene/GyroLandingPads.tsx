"use client";
import { useEffect,useMemo } from "react";
import { CanvasTexture,SRGBColorSpace } from "three";
import { gyroPads,type GyroPad } from "@/lib/gyroPads";

function makeMarking(pad:GyroPad) {
  const canvas=document.createElement("canvas");canvas.width=512;canvas.height=512;
  const c=canvas.getContext("2d")!;
  c.clearRect(0,0,512,512);c.beginPath();c.arc(256,256,255,0,Math.PI*2);c.clip();
  c.fillStyle="#6d7275";c.fillRect(0,0,512,512);
  c.strokeStyle="#50565a";c.lineWidth=2;
  for(let i=64;i<512;i+=96){c.beginPath();c.moveTo(i,0);c.lineTo(i,512);c.moveTo(0,i);c.lineTo(512,i);c.stroke();}
  c.strokeStyle="#f0c347";c.lineWidth=12;c.beginPath();c.arc(256,256,235,0,Math.PI*2);c.stroke();
  c.fillStyle="#f5f3e9";c.textAlign="center";c.textBaseline="middle";
  c.font="bold 204px Arial";c.fillText("H",256,256);
  c.font="bold 31px Arial";c.fillText(pad.short,256,103,350);
  c.font="bold 28px Arial";c.fillText("REFUEL",256,407,320);
  const texture=new CanvasTexture(canvas);texture.colorSpace=SRGBColorSpace;texture.anisotropy=8;return texture;
}
function LandingPad({pad}:{pad:GyroPad}) {
  const map=useMemo(()=>makeMarking(pad),[pad]);
  useEffect(()=>()=>map.dispose(),[map]);
  const w=pad.walk;
  return <group>
    <mesh position={[(w.minX+w.maxX)/2,.073,(w.minZ+w.maxZ)/2]} raycast={()=>null}>
      <boxGeometry args={[w.maxX-w.minX,.10,w.maxZ-w.minZ]}/><meshStandardMaterial color="#a8aaa5" roughness={.96}/>
    </mesh>
    <mesh position={[pad.x,.046,pad.z]} raycast={()=>null}>
      <cylinderGeometry args={[pad.radius,pad.radius,.09,64]}/><meshStandardMaterial color="#62696a" roughness={.94}/>
    </mesh>
    <mesh position={[pad.x,.098,pad.z]} rotation={[-Math.PI/2,0,0]} raycast={()=>null}>
      <planeGeometry args={[pad.radius*2,pad.radius*2]}/><meshStandardMaterial map={map} transparent alphaTest={.5} roughness={.95}/>
    </mesh>
  </group>;
}
export default function GyroLandingPads(){return <>{gyroPads.map(pad=><LandingPad key={pad.id} pad={pad}/>)}</>;}
