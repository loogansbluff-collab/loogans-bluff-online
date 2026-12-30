"use client";
import { useFrame } from "@react-three/fiber";
import { useRef } from "react";
import { forestGoods } from "@/lib/forestEncounters";
import { useGameStore } from "@/state/gameStore";
function Good({item}:{item:typeof forestGoods[number]}){
 const claimed=useGameStore(s=>s.claimedForestGoods.includes(item.id));
 const touching=useRef(false);
 useFrame(({camera})=>{
   const d=Math.hypot(camera.position.x-item.x,camera.position.z-item.z),walking=useGameStore.getState().mode==="street";
   // The pouch itself is the only clue. Keep its identity in the inventory,
   // never reveal it with a floating label or pickup announcement.
   const nearby=walking&&!claimed&&d<.78&&Math.abs(camera.position.y-item.y)<3.5;
   if(nearby&&!touching.current) useGameStore.getState().collectForestGood(item.id);
   touching.current=nearby;
 });
 return <group position={[item.x,item.y,item.z]}>
  {!claimed&&<group position={[0,.2,0]}>
    <mesh><sphereGeometry args={[.2,10,9]}/><meshStandardMaterial color="#82634a" roughness={.95}/></mesh>
    <mesh position={[0,.16,0]}><cylinderGeometry args={[.1,.115,.12,8]}/><meshStandardMaterial color="#b79751"/></mesh>
    <mesh position={[0,.03,.18]}><octahedronGeometry args={[.065]}/><meshStandardMaterial color="#8caa62" roughness={.7}/></mesh>
  </group>}
 </group>;
}
export default function ForestGoods(){return <>{forestGoods.map(item=><Good key={item.id} item={item}/>)}</>;}
