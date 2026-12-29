"use client";
import { useFrame } from "@react-three/fiber";
import { useRef } from "react";
import { Group } from "three";
import { forestGoods } from "@/lib/forestEncounters";
import { useGameStore } from "@/state/gameStore";
function Good({item}:{item:typeof forestGoods[number]}){
 const claimed=useGameStore(s=>s.claimedForestGoods.includes(item.id));
 const model=useRef<Group>(null);
 useFrame(({camera,clock})=>{
   const d=Math.hypot(camera.position.x-item.x,camera.position.z-item.z),walking=useGameStore.getState().mode==="street";
   // The pouch itself is the only clue. Keep its identity in the inventory,
   // never reveal it with a floating label or pickup announcement.
   if(walking&&!claimed&&d<.78&&Math.abs(camera.position.y-item.y)<3.5){
     useGameStore.getState().collectForestGood(item.id);
   }
   if(model.current){model.current.rotation.y=clock.elapsedTime*.55;model.current.position.y=.22+.05*Math.sin(clock.elapsedTime*2);}
 });
 return <group position={[item.x,item.y,item.z]}>
  {!claimed&&<group ref={model} position={[0,.22,0]}>
    <mesh><sphereGeometry args={[.2,10,9]}/><meshStandardMaterial color="#82634a" emissive="#584327" emissiveIntensity={.16} roughness={.95}/></mesh>
    <mesh position={[0,.16,0]}><cylinderGeometry args={[.1,.115,.12,8]}/><meshStandardMaterial color="#b79751"/></mesh>
    <mesh position={[0,.03,.18]}><octahedronGeometry args={[.065]}/><meshBasicMaterial color="#c9f280" toneMapped={false}/></mesh>
  </group>}
 </group>;
}
export default function ForestGoods(){return <>{forestGoods.map(item=><Good key={item.id} item={item}/>)}</>;}
