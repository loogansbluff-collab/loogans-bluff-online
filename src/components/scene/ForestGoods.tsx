"use client";
import { useFrame } from "@react-three/fiber";
import { Html } from "@react-three/drei";
import { useRef,useState } from "react";
import { Group } from "three";
import { forestGoods } from "@/lib/forestEncounters";
import { useGameStore } from "@/state/gameStore";
function Good({item}:{item:typeof forestGoods[number]}){
 const held=useGameStore(s=>s.forestGoods.length),claimed=useGameStore(s=>s.claimedForestGoods.includes(item.id));
 const [near,setNear]=useState(false),[notice,setNotice]=useState(false);
 const nearRef=useRef(false),noticeUntil=useRef(0),model=useRef<Group>(null);
 useFrame(({camera,clock})=>{
   const d=Math.hypot(camera.position.x-item.x,camera.position.z-item.z),walking=useGameStore.getState().mode==="street";
   const now=performance.now();
   const show=walking&&!claimed&&d<5;
   if(show!==nearRef.current){nearRef.current=show;setNear(show);}
   if(walking&&!claimed&&d<.78&&Math.abs(camera.position.y-item.y)<3.5){
     if(useGameStore.getState().collectForestGood(item.id)){noticeUntil.current=now+2900;setNotice(true);}
   }
   if(noticeUntil.current&&now>=noticeUntil.current){noticeUntil.current=0;setNotice(false);}
   if(model.current){model.current.rotation.y=clock.elapsedTime*.55;model.current.position.y=.22+.05*Math.sin(clock.elapsedTime*2);}
 });
 return <group position={[item.x,item.y,item.z]}>
  {!claimed&&<group ref={model} position={[0,.22,0]}>
    <mesh><sphereGeometry args={[.2,10,9]}/><meshStandardMaterial color="#82634a" emissive="#584327" emissiveIntensity={.16} roughness={.95}/></mesh>
    <mesh position={[0,.16,0]}><cylinderGeometry args={[.1,.115,.12,8]}/><meshStandardMaterial color="#b79751"/></mesh>
    <mesh position={[0,.03,.18]}><octahedronGeometry args={[.065]}/><meshBasicMaterial color="#c9f280" toneMapped={false}/></mesh>
  </group>}
  {(near&&!claimed||notice)&&<Html center position={[0,1.02,0]} style={{pointerEvents:"none"}} zIndexRange={[43,0]}>
    <div role="status" style={{width:"max-content",maxWidth:"min(230px,70vw)",background:"#18291ff2",color:"#edf7d4",border:"1px solid #97ba6b",borderRadius:7,padding:"6px 10px",fontSize:12,fontWeight:650,textAlign:"center"}}>{notice?`Collected ${item.name} · Goblin goods: ${held}`:item.name}</div>
  </Html>}
 </group>;
}
export default function ForestGoods(){return <>{forestGoods.map(item=><Good key={item.id} item={item}/>)}</>;}
