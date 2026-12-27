"use client";
import { CanvasTexture,SRGBColorSpace } from "three";
import { useEffect,useMemo } from "react";
import { useGameStore } from "@/state/gameStore";
import { makeRotorcraft,medicalPaintUV } from "@/components/scene/WestAirport";
import { hospitalAirAmbulance as aircraft,hospitalRoofPad } from "@/lib/northFacilities";
import { airAmbulanceBillboard as board } from "@/lib/hospitalInterior";

// This is an original medical variant of Bluff's existing aircraft.
// It shares flight controls while retaining its dedicated rooftop home.
const paint={body:"#c3212b",glass:"#111b25",dark:"#252a2e",metal:"#b3b9bb",white:"#f4f1e7",accent:"#e4a52c",rubber:"#1c2225",red:"#e34437",green:"#23a458",tip:"#ffdb27"};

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

function pilotBoardTexture(){
 const canvas=document.createElement("canvas");canvas.width=1600;canvas.height=900;
 const ctx=canvas.getContext("2d")!;
 ctx.fillStyle="#102d3d";ctx.fillRect(0,0,1600,900);
 ctx.strokeStyle="#d7e3e4";ctx.lineWidth=12;ctx.strokeRect(18,18,1564,864);
 ctx.fillStyle="#a92735";ctx.fillRect(34,34,1532,150);
 ctx.textAlign="center";ctx.textBaseline="middle";ctx.fillStyle="#fff8ec";
 ctx.font="bold 68px Arial, sans-serif";ctx.fillText("EMERGENCY RESPONSE PILOTS",800,109,1460);
 ctx.font="600 49px Arial, sans-serif";ctx.fillText("In the full game, you must pass",800,246);
 ctx.fillStyle="#ffe2a0";ctx.font="bold 50px Arial, sans-serif";ctx.fillText("Emergency Response Pilot Training",800,313,1450);
 ctx.fillText("and Certification",800,376);
 ctx.fillStyle="#fff8ec";ctx.font="600 47px Arial, sans-serif";ctx.fillText("before you can fly this helicopter.",800,441);
 ctx.fillStyle="#c5e5e7";ctx.font="600 45px Arial, sans-serif";ctx.fillText("Earn points by completing search and rescue missions.",800,531,1460);
 ctx.fillStyle="#e4bc58";ctx.fillRect(35,604,1530,258);
 ctx.fillStyle="#142f3b";ctx.font="bold 55px Arial, sans-serif";ctx.fillText("PLAYER TEST FLIGHTS ARE ENABLED",800,666,1450);
 ctx.font="600 43px Arial, sans-serif";ctx.fillText("Go ahead and try not to crash!",800,774,1450);
 const t=new CanvasTexture(canvas);t.colorSpace=SRGBColorSpace;t.anisotropy=8;return t;
}
function PilotBillboard(){
 const map=useMemo(pilotBoardTexture,[]);useEffect(()=>()=>map.dispose(),[map]);
 return <group position={[board.x,hospitalRoofPad.y,board.z]}>
  {[-1,1].map(s=><group key={s} position={[s*(board.width/2-.37),0,0]}>
   <mesh position={[0,1.4,0]}><boxGeometry args={[.12,2.8,.13]}/><meshStandardMaterial color="#82969a" roughness={.8}/></mesh>
   <mesh position={[0,.055,0]}><boxGeometry args={[.38,.11,.38]}/><meshStandardMaterial color="#586b70"/></mesh>
  </group>)}
  <mesh position={[0,1.85,0]}><boxGeometry args={[board.width,board.height,.12]}/><meshStandardMaterial color="#253d47"/></mesh>
  <mesh position={[0,1.85,.067]}><planeGeometry args={[board.width-.04,board.height-.04]}/><meshBasicMaterial map={map} toneMapped={false}/></mesh>
 </group>;
}
function PilotStep(){
 // On the positive-X/pilot side, immediately ahead of the rescue litter.
 return <group position={[1.40,.61,1.55]}>
   <mesh><boxGeometry args={[.52,.085,.64]}/><meshStandardMaterial color="#829298" metalness={.6} roughness={.45}/></mesh>
   {[-.25,-.125,0,.125,.25].map(z=><mesh key={z} position={[0,.047,z]}><boxGeometry args={[.43,.015,.04]}/><meshStandardMaterial color="#29383c" roughness={.95}/></mesh>)}
   {[-.23,.23].map(z=><mesh key={z} position={[-.28,.08,z]} rotation={[0,0,-.31]}><boxGeometry args={[.43,.075,.075]}/><meshStandardMaterial color="#8e9ba0" metalness={.5} roughness={.48}/></mesh>)}
 </group>;
}
export default function HospitalAirAmbulance(){
  const occupied=useGameStore(s=>s.mode==="flight"&&s.flightId===aircraft.id);
  const parked=useGameStore(s=>s.medicalParked);
  const parts=useMemo(()=>makeRotorcraft("helicopter",true),[]);
  const maps=useMemo(medicalPaint,[]);
  useEffect(()=>()=>{parts.forEach(p=>p.geometry.dispose());maps.map.dispose();maps.roughnessMap.dispose();},[parts,maps]);
  return <>
    <PilotBillboard/>
    {/* Independent parking bay, not marked with a landing H. */}
    <group position={[aircraft.x,hospitalRoofPad.y+.018,aircraft.z-1.1]}>
      {[-1,1].flatMap(side=>[-1,1].map(end=><group key={side+":"+end} position={[side*3.05,0,end*5.5]}>
        <mesh position={[-side*.65,0,0]} rotation={[-Math.PI/2,0,0]}><planeGeometry args={[1.4,.10]}/><meshBasicMaterial color="#e9c54b"/></mesh>
        <mesh position={[0,0,-end*.65]} rotation={[-Math.PI/2,0,0]}><planeGeometry args={[.10,1.4]}/><meshBasicMaterial color="#e9c54b"/></mesh>
      </group>))}
    </group>
    <group name={aircraft.id} visible={!occupied} position={parked?.remote?[parked.x,parked.y-.172*aircraft.scale+.008,parked.z]:[aircraft.x,aircraft.y,aircraft.z]} rotation={[0,parked?.yaw??0,0]} scale={aircraft.scale}>
      <PilotStep/>
      {parts.map(({paint:finish,geometry})=><mesh key={finish} geometry={geometry}>
        <meshStandardMaterial color={finish==="body"?"#ffffff":paint[finish]} map={finish==="body"?maps.map:undefined} roughnessMap={finish==="body"?maps.roughnessMap:undefined} roughness={finish==="glass"?.18:finish==="body"?.60:finish==="metal"?.35:.72} metalness={finish==="metal"?.52:finish==="body"?.18:finish==="glass"?.12:0}/>
      </mesh>)}
    </group>
  </>;
}
