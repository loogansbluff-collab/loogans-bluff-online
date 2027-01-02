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
  const c=document.createElement("canvas");c.width=1024;c.height=256;
  const ctx=c.getContext("2d")!;
  ctx.fillStyle="#f4f2e9";ctx.fillRect(0,0,1024,256);
  ctx.strokeStyle="#b12029";ctx.lineWidth=13;ctx.strokeRect(10,10,1004,236);
  ctx.fillStyle="#b12029";ctx.textAlign="center";ctx.textBaseline="middle";
  ctx.font="bold 94px Arial";ctx.fillText("AIR AMBULANCE",512,83,950);
  ctx.font="bold 77px Arial";ctx.fillText("REFUEL ONLY",512,180,950);
  const t=new CanvasTexture(c);t.colorSpace=SRGBColorSpace;return t;
 },[]);
 useEffect(()=>()=>texture.dispose(),[texture]);
 return <mesh position={[17.735,2.64,0]} rotation={[0,-Math.PI/2,0]}><planeGeometry args={[8.8,1.12]}/><meshBasicMaterial map={texture} toneMapped={false}/></mesh>;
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
   <Block p={[17.76,1.45,-2.95]} size={[.07,2.3,1.12]} color="#6c736d"/>
   <Block p={[17.72,1.45,.2]} size={[.075,2.22,1.30]} color="#364648"/>
   <Block p={[17.66,1.05,.66]} size={[.10,.25,.06]} color="#d4d7cd"/>
   <Block p={[17.73,1.3,2.8]} size={[.09,1.75,1.9]} color="#828981"/>
   {Array.from({length:6},(_,i)=><Block key={i} p={[17.66,1.8-i*.16,2.8]} size={[.055,.057,1.65]} color="#454f50"/>)}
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
