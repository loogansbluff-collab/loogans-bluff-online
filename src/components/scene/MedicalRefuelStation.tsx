"use client";
import {useEffect,useMemo} from "react";
import {CanvasTexture,SRGBColorSpace} from "three";
import {MEDICAL_REFUEL_APRON,westMedicalRefuelSite as s} from "@/lib/westHighway";
import FlightObstacleGroup from "./FlightObstacleGroup";

type V=[number,number,number];
function Block({p,size,color}:{p:V;size:V;color:string}){
 return <mesh position={p}><boxGeometry args={size}/><meshStandardMaterial color={color} roughness={.82}/></mesh>;
}
function StationSign(){
 const texture=useMemo(()=>{
  const c=document.createElement("canvas");c.width=2048;c.height=256;
  const ctx=c.getContext("2d")!;
  ctx.fillStyle="#f4f2e9";ctx.fillRect(0,0,2048,256);
  ctx.strokeStyle="#b12029";ctx.lineWidth=13;ctx.strokeRect(10,10,2028,236);
  ctx.fillStyle="#b12029";ctx.textAlign="center";ctx.textBaseline="middle";
  ctx.font="bold 108px Arial";ctx.fillText("AIR AMBULANCE",1024,73,1940);
  ctx.font="bold 95px Arial";ctx.fillText("REFUEL ONLY",1024,180,1940);
  const t=new CanvasTexture(c);t.colorSpace=SRGBColorSpace;t.anisotropy=8;return t;
 },[]);
 useEffect(()=>()=>texture.dispose(),[texture]);
 return <group><Block p={[17.55,3.52,0]} size={[.14,1.12,8.9]} color="#a82c32"/><mesh position={[17.47,3.52,0]} rotation={[0,-Math.PI/2,0]}><planeGeometry args={[8.8,1.10]}/><meshBasicMaterial map={texture} toneMapped={false}/></mesh>{[-3.6,3.6].map(z=><Block key={z} p={[17.63,3.07,z]} size={[.24,.36,.14]} color="#656b68"/>)}</group>;
}
export default function MedicalRefuelStation(){
 const [left,right,front,back]=MEDICAL_REFUEL_APRON;
 return <group position={[s.x,s.y,s.z]} rotation={[0,s.rotation,0]}>
  {/* Flat, surveyed landing apron. Its top agrees with flightGroundHeight. */}
  <Block p={[(left+right)/2,(s.baseY-s.y)/2,(front+back)/2]} size={[right-left,s.y-s.baseY,back-front]} color="#aeb5b5"/>
  <mesh position={[0,.016,0]} rotation={[-Math.PI/2,0,0]}><ringGeometry args={[7.65,8.05,64]}/><meshBasicMaterial color="#fffdf0"/></mesh>
  <Block p={[-1.75,.025,0]} size={[.72,.025,4.8]} color="#fffdf0"/>
  <Block p={[1.75,.025,0]} size={[.72,.025,4.8]} color="#fffdf0"/>
  <Block p={[0,.025,0]} size={[3.5,.025,.72]} color="#fffdf0"/>
  {[-1,1].flatMap(a=>[-1,1].map(b=><group key={a+":"+b} position={[a*9.2,.035,b*9.2]}>
    <mesh><cylinderGeometry args={[.22,.26,.07,12]}/><meshBasicMaterial color="#76ff9e"/></mesh>
   </group>))}
  <FlightObstacleGroup>
   {/* Low, prefab metal fuel-services module, inspired by the supplied photo. */}
   <Block p={[20,1.45,0]} size={[4.4,2.9,9.6]} color="#9a9e92"/>
   <Block p={[20,2.97,0]} size={[4.6,.17,9.85]} color="#c2c6bb"/>
   {/* Recessed-looking window with a metallic frame, sash and tinted glass. */}
   <Block p={[17.73,1.65,-3.0]} size={[.14,1.22,1.9]} color="#d6dad3"/>
   <Block p={[17.64,1.65,-3.0]} size={[.055,1.04,1.72]} color="#527681"/>
   <Block p={[17.595,1.65,-3.0]} size={[.035,1.04,.08]} color="#c5cac5"/>
   <Block p={[17.59,1.65,-3.0]} size={[.035,.07,1.72]} color="#c5cac5"/>
   <Block p={[17.55,1.15,-3.0]} size={[.30,.09,2.02]} color="#c4c9c4"/>
   {/* Proper service door, jambs, inset panel and hardware. */}
   <Block p={[17.73,1.17,-.55]} size={[.13,2.28,1.38]} color="#d4d8d0"/>
   <Block p={[17.63,1.16,-.55]} size={[.08,2.16,1.23]} color="#717b76"/>
   <Block p={[17.57,.24,-.55]} size={[.05,.29,1.16]} color="#aab5b6"/>
   <Block p={[17.57,1.10,-.10]} size={[.12,.11,.22]} color="#d7ddd9"/>
   <Block p={[17.59,2.02,-.55]} size={[.05,.12,.70]} color="#c3c9c4"/>
   {/* Open recessed-style aviation dispenser cabinet (decorative only). */}
   <group position={[17.2,1.20,2.75]}>
    <Block p={[.28,0,0]} size={[.45,2.24,2.55]} color="#344248"/>
    {[-1,1].map(v=><Block key={v} p={[0,0,v*1.28]} size={[.95,2.35,.12]} color="#bac3c1"/>)}
    {[-1.15,1.15].map(y=><Block key={y} p={[0,y,0]} size={[.95,.13,2.68]} color="#c4cdca"/>)}
    <Block p={[.015,.72,0]} size={[.24,.56,2.24]} color="#839397"/>
    {[-.69,0,.69].map((z,i)=><group key={z} position={[-.14,.75,z]}>
      <mesh rotation={[0,0,Math.PI/2]}><cylinderGeometry args={[.20,.20,.11,24]}/><meshStandardMaterial color="#202d30"/></mesh>
      <mesh position={[-.07,0,0]} rotation={[0,0,Math.PI/2]}><cylinderGeometry args={[.155,.155,.025,24]}/><meshBasicMaterial color="#e3ece7"/></mesh>
      <Block p={[-.095,.035,i===1?.035:-.03]} size={[.023,.12,.025]} color="#bd3339"/>
    </group>)}
    <Block p={[-.15,.32,0]} size={[.21,.12,2.15]} color="#b6beb9"/>
    {[-.68,.68].map((z,i)=><group key={z} position={[-.36,-.42,z]}>
     <mesh rotation={[0,-Math.PI/2,0]}><torusGeometry args={[.37,.047,10,32,Math.PI*1.65]}/><meshStandardMaterial color="#20282b"/></mesh>
     <Block p={[-.025,.30,.14]} size={[.14,.36,.14]} color={i===0?"#b63439":"#315e84"}/>
     <Block p={[-.07,.47,.22]} size={[.13,.10,.25]} color="#c6d0d0"/>
    </group>)}
   </group>
   <Block p={[21.15,3.23,2.45]} size={[1.2,.45,1.4]} color="#888e89"/>
   <Block p={[21.6,1.08,-3.0]} size={[.5,2.16,.76]} color="#6b716a"/>
   <StationSign/>
   {/* Guardrail and equipment kept outside the rotor/landing clearance. */}
   {[-1,1].map(v=><group key={v}>
    <Block p={[15.6,.66,v*7.1]} size={[.16,.12,3.8]} color="#86969b"/>
    <Block p={[15.6,.98,v*7.1]} size={[.16,.12,3.8]} color="#b3bfc0"/>
    {[5.4,8.8].map(z=><Block key={z} p={[15.6,.59,v*z]} size={[.15,1.18,.15]} color="#7d8d91"/>)}
    <Block p={[23.9,1.6,v*6.3]} size={[.17,3.2,.17]} color="#a6b0af"/>
    <Block p={[23.9,3.2,v*6.3]} size={[.63,.22,.36]} color="#f5e7bd"/>
   </group>)}
   <Block p={[22.8,.66,6.4]} size={[1.2,1.32,1.15]} color="#888e8b"/>
   <Block p={[22.8,1.35,6.4]} size={[1.26,.10,1.22]} color="#c3c8be"/>
  </FlightObstacleGroup>
 </group>;
}
