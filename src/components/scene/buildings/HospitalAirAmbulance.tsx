"use client";
import { CanvasTexture,SRGBColorSpace } from "three";
import { useEffect,useMemo } from "react";
import { makeRotorcraft,medicalPaintUV } from "@/components/scene/WestAirport";
import { hospitalAirAmbulance as aircraft,hospitalRoofPad } from "@/lib/northFacilities";

// This is an original static medical variant of Bluff's existing aircraft.
// It intentionally does not register as a gyrocopter or a landable pad.
const paint={body:"#c3212b",glass:"#111b25",dark:"#252a2e",metal:"#b3b9bb",white:"#f4f1e7",accent:"#e4a52c",rubber:"#1c2225",red:"#e34437",green:"#23a458"};

// Both sides of the fuselage use the same projected paint layout. The glass
// outlines and lettering live in the aircraft's actual material, so nothing
// can float in front of or intersect the curved shell.
function medicalPaint(){
 const canvas=document.createElement("canvas"),rough=document.createElement("canvas");
 canvas.width=rough.width=2048;canvas.height=rough.height=1024;
 const ctx=canvas.getContext("2d")!,rc=rough.getContext("2d")!;
 ctx.fillStyle=paint.body;ctx.fillRect(0,0,2048,1024);
 rc.fillStyle="#929292";rc.fillRect(0,0,2048,1024);
 function point(z:number,y:number,side:number,region:"cabin"|"tail"="cabin"){
   const [u,v]=medicalPaintUV(z,y,side,region);return [u*2048,(1-v)*1024] as const;
 }
 function window(z:number,y:number,rz:number,ry:number,side:number){
   const [x,py]=point(z,y,side);
   const [zx,yy]=point(z+rz,y+ry,side);
   const rx=Math.abs(zx-x),rY=Math.abs(yy-py);
   // Anti-aliased oval glazing, with a slim inset rubber surround.
   ctx.beginPath();ctx.ellipse(x,py,rx+3,rY+3,0,0,Math.PI*2);ctx.fillStyle="#273039";ctx.fill();
   ctx.beginPath();ctx.ellipse(x,py,rx,rY,0,0,Math.PI*2);
   const tint=ctx.createLinearGradient(x,py-rY,x,py+rY);
   tint.addColorStop(0,"#426170");tint.addColorStop(.38,"#203743");tint.addColorStop(1,"#101d27");ctx.fillStyle=tint;ctx.fill();
   rc.beginPath();rc.ellipse(x,py,rx,rY,0,0,Math.PI*2);rc.fillStyle="#303030";rc.fill();
 }
 function label(value:string,z:number,y:number,height:number,width:number,side:number,region:"cabin"|"tail"){
   const [x,py]=point(z,y,side,region);
   const [xx,yy]=point(z+width/2,y+height,side,region);
   ctx.fillStyle="#fff5e9";ctx.font="600 "+Math.round(Math.abs(yy-py))+"px Arial, sans-serif";
   ctx.textAlign="center";ctx.textBaseline="middle";ctx.fillText(value,x,py,Math.abs(xx-x)*2);
 }
 for(const side of [-1,1]){
   window(1.87,2.13,.76,.40,side);
   window(-.04,2.03,.64,.37,side);
   window(-1.18,2.02,.36,.31,side);
   label("BLUFF AIR AMBULANCE",.14,1.47,.21,3.22,side,"cabin");
   label("BLUFF-01",-3.62,2.24,.20,1.25,side,"tail");
 }
 const map=new CanvasTexture(canvas);map.colorSpace=SRGBColorSpace;map.anisotropy=8;
 const roughnessMap=new CanvasTexture(rough);roughnessMap.anisotropy=4;
 return {map,roughnessMap};
}
export default function HospitalAirAmbulance(){
  const parts=useMemo(()=>makeRotorcraft("helicopter",true),[]);
  const maps=useMemo(medicalPaint,[]);
  useEffect(()=>()=>{parts.forEach(p=>p.geometry.dispose());maps.map.dispose();maps.roughnessMap.dispose();},[parts,maps]);
  return <>
    {/* Independent parking bay, not marked with a landing H. */}
    <group position={[aircraft.x,hospitalRoofPad.y+.018,aircraft.z-1.1]}>
      {[-1,1].flatMap(side=>[-1,1].map(end=><group key={side+":"+end} position={[side*3.05,0,end*5.5]}>
        <mesh position={[-side*.65,0,0]} rotation={[-Math.PI/2,0,0]}><planeGeometry args={[1.4,.10]}/><meshBasicMaterial color="#e9c54b"/></mesh>
        <mesh position={[0,0,-end*.65]} rotation={[-Math.PI/2,0,0]}><planeGeometry args={[.10,1.4]}/><meshBasicMaterial color="#e9c54b"/></mesh>
      </group>))}
    </group>
    <group name={aircraft.id} position={[aircraft.x,aircraft.y,aircraft.z]} scale={aircraft.scale}>
      {parts.map(({paint:finish,geometry})=><mesh key={finish} geometry={geometry}>
        <meshStandardMaterial color={finish==="body"?"#ffffff":paint[finish]} map={finish==="body"?maps.map:undefined} roughnessMap={finish==="body"?maps.roughnessMap:undefined} roughness={finish==="glass"?.18:finish==="body"?.60:finish==="metal"?.35:.72} metalness={finish==="metal"?.52:finish==="body"?.18:finish==="glass"?.12:0}/>
      </mesh>)}
    </group>
  </>;
}
