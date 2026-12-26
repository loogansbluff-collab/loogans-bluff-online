"use client";
import { useEffect,useMemo } from "react";
import { CanvasTexture,SRGBColorSpace } from "three";
import { serviceAlleys,serviceAlleySign,SERVICE_CURB_WIDTH } from "@/lib/serviceAlleys";

function makeSign(){
  const canvas=document.createElement("canvas");canvas.width=768;canvas.height=384;
  const ctx=canvas.getContext("2d")!;
  ctx.fillStyle="#143d2b";ctx.fillRect(0,0,768,384);
  ctx.strokeStyle="#f5f0c7";ctx.lineWidth=10;ctx.strokeRect(14,14,740,356);
  ctx.fillStyle="#fff9df";ctx.textAlign="center";ctx.textBaseline="middle";
  ctx.font="bold 64px Arial";ctx.fillText("BLUFF DISPOSAL",384,82);
  ctx.fillStyle="#f2d86f";ctx.font="bold 39px Arial";ctx.fillText("SERVICE VEHICLES ONLY",384,164);
  ctx.strokeStyle="#95ad95";ctx.lineWidth=4;ctx.beginPath();ctx.moveTo(45,210);ctx.lineTo(723,210);ctx.stroke();
  ctx.fillStyle="#fff9df";ctx.font="bold 43px Arial";ctx.fillText("DUMPSTER DIVING",384,255);
  ctx.font="bold 36px Arial";ctx.fillText("AT YOUR OWN RISK",384,314);
  const t=new CanvasTexture(canvas);t.colorSpace=SRGBColorSpace;t.anisotropy=4;return t;
}
export default function ServiceAlleys(){
  const sign=useMemo(makeSign,[]);useEffect(()=>()=>sign.dispose(),[sign]);
  return <group>
    {serviceAlleys.map(a=>{
      const length=a.outer-a.inner,centre=a.side*(a.outer+a.inner)/2;
      const marker=serviceAlleySign(a);
      return <group key={a.id}>
        <mesh position={[centre,.02,a.z]}><boxGeometry args={[length,.04,a.width]}/><meshStandardMaterial color="#51565a" roughness={.98}/></mesh>
        {/* Solid, short curbs along both sides and across the dead end. */}
        {[-1,1].map(side=><mesh key={side} position={[centre,.0585,a.z+side*(a.width/2+SERVICE_CURB_WIDTH/2)]}><boxGeometry args={[length,.117,SERVICE_CURB_WIDTH]}/><meshStandardMaterial color="#c8c6bd" roughness={.95}/></mesh>)}
        <mesh position={[a.side*(a.inner-SERVICE_CURB_WIDTH/2),.0585,a.z]}><boxGeometry args={[SERVICE_CURB_WIDTH,.117,a.width+2*SERVICE_CURB_WIDTH]}/><meshStandardMaterial color="#c8c6bd" roughness={.95}/></mesh>
        {/* Maintain pedestrian continuity across the inside ring sidewalk. */}
        {Array.from({length:Math.floor(a.width/.42)},(_,i)=><mesh key={i} position={[a.side*(a.outer-.55),.052,a.z+(i-(Math.floor(a.width/.42)-1)/2)*.42]}><boxGeometry args={[.78,.012,.24]}/><meshBasicMaterial color="#f7f1df"/></mesh>)}
        <group position={[marker.x,0,marker.z]} rotation={[0,marker.yaw,0]}>
          {/* Post meets the bottom of the board, recessed behind its printed face. */}
          <mesh position={[0,.6325,-.06]}><boxGeometry args={[.095,1.265,.095]}/><meshStandardMaterial color="#81908b"/></mesh>
          <mesh position={[0,1.65,0]}><boxGeometry args={[1.62,.81,.07]}/><meshStandardMaterial color="#203a2d"/></mesh>
          <mesh position={[0,1.65,.041]}><planeGeometry args={[1.6,.8]}/><meshBasicMaterial map={sign} toneMapped={false}/></mesh>
        </group>
      </group>;
    })}
  </group>;
}
