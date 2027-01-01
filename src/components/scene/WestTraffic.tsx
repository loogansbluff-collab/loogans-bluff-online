"use client";
import {memo,useEffect,useMemo,useRef} from "react";
import {useFrame} from "@react-three/fiber";
import {CanvasTexture,Group,MeshBasicMaterial,SRGBColorSpace} from "three";
import {carGroundHeight} from "@/lib/carRentals";
import {nearbyTraffic,POLICE_LENGTH,POLICE_WIDTH,TRAFFIC_RADIUS} from "@/lib/westTraffic";
import {useGameStore} from "@/state/gameStore";
import {westTerrainSurface} from "@/lib/westHighway";

type Vec=[number,number,number];
function Part({at,size,color}:{at:Vec;size:Vec;color:string}){
 return <mesh position={at}><boxGeometry args={size}/><meshStandardMaterial color={color} roughness={.55}/></mesh>;
}
function Cruiser({root,red,blue,sign}:{root:(g:Group|null)=>void;red:MeshBasicMaterial;blue:MeshBasicMaterial;sign:CanvasTexture}){
 const w=POLICE_WIDTH,l=POLICE_LENGTH;
 return <group ref={root} visible={false}>
  <Part at={[0,.47,0]} size={[w,.45,l]} color="#18232b"/>
  <Part at={[0,.73,-1.28]} size={[w*.96,.20,1.27]} color="#19252d"/>
  <Part at={[0,.73,1.36]} size={[w*.96,.19,1.15]} color="#19252d"/>
  <Part at={[0,.88,.05]} size={[w*.88,.49,1.88]} color="#344d60"/>
  <Part at={[0,1.15,.08]} size={[w*.83,.09,1.52]} color="#19252d"/>
  {[-1,1].map(side=><group key={side}>
   <Part at={[side*(w/2+.003),.66,.02]} size={[.025,.36,1.83]} color="#f4f1e9"/>
   <mesh position={[side*(w/2+.018),.66,.02]} rotation={[0,side*Math.PI/2,0]}><planeGeometry args={[1.72,.32]}/><meshBasicMaterial map={sign} toneMapped={false}/></mesh>
   <Part at={[side*(w*.438),.97,.06]} size={[.06,.34,.075]} color="#19252d"/>
   <Part at={[side*.55,.57,-l/2-.009]} size={[.43,.15,.025]} color="#fff4cd"/>
   <Part at={[side*.55,.58,l/2+.009]} size={[.35,.14,.025]} color="#ad2630"/>
   {[-1.19,1.19].map(z=><group key={z} position={[side*(w/2-.12),.29,z]} rotation={[0,0,Math.PI/2]}>
    <mesh><cylinderGeometry args={[.29,.29,.22,12]}/><meshStandardMaterial color="#17191a"/></mesh>
    <mesh position={[0,side===1?-.12:.12,0]}><cylinderGeometry args={[.17,.17,.025,10]}/><meshStandardMaterial color="#a3acb3"/></mesh>
   </group>)}
  </group>)}
  <Part at={[0,.46,-l/2-.01]} size={[.72,.20,.035]} color="#11191d"/>
  <Part at={[0,1.23,.04]} size={[.99,.08,.24]} color="#242c35"/>
  <mesh position={[-.245,1.34,.04]} material={red}><boxGeometry args={[.46,.13,.22]}/></mesh>
  <mesh position={[.245,1.34,.04]} material={blue}><boxGeometry args={[.46,.13,.22]}/></mesh>
 </group>;
}
// Six reusable meshes cover the bounded visibility window, not the full route.
export default memo(function WestTraffic(){
 const roots=useRef<(Group|null)[]>([]);
 const lights=useMemo(()=>{
  const canvas=document.createElement("canvas");canvas.width=512;canvas.height=96;
  const ctx=canvas.getContext("2d")!;ctx.fillStyle="#f4f1e9";ctx.fillRect(0,0,512,96);
  ctx.fillStyle="#172b3f";ctx.font="bold 70px Arial";ctx.textAlign="center";ctx.textBaseline="middle";ctx.fillText("POLICE",256,48);
  const sign=new CanvasTexture(canvas);sign.colorSpace=SRGBColorSpace;sign.anisotropy=4;
  return {red:new MeshBasicMaterial({color:"#ee283c",toneMapped:false}),blue:new MeshBasicMaterial({color:"#1555ff",toneMapped:false}),sign};
 },[]);
 useEffect(()=>()=>{lights.red.dispose();lights.blue.dispose();lights.sign.dispose();},[lights]);
 useFrame(({camera,clock})=>{
  const mode=useGameStore.getState().mode;
  const p=mode==="drive"||mode==="street"?useGameStore.getState().playerPosition: [camera.position.x,camera.position.y,camera.position.z];
  const visible=mode==="aerial"?[]:nearbyTraffic(p[0],p[2],clock.elapsedTime,TRAFFIC_RADIUS);
  const phase=Math.floor(clock.elapsedTime*4)%2===0;
  lights.red.color.set(phase?"#ff3049":"#741821");lights.blue.color.set(phase?"#182260":"#348dff");
  for(let i=0;i<roots.current.length;i++){
   const root=roots.current[i],car=visible[i];if(!root)continue;
   root.visible=!!car;if(!car)continue;
   const y=carGroundHeight(car.x,car.z)+.07;
   const ahead=westTerrainSurface(car.x-Math.sin(car.yaw)*1.5,car.z-Math.cos(car.yaw)*1.5);
   const behind=westTerrainSurface(car.x+Math.sin(car.yaw)*1.5,car.z+Math.cos(car.yaw)*1.5);
   root.position.set(car.x,y,car.z);root.rotation.set(Math.atan2(ahead-behind,3),car.yaw,0,"YXZ");
  }
 });
 return <>{Array.from({length:6},(_,i)=><Cruiser key={i} root={g=>{roots.current[i]=g;}} {...lights}/>)}</>;
});
