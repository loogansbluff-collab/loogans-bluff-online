"use client";
import { useFrame } from "@react-three/fiber";
import { useEffect,useMemo,useRef } from "react";
import { BufferGeometry,CanvasTexture,Color,DoubleSide,Float32BufferAttribute,Group,SRGBColorSpace } from "three";
import { ADVENTURE_END_Z,forestSite,forestDens,forestDenPoint,DEN_MOUTH,SPIRIT_POOL_Z,spiritPoolSite,type ForestDenSite } from "@/lib/southAdventure";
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
// Shared rock-vault template: open entrance, hollow interior, solid roof
// and sides tucked into the terrain. Its floor is the surveyed branch path.
function caveShell(){
 const positions:number[]=[],colors:number[]=[],indices:number[]=[];
 const tint=new Color(),dark=new Color("#343940"),light=new Color("#59615f");
 const sections=12,depths=[0,-1.6,-3.4,-5.2,-7,-9.0];
 const profile=(outer:boolean,step:number)=>{
   const w=outer?4.15:2.65,base=outer?2.6:2.05,rise=outer?3.50:2.42;
   if(step===0)return [w,0];
   if(step===sections+2)return [-w,0];
   const a=(step-1)/sections*Math.PI;
   return [w*Math.cos(a),base+rise*Math.sin(a)];
 };
 const count=sections+3;
 for(const outer of [false,true])for(let j=0;j<depths.length;j++)for(let k=0;k<count;k++){
   let [x,y]=profile(outer,k);const variation=Math.sin(k*2.7+j*1.43);
   if(outer&&k>0&&k<count-1){x*=1+variation*.06;y+=variation*.27;}
   const z=depths[j]+(outer&&j>0&&j<depths.length-1?.18*Math.cos(k*2+j):0);
   positions.push(x,y,z);tint.copy(dark).lerp(light,.32+.23*Math.sin(k*1.47+j*.9)+(outer?.13:0));colors.push(tint.r,tint.g,tint.b);
 }
 const layer=count*depths.length;
 const quad=(a:number,b:number,c:number,d:number)=>indices.push(a,b,c,b,d,c);
 for(let l=0;l<2;l++)for(let j=0;j<depths.length-1;j++)for(let k=0;k<count-1;k++){
   const a=l*layer+j*count+k;quad(a,a+1,a+count,a+count+1);
 }
 // Ring of rock at the actual front opening, not a painted flat facade.
 for(let k=0;k<count-1;k++)quad(k,k+1,layer+k,layer+k+1);
 const g=new BufferGeometry();g.setAttribute("position",new Float32BufferAttribute(positions,3));
 g.setAttribute("color",new Float32BufferAttribute(colors,3));g.setIndex(indices);g.computeVertexNormals();return g;
}
function HillsideDen({den}:{den:ForestDenSite}){
 const goblin=den.id==="goblin",p=forestDenPoint(den,DEN_MOUTH),shell=useMemo(caveShell,[]);
 const glow=goblin?"#8bdf7a":"#d8a5f2",lamp=goblin?"#9cdb76":"#f3c587";
 useEffect(()=>()=>shell.dispose(),[shell]);
 return <>
  <Plaque at={den.at-4.5} side={goblin?-3.15:3.15} title={goblin?"GOBLIN HIDEOUT":"WITCH’S DEN"} sub={goblin?"Mind your pockets.":"Do not touch the jars."}/>
  {/* Low glowing markers make the side path discoverable, without cluttering the main trail. */}
  {[5,9].map((at,i)=>{const q=forestDenPoint(den,at,i%2?1.7:-1.7);return <mesh key={at} position={[q.x,q.y+.31,q.z]} scale={[.17,.37,.17]}><octahedronGeometry args={[1]}/><meshStandardMaterial color={glow} emissive={glow} emissiveIntensity={.75} roughness={.35}/></mesh>;})}
  <group position={[p.x,p.y,p.z]} rotation={[0,den.yaw,0]}>
   <mesh geometry={shell}><meshStandardMaterial vertexColors side={DoubleSide} flatShading roughness={1}/></mesh>
   {[-1,1].map(side=><group key={side}>
    <mesh position={[side*3.7,1.1,-.35]} rotation={[.2,side*.3,side*.1]} scale={[1.25,1.55,1.35]}><dodecahedronGeometry args={[1,0]}/><meshStandardMaterial color={rock} roughness={1}/></mesh>
    <mesh position={[side*1.95,1.26,-.9]}>
      <cylinderGeometry args={[.14,.2,.4,8]}/><meshStandardMaterial color="#3d3531" metalness={.45} roughness={.68}/>
    </mesh>
    <mesh position={[side*1.95,1.54,-.9]}><octahedronGeometry args={[.18]}/><meshBasicMaterial color={glow} toneMapped={false}/></mesh>
   </group>)}
   <mesh position={[0,2.18,-9.02]}><boxGeometry args={[5.3,4.45,.45]}/><meshStandardMaterial color="#373a40" roughness={1}/></mesh>
   <pointLight position={[0,2.25,-3.0]} color={lamp} intensity={38} distance={16} decay={2}/>
   <pointLight position={[0,2.65,-6.8]} color={glow} intensity={28} distance={10} decay={2}/>
   {goblin?<>
    {[-1,1].map(side=><group key={side} position={[side*2.23,0,-6.65]}>
      {[0,1].map(i=><mesh key={i} position={[0,.24+i*.50,0]} rotation={[0,side*.08,0]}><boxGeometry args={[.58,.48,.76]}/><meshStandardMaterial color={i?"#604835":"#4c3d32"} roughness={1}/></mesh>)}
      <mesh position={[0,1.02,0]}><octahedronGeometry args={[.11]}/><meshStandardMaterial color="#8ab76a" emissive="#8ab76a" emissiveIntensity={.5}/></mesh>
    </group>)}
    {[-1,1].map(side=><mesh key={side} position={[side*1.65,.65,-8.15]} scale={[.32,.65,.32]}><octahedronGeometry args={[1]}/><meshStandardMaterial color="#529b64" emissive="#529b64" emissiveIntensity={.45}/></mesh>)}
   </>:<>
    {[.58,1.18,1.78].map((y,j)=><group key={y}>
      <mesh position={[0,y,-8.35]}><boxGeometry args={[3.6,.12,.48]}/><meshStandardMaterial color="#71583c"/></mesh>
      {Array.from({length:8},(_,i)=><group key={i} position={[-1.45+i*.41,y+.22,-8.32]}>
       <mesh><cylinderGeometry args={[.11,.14,.28+(i%3)*.045,10]}/><meshStandardMaterial color={["#6b9542","#75503c","#6b5589","#b3a16c"][(i+j)%4]} emissive={["#6b9542","#75503c","#6b5589","#b3a16c"][(i+j)%4]} emissiveIntensity={.2} roughness={.28}/></mesh>
       <mesh position={[0,.17+(i%3)*.022,0]}><cylinderGeometry args={[.095,.11,.055,9]}/><meshStandardMaterial color="#a28a61"/></mesh>
      </group>)}
    </group>)}
    <mesh position={[0,2.6,-7.9]}><octahedronGeometry args={[.19]}/><meshBasicMaterial color="#e3bafa" toneMapped={false}/></mesh>
   </>}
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
export default function DeepForest(){return <>{forestDens.map(den=><HillsideDen key={den.id} den={den}/>)}<SpiritPool/><VeilGate/></>;}
