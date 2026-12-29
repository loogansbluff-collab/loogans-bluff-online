"use client";
import { useFrame } from "@react-three/fiber";
import { useEffect,useMemo,useRef } from "react";
import { CanvasTexture,Group,Mesh,SRGBColorSpace } from "three";
import { ADVENTURE_END_Z,forestSite,GOBLIN_HIDEOUT_Z,routeAtZ,SPIRIT_POOL_Z,spiritPoolSite,witchDenSite,WITCH_DEN_Z } from "@/lib/southAdventure";
const rock="#3d4147",trim="#554739";
function Plaque({at,side,title,sub}:{at:number;side:number;title:string;sub:string}){
 const p=forestSite(at,side),texture=useMemo(()=>{
  const c=document.createElement("canvas");c.width=768;c.height=320;const d=c.getContext("2d")!;
  d.fillStyle="#302a28";d.fillRect(0,0,768,320);d.strokeStyle="#947753";d.lineWidth=12;d.strokeRect(11,11,746,298);
  d.fillStyle="#f3dfae";d.textAlign="center";d.font="bold 60px Georgia";d.fillText(title,384,112,700);
  d.font="38px Georgia";d.fillStyle="#b7d3bf";d.fillText(sub,384,221,690);const t=new CanvasTexture(c);t.colorSpace=SRGBColorSpace;return t;
 },[title,sub]);
 useEffect(()=>()=>texture.dispose(),[texture]);
 return <group position={[p.x,p.y,p.z]} rotation={[0,p.yaw,0]}>
  <mesh position={[0,.84,0]}><cylinderGeometry args={[.085,.105,1.72,7]}/><meshStandardMaterial color={trim}/></mesh>
  <mesh position={[0,1.65,0]}><boxGeometry args={[2.16,.9,.15]}/><meshStandardMaterial color="#3f342b"/></mesh>
  <mesh position={[0,1.65,.081]}><planeGeometry args={[2.09,.85]}/><meshBasicMaterial map={texture} toneMapped={false}/></mesh>
 </group>;
}
function GoblinHideout(){
 return <>
  <Plaque at={GOBLIN_HIDEOUT_Z-10} side={-3.3} title="GOBLIN HIDEOUT" sub="Mind your pockets."/>
  {/* A playable rock tunnel on the existing surveyed path; open passage and high roof. */}
  {Array.from({length:7},(_,i)=>{
    const p=routeAtZ(GOBLIN_HIDEOUT_Z-6+i*2),yaw=Math.atan2(-p.nz,p.nx);
    return <group key={i} position={[p.x,p.y,p.z]} rotation={[0,yaw,0]}>
      {[-1,1].map(side=><group key={side}>
        <mesh position={[side*3.75,1.35,0]} rotation={[.19,i*.27,side*.12]} scale={[1.15,1.85,1.4]}><dodecahedronGeometry args={[1,0]}/><meshStandardMaterial color={i%2?"#484d50":rock} roughness={1}/></mesh>
        <mesh position={[side*4.0,3.35,0]} rotation={[i*.2,.25,side*.34]} scale={[1.16,1.82,1.45]}><dodecahedronGeometry args={[1,0]}/><meshStandardMaterial color="#373a41" roughness={1}/></mesh>
      </group>)}
      {[-1,0,1].map(n=><mesh key={n} position={[n*1.65,5.25+Math.abs(n)*.08,0]} rotation={[.1*i,n*.35,.2*n]} scale={[1.45,1.02,1.4]}><dodecahedronGeometry args={[1,0]}/><meshStandardMaterial color="#383c43" roughness={1}/></mesh>)}
      {i%2===0&&[-1,1].map(side=><mesh key={side} position={[side*2.75,1.1,0]} rotation={[0,i*.3,side*.25]} scale={[.25,.6,.25]}><octahedronGeometry args={[1]}/><meshStandardMaterial color="#648d7b" emissive="#4bd9ae" emissiveIntensity={.6}/></mesh>)}
    </group>;
  })}
  {[-1,1].map(side=>{const p=forestSite(GOBLIN_HIDEOUT_Z+6,side*3.1);return <group key={side} position={[p.x,p.y,p.z]} rotation={[0,p.yaw,0]}>
   {[0,1,2].map(i=><mesh key={i} position={[0,.3+i*.4,i%2*.25]} rotation={[0,i*.5,0]}><boxGeometry args={[.78,.4,.58]}/><meshStandardMaterial color={i%2?"#68523b":"#4b3b2c"}/></mesh>)}
  </group>;})}
 </>;
}
function WitchDen(){
 const p=witchDenSite;
 return <>
  <Plaque at={WITCH_DEN_Z-9} side={-3.15} title="WITCH’S DEN" sub="Do not touch the jars."/>
  <group position={[p.x,p.y,p.z]} rotation={[0,p.yaw-Math.PI/2,0]}>
    {/* Open-front crooked hut: walk up to the shelves and see inside. */}
    {[-1,1].map(side=><group key={side}>
      <mesh position={[side*1.55,1.37,-.85]} rotation={[0,0,side*.07]}><boxGeometry args={[.21,2.75,.22]}/><meshStandardMaterial color="#554639"/></mesh>
      <mesh position={[side*1.55,1.37,.85]} rotation={[0,0,-side*.07]}><boxGeometry args={[.20,2.75,.22]}/><meshStandardMaterial color="#554639"/></mesh>
      <mesh position={[side*1.55,1.28,-.31]}><boxGeometry args={[.19,2.5,1.34]}/><meshStandardMaterial color="#4b4140" roughness={1}/></mesh>
      <mesh position={[side*.88,2.98,0]} rotation={[0,0,-side*.48]}><boxGeometry args={[2.0,.22,2.58]}/><meshStandardMaterial color="#33333f" roughness={1}/></mesh>
    </group>)}
    <mesh position={[0,1.26,-.94]}><boxGeometry args={[3.05,2.52,.15]}/><meshStandardMaterial color="#453a34" roughness={1}/></mesh>
    <mesh position={[0,2.78,.93]}><boxGeometry args={[3.13,.24,.18]}/><meshStandardMaterial color="#5b4938"/></mesh>
    {[.58,1.18,1.78].map((y,j)=><group key={y}>
      <mesh position={[0,y,-.75]}><boxGeometry args={[2.65,.11,.46]}/><meshStandardMaterial color="#71583c"/></mesh>
      {Array.from({length:6},(_,i)=><group key={i} position={[-1.03+i*.41,y+.2,-.73]}>
       <mesh><cylinderGeometry args={[.11,.14,.28+(i%3)*.045,10]}/><meshStandardMaterial color={["#6b9542","#75503c","#6b5589","#b3a16c"][(i+j)%4]} emissive={["#6b9542","#75503c","#6b5589","#b3a16c"][(i+j)%4]} emissiveIntensity={.14} roughness={.28}/></mesh>
       <mesh position={[0,.17+(i%3)*.022,0]}><cylinderGeometry args={[.095,.11,.055,9]}/><meshStandardMaterial color="#a28a61"/></mesh>
      </group>)}
    </group>)}
    <mesh position={[0,2.24,.64]}><octahedronGeometry args={[.13]}/><meshBasicMaterial color="#c6b3eb" toneMapped={false}/></mesh>
  </group>
 </>;
}
function SpiritPool(){
 const p=spiritPoolSite,ring=useRef<Group>(null);
 useFrame(({clock})=>{if(ring.current){ring.current.rotation.y=clock.elapsedTime*.29;ring.current.position.y=.7+Math.sin(clock.elapsedTime*.7)*.12;}});
 return <>
  <Plaque at={SPIRIT_POOL_Z-8} side={-3.15} title="SPIRIT POOL" sub="The water remembers."/>
  <group position={[p.x,p.y,p.z]} rotation={[0,p.yaw,0]}>
    <mesh position={[0,.11,0]}><cylinderGeometry args={[1.18,1.28,.22,28]}/><meshStandardMaterial color="#49505a" roughness={.9}/></mesh>
    <mesh position={[0,.24,0]} rotation={[-Math.PI/2,0,0]}><torusGeometry args={[1.12,.13,8,40]}/><meshStandardMaterial color="#627175" roughness={.78}/></mesh>
    <mesh position={[0,.25,0]} rotation={[-Math.PI/2,0,0]}><circleGeometry args={[1.03,40]}/><meshStandardMaterial color="#407c87" emissive="#4aa5b4" emissiveIntensity={.42} roughness={.2} metalness={.45}/></mesh>
    <group ref={ring} position={[0,.7,0]}>{Array.from({length:7},(_,i)=>{const a=i*Math.PI*2/7;return <mesh key={i} position={[Math.cos(a)*.68,.13*Math.sin(a*2),Math.sin(a)*.68]}><octahedronGeometry args={[.06]}/><meshBasicMaterial color={i%2?"#b4a7f4":"#9af3de"} toneMapped={false}/></mesh>;})}</group>
  </group>
 </>;
}
function VeilGate(){
 const p=forestSite(ADVENTURE_END_Z-.25);
 return <>
  <Plaque at={ADVENTURE_END_Z-6} side={-3.1} title="THE VEIL" sub="Sealed by ancient magic."/>
  <group position={[p.x,p.y,p.z]} rotation={[0,p.yaw,0]}>
   {[-1,1].map(side=><mesh key={side} position={[side*2.65,1.65,0]} rotation={[0,0,-side*.1]} scale={[.78,1.9,.9]}><dodecahedronGeometry args={[1,0]}/><meshStandardMaterial color="#42424d" roughness={1}/></mesh>)}
   <mesh position={[0,2.4,0]}><torusGeometry args={[2.45,.23,7,32,Math.PI]}/><meshStandardMaterial color="#50455b" emissive="#534165" emissiveIntensity={.25}/></mesh>
   {Array.from({length:7},(_,i)=><mesh key={i} position={[-2.1+i*.7,1.55,0]}><cylinderGeometry args={[.027,.027,3.1,6]}/><meshBasicMaterial color="#937dc7" transparent opacity={.56} toneMapped={false}/></mesh>)}
  </group>
 </>;
}
export default function DeepForest(){return <><GoblinHideout/><WitchDen/><SpiritPool/><VeilGate/></>;}
