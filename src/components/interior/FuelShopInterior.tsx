"use client";
import {useEffect,useMemo,useState} from "react";
import {CanvasTexture,RepeatWrapping,SRGBColorSpace} from "three";
import type {WestFuelStation} from "@/lib/westHighway";
import {FUEL_SHOP_ROOM,nextFuelDoorJoke} from "@/lib/fuelStationDoors";
import DoorwayMessage from "@/components/scene/DoorwayMessage";
import {fuelShopFixtures,fuelShopBlocked} from "@/lib/fuelShopLayout";
import {NewInteriorControls} from "./NewShopInterior";

type Vec=[number,number,number];
function Box({p,s,c}:{p:Vec;s:Vec;c:string}){return <mesh position={p}><boxGeometry args={s}/><meshStandardMaterial color={c} roughness={.86}/></mesh>;}
function textureCanvas(w:number,h:number,draw:(g:CanvasRenderingContext2D,w:number,h:number)=>void){
 const c=document.createElement("canvas");c.width=w;c.height=h;draw(c.getContext("2d")!,w,h);
 const t=new CanvasTexture(c);t.colorSpace=SRGBColorSpace;t.anisotropy=8;return t;
}
function Label({text,p,size,color,rotation=0}:{text:string;p:Vec;size:[number,number];color:string;rotation?:number}){
 const map=useMemo(()=>textureCanvas(1024,Math.max(80,Math.round(1024*size[1]/size[0])),(g,w,h)=>{
  g.fillStyle=color;g.fillRect(0,0,w,h);
  let px=Math.floor(h*.68);g.textAlign="center";g.textBaseline="middle";g.font="bold "+px+"px Arial";
  px=Math.floor(px*Math.min(1,w*.94/g.measureText(text).width));g.font="bold "+px+"px Arial";
  g.fillStyle="#17212a";g.fillText(text,w/2,h/2);
 }),[text,color,size[0],size[1]]);
 useEffect(()=>()=>map.dispose(),[map]);
 return <mesh position={p} rotation={[0,rotation,0]}><planeGeometry args={size}/><meshBasicMaterial map={map} toneMapped={false}/></mesh>;
}
const packages=["#b74935","#dab747","#eee2be","#327b64","#4a82a7","#da8849","#8e688f"];
function ProductFace({p,size,kind,rotation=0,seed=0}:{p:Vec;size:[number,number];kind:string;rotation?:number;seed?:number}){
 const map=useMemo(()=>textureCanvas(1024,512,(g,w,h)=>{
  g.fillStyle=kind==="cooler"?"#223f46":"#4b4338";g.fillRect(0,0,w,h);
  const rows=kind==="island"?2:4,cols=kind==="cooler"?16:12;
  const cellW=w/cols,cellH=h/rows;
  for(let row=0;row<rows;row++){
   for(let col=0;col<cols;col++){
    const index=(row*5+col*3+seed)%packages.length;
    const x=col*cellW+cellW*.15,y=(row+1)*cellH-14;
    const hh=cellH*(.53+((col+row*3)%4)*.075);
    g.fillStyle="#252925";g.fillRect(x+5,y-hh+4,cellW*.72,hh);
    g.fillStyle=packages[index];g.fillRect(x,y-hh,cellW*.69,hh);
    g.fillStyle="#f6ecd5";g.fillRect(x+cellW*.08,y-hh*.66,cellW*.52,hh*.23);
    g.fillStyle=kind==="cooler"?"#b6bfbc":"#d5c8ad";g.fillRect(x+cellW*.12,y-hh-4,cellW*.44,6);
   }
   g.fillStyle="#b8a68a";g.fillRect(0,(row+1)*cellH-10,w,10);
   g.fillStyle="#e5dcbf";g.fillRect(0,(row+1)*cellH-10,w,3);
  }
  if(kind==="cooler"){g.fillStyle="rgba(170,220,235,.11)";g.fillRect(0,0,w,h);}
 }),[kind,seed]);
 useEffect(()=>()=>map.dispose(),[map]);
 return <mesh position={p} rotation={[0,rotation,0]}><planeGeometry args={size}/><meshBasicMaterial map={map} toneMapped={false}/></mesh>;
}
function DisplayWindow({x}:{x:number}){
 // Bright exterior glimpse behind front window; opaque stylized scenery to
 // avoid loading a second copy of the live highway for the indoor scene.
 const map=useMemo(()=>textureCanvas(1024,384,(g,w,h)=>{
  g.fillStyle="#a9d3ec";g.fillRect(0,0,w,h);g.fillStyle="#7c9994";
  g.beginPath();g.moveTo(0,190);g.lineTo(190,56);g.lineTo(420,187);g.lineTo(660,72);g.lineTo(w,180);g.lineTo(w,250);g.lineTo(0,250);g.fill();
  g.fillStyle="#426a41";g.fillRect(0,192,w,90);
  for(let i=0;i<12;i++){const x=i*95-15;g.fillStyle=i%2?"#285a3c":"#396d45";g.beginPath();g.moveTo(x,80+(i%3)*12);g.lineTo(x-54,255);g.lineTo(x+54,255);g.fill();}
  g.fillStyle="#585f63";g.fillRect(0,270,w,114);g.fillStyle="#d6bb4a";g.fillRect(0,281,w,7);
  g.fillStyle="rgba(225,244,255,.16)";g.fillRect(0,0,w,h);
 }),[]);
 useEffect(()=>()=>map.dispose(),[map]);
 return <group position={[x,1.65,3.265]}>
  <Box p={[0,0,0]} s={[5.2,1.85,.11]} c="#34474d"/>
  <mesh position={[0,0,-.07]} rotation={[0,Math.PI,0]}><planeGeometry args={[5,1.65]}/><meshBasicMaterial map={map} toneMapped={false}/></mesh>
  <Box p={[0,0,-.085]} s={[.07,1.65,.05]} c="#34474d"/>
  <Box p={[0,-.91,-.08]} s={[5.3,.12,.20]} c="#bdb6a7"/>
 </group>;
}
function SmallGoods({p,kind}:{p:Vec;kind:"coffee"|"cigar"|"pop"}){
 return <group position={p}>
 {kind==="cigar"?<>
  <Box p={[0,.085,0]} s={[.44,.17,.30]} c="#97613a"/>
  <Box p={[0,.177,0]} s={[.46,.03,.32]} c="#d1a462"/>
  <Label text="CIGARS" p={[0,.10,.16]} size={[.38,.12]} color="#e4cc91"/>
 </>:kind==="coffee"?<>
  <mesh position={[0,.12,0]}><cylinderGeometry args={[.095,.067,.24,14]}/><meshStandardMaterial color="#f1e3c7"/></mesh>
  <mesh position={[0,.25,0]}><cylinderGeometry args={[.10,.10,.035,14]}/><meshStandardMaterial color="#35322e"/></mesh>
 </>:<>
  <mesh position={[0,.12,0]}><cylinderGeometry args={[.076,.076,.24,16]}/><meshStandardMaterial color="#c84240"/></mesh>
  <mesh position={[0,.246,0]}><cylinderGeometry args={[.071,.071,.015,16]}/><meshStandardMaterial color="#cad4d8"/></mesh>
 </>}
 </group>;
}
export default function FuelShopInterior({station}:{station:WestFuelStation}){
 const [exitLines]=useState(()=>nextFuelDoorJoke("exit"));
 const floor=useMemo(()=>{const t=textureCanvas(256,256,(g,w,h)=>{
  g.fillStyle="#c5bba8";g.fillRect(0,0,w,h);
  for(let a=0;a<4;a++)for(let b=0;b<4;b++){g.fillStyle=(a+b)%2?"#ddd4c4":"#d1c7b7";g.fillRect(a*64+1,b*64+1,62,62);}
 });t.wrapS=t.wrapT=RepeatWrapping;t.repeat.set(8,3);return t;},[]);
 useEffect(()=>()=>floor.dispose(),[floor]);
 return <>
  <ambientLight intensity={1.2}/>
  <NewInteriorControls room={FUEL_SHOP_ROOM} blocked={fuelShopBlocked}/>
  <Box p={[0,-.065,0]} s={[17.6,.13,6.7]} c="#c8bdab"/>
  <mesh position={[0,.004,0]} rotation={[-Math.PI/2,0,0]}><planeGeometry args={[17.6,6.7]}/><meshStandardMaterial map={floor} roughness={.85}/></mesh>
  <Box p={[0,1.65,-3.35]} s={[17.8,3.3,.12]} c="#e9dfbf"/>
  {[-1,1].map(n=><group key={n}>
   <Box p={[n*8.8,1.65,0]} s={[.12,3.3,6.7]} c="#e9dfbf"/>
   <Box p={[n*4.85,1.65,3.35]} s={[7.9,3.3,.12]} c="#e9dfbf"/>
   <Box p={[n*8.72,2.72,0]} s={[.035,.25,6.6]} c={station.color}/>
   <DisplayWindow x={n*5}/>
  </group>)}
  <Box p={[0,2.8,3.35]} s={[1.8,1,.12]} c="#e9dfbf"/>
  <Box p={[0,3.34,0]} s={[17.8,.10,6.8]} c="#eeebe2"/>
  <Box p={[0,2.72,-3.275]} s={[17.6,.25,.035]} c={station.color}/>
  <mesh position={[0,1.15,3.43]} rotation={[0,Math.PI,0]}><planeGeometry args={[1.8,2.3]}/><meshBasicMaterial color="#10191d" toneMapped={false}/></mesh>
  <DoorwayMessage kind="exit" customLines={exitLines} position={[0,1.4,3.415]} rotation={[0,Math.PI,0]} width={1.78}/>
  {[-6,0,6].map(x=><group key={x}>
    <mesh position={[x,3.20,0]}><boxGeometry args={[3,.085,.40]}/><meshBasicMaterial color="#fff3d6"/></mesh>
    <pointLight position={[x,2.95,0]} intensity={13} distance={10} color="#fff1db"/>
  </group>)}
  {fuelShopFixtures.map((f,i)=>{
    const [x,y,z]=f.p,[w,h,d]=f.s,front=z+d/2;
    const counter=f.kind==="counter"||f.kind==="coffee";
    return <group key={i}>
     <Box p={f.p} s={f.s} c={counter?"#9e8668":f.kind==="cooler"?"#c3c8c4":"#6c6356"}/>
     {counter?<>
      <Box p={[x,h+.06,z]} s={[w+.07,.12,d+.06]} c="#bfb7a5"/>
      <Box p={[x,h*.58,front+.018]} s={[w-.13,h*.65,.034]} c={station.color}/>
      <Label text={f.label} p={[x,h*.58,front+.044]} size={[w-.24,.32]} color={station.color}/>
     </>:<>
      <ProductFace p={[x,y-.05,front+.015]} size={[w-.12,h-.23]} kind={f.kind} seed={i}/>
      {f.kind==="island"&&<ProductFace p={[x,y-.05,z-d/2-.015]} size={[w-.12,h-.23]} kind={f.kind} rotation={Math.PI} seed={i+2}/>}
      <Label text={f.label} p={[x,h-.095,front+.02]} size={[w-.12,.17]} color={station.color}/>
      {f.kind==="cooler"&&[-1,0,1].map(n=><Box key={n} p={[x+n*w/3,y,front+.045]} s={[.035,h-.23,.08]} c="#c4cccc"/>)}
     </>}
    </group>;
  })}
  {/* Distinct props are decoration only until collectible persistence is approved. */}
  <group position={[-7.25,1.41,1.08]}>
    <Box p={[0,.13,0]} s={[.52,.26,.4]} c="#303b3e"/>
    <Box p={[0,.30,-.1]} s={[.42,.25,.12]} c="#263337"/>
    <Box p={[0,.31,-.025]} s={[.34,.16,.025]} c="#91b6a6"/>
  </group>
  <SmallGoods p={[-5.65,1.40,1.1]} kind="cigar"/>
  <group position={[6.65,1.22,1.1]}>
    <Box p={[0,.35,0]} s={[.75,.70,.54]} c="#30373c"/>
    <Box p={[0,.18,.29]} s={[.5,.08,.11]} c="#9ba3a2"/>
    <Box p={[0,.53,.286]} s={[.38,.18,.045]} c="#788a80"/>
  </group>
  <SmallGoods p={[5.5,1.22,1.2]} kind="coffee"/>
  <SmallGoods p={[6.2,1.22,1.4]} kind="coffee"/>
  <SmallGoods p={[3.05,1.45,-.45]} kind="pop"/>
  <SmallGoods p={[3.27,1.45,-.45]} kind="pop"/>
  <Label text={station.name} p={[0,2.95,-3.25]} size={[5.4,.34]} color={station.color}/>
 </>;
}
