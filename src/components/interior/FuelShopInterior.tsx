"use client";
import {useEffect,useMemo,useRef,useState} from "react";
import {Group,Ray,Vector3,CanvasTexture,RepeatWrapping,SRGBColorSpace} from "three";
import {useFrame,useThree} from "@react-three/fiber";
import {useGameStore} from "@/state/gameStore";
import {fuelShopCollectibles,fuelShopSource} from "@/data/fuelShopCollectibles";
import {fuelShopId} from "@/lib/fuelStationDoors";
import {COLLECTIBLE_SHAKE_MS,collectibleShakeOffset} from "@/lib/collectibleShake";
import FuelShopItemModel from "./FuelShopItemModel";
import type {WestFuelStation} from "@/lib/westHighway";
import {FUEL_SHOP_ROOM,nextFuelDoorJoke} from "@/lib/fuelStationDoors";
import DoorwayMessage from "@/components/scene/DoorwayMessage";
import {fuelShopFixtures,fuelShopBlocked} from "@/lib/fuelShopLayout";
import {fuelShopTargetBounds,fuelShopAimBlockers,aimedFuelShopTarget} from "@/lib/fuelShopAim";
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
  const rgb=parseInt(color.slice(1),16),luma=((rgb>>16)*.2126+((rgb>>8)&255)*.7152+(rgb&255)*.0722);
  g.fillStyle=luma<125?"#fffdf1":"#17212a";g.fillText(text,w/2,h/2);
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
function CollectibleGoods({station}:{station:WestFuelStation}){
 const {camera}=useThree();
 const targets=useMemo(()=>fuelShopCollectibles.filter(t=>t.stationId===station.id),[station.id]);
 const bounds=useMemo(()=>targets.map(fuelShopTargetBounds),[targets]);
 const blockers=useMemo(fuelShopAimBlockers,[]);
 const groups=useRef<(Group|null)[]>([]),shake=useRef(new Map<number,number>());
 const ray=useMemo(()=>new Ray(),[]),hit=useMemo(()=>new Vector3(),[]);
 useFrame(()=>{
  const now=performance.now();
  for(const [i,start] of shake.current){const elapsed=now-start;groups.current[i]?.position.set(...collectibleShakeOffset(elapsed));if(elapsed>=COLLECTIBLE_SHAKE_MS)shake.current.delete(i);}

 });
 useEffect(()=>{
  const impact=(event:Event)=>{
   const state=useGameStore.getState();
   if(!(event instanceof CustomEvent)||state.mode!=="interior"||state.interiorId!==fuelShopId(station))return;
   // Resolve aim at the actual tool impact, not a previously rendered frame.
   ray.origin.copy(camera.position);camera.getWorldDirection(ray.direction);
   const i=aimedFuelShopTarget(ray,bounds,blockers,hit),t=targets[i];if(!t)return;
   const {character,side}=event.detail??{};
   if(character!==state.testCharacter||(side!==-1&&side!==1))return;
   shake.current.set(i,performance.now());
   state.requestCollection(fuelShopSource(station.id,t.character),{character,side});
  };
  window.addEventListener("loogans-interior-impact",impact);
  return ()=>window.removeEventListener("loogans-interior-impact",impact);
 },[station,targets,camera,ray,bounds,blockers,hit]);
 return <>{targets.map((t,i)=><group key={t.character} position={t.position}><group ref={g=>{groups.current[i]=g}}><FuelShopItemModel kind={t.model}/></group></group>)}</>;
}
function SnackMachine({kind,color}:{kind:"slushie"|"hotdog"|"chocolate";color:string}){
 const title=kind==="slushie"?"FROZEN SLUSH":kind==="hotdog"?"HOT DOGS":"HOT CHOCOLATE";
 return <group position={[5.4,1.22,1.02]}>
  <Box p={[0,.34,-.11]} s={[.78,.68,.36]} c="#343e43"/>
  <Box p={[0,-.015,.22]} s={[.70,.03,.48]} c="#8a969a"/>
  {[-1,1].map(n=><Box key={n} p={[n*.32,.025,.30]} s={[.045,.05,.48]} c="#a1a9aa"/>)}
  <Box p={[0,.018,.57]} s={[.70,.036,.035]} c="#a1a9aa"/>
  <Box p={[0,.65,.10]} s={[.82,.15,.44]} c={color}/>
  <Label text={title} p={[0,.65,.325]} size={[.76,.13]} color={color}/>
  {kind==="hotdog"?<>
    <Box p={[-.39,.34,.19]} s={[.045,.62,.42]} c="#a1a8a9"/>
    {/* Door visibly swung open to the right, away from the collectible. */}
    <group position={[.39,.34,.32]} rotation={[0,-Math.PI/2,0]}>
      <Box p={[.29,0,0]} s={[.58,.58,.035]} c="#69767b"/>
      <Box p={[.29,0,.023]} s={[.47,.46,.012]} c="#a7c0c6"/>
    </group>
  </>:kind==="slushie"?<>
    <mesh position={[0,.87,-.02]}><cylinderGeometry args={[.28,.25,.39,16]}/><meshStandardMaterial color="#33a3d8"/></mesh>
    <Box p={[0,1.08,-.02]} s={[.58,.075,.58]} c="#e4e9eb"/>
    <Box p={[0,.53,.29]} s={[.13,.13,.16]} c="#c3c9ca"/>
  </>:<Box p={[0,.53,.29]} s={[.13,.10,.16]} c="#b6b9b5"/>}
 </group>;
}
export default function FuelShopInterior({station}:{station:WestFuelStation}){
 const [exitLines]=useState(()=>nextFuelDoorJoke("exit",station.id));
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
      <Label text={f.kind==="coffee"?({"FUEL-02":"FROZEN SLUSH","FUEL-03":"HOT DOGS","FUEL-04":"HOT CHOCOLATE","FUEL-05":"JUICE & COFFEE","FUEL-06":"TEA & COFFEE"} as Record<string,string>)[station.id]??f.label:f.label} p={[x,h*.58,front+.044]} size={[w-.24,.32]} color={station.color}/>
     </>:<>
      <ProductFace p={[x,y-.05,front+.015]} size={[w-.12,h-.23]} kind={f.kind} seed={i}/>
      {f.kind==="island"&&<ProductFace p={[x,y-.05,z-d/2-.015]} size={[w-.12,h-.23]} kind={f.kind} rotation={Math.PI} seed={i+2}/>}
      <Label text={f.label} p={[x,h-.095,front+.02]} size={[w-.12,.17]} color={station.color}/>
      {f.kind==="cooler"&&[-1,0,1].map(n=><Box key={n} p={[x+n*w/3,y,front+.045]} s={[.035,h-.23,.08]} c="#c4cccc"/>)}
     </>}
    </group>;
  })}
  {/* Shared collectible models and non-collectible shop dressing. */}
  <CollectibleGoods station={station}/>
  <group position={[-7.25,1.41,1.08]}>
    <Box p={[0,.13,0]} s={[.52,.26,.4]} c="#303b3e"/>
    <Box p={[0,.30,-.1]} s={[.42,.25,.12]} c="#263337"/>
    <Box p={[0,.31,-.025]} s={[.34,.16,.025]} c="#91b6a6"/>
  </group>
  <group position={[6.65,1.22,1.1]}>
    <Box p={[0,.35,0]} s={[.75,.70,.54]} c="#30373c"/>
    <Box p={[0,.18,.29]} s={[.5,.08,.11]} c="#9ba3a2"/>
    <Box p={[0,.53,.286]} s={[.38,.18,.045]} c="#788a80"/>
  </group>
  {station.id==="FUEL-02"&&<SnackMachine kind="slushie" color={station.color}/>}
  {station.id==="FUEL-03"&&<SnackMachine kind="hotdog" color={station.color}/>}
  {station.id==="FUEL-04"&&<SnackMachine kind="chocolate" color={station.color}/>}
  <Label text={station.name} p={[0,2.95,-3.25]} size={[5.4,.34]} color={station.color}/>
 </>;
}
