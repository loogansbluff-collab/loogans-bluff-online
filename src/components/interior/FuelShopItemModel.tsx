"use client";
import type {FuelShopModel} from "@/data/fuelShopCollectibles";
import {useMemo,useEffect} from "react";
import {CanvasTexture,SRGBColorSpace} from "three";
type Vec=[number,number,number];
function Box({p,s,c}:{p:Vec;s:Vec;c:string}){return <mesh position={p}><boxGeometry args={s}/><meshStandardMaterial color={c} roughness={.86}/></mesh>;}
function CigarLabel(){
 const map=useMemo(()=>{
  const c=document.createElement("canvas");c.width=256;c.height=80;
  const g=c.getContext("2d")!;g.fillStyle="#e4cc91";g.fillRect(0,0,256,80);
  g.fillStyle="#523320";g.textAlign="center";g.textBaseline="middle";g.font="bold 44px Arial";g.fillText("CIGARS",128,40);
  const t=new CanvasTexture(c);t.colorSpace=SRGBColorSpace;return t;
 },[]);
 useEffect(()=>()=>map.dispose(),[map]);
 return <mesh position={[0,.10,.16]}><planeGeometry args={[.38,.12]}/><meshBasicMaterial map={map} toneMapped={false}/></mesh>;
}
export default function FuelShopItemModel({kind}:{kind:FuelShopModel}){
 return <>
 {kind==="cigar"?<>
  <Box p={[0,.085,0]} s={[.44,.17,.30]} c="#97613a"/>
  <Box p={[0,.177,0]} s={[.46,.03,.32]} c="#d1a462"/>
  <CigarLabel/>
 </>:kind==="coffee"?<group scale={1.4}>
  <mesh position={[0,.12,0]}><cylinderGeometry args={[.095,.067,.24,14]}/><meshStandardMaterial color="#f1e3c7"/></mesh>
  <mesh position={[0,.25,0]}><cylinderGeometry args={[.10,.10,.035,14]}/><meshStandardMaterial color="#35322e"/></mesh>
 </group>:<>
  <mesh position={[0,.12,0]}><cylinderGeometry args={[.076,.076,.24,16]}/><meshStandardMaterial color="#c84240"/></mesh>
  <mesh position={[0,.246,0]}><cylinderGeometry args={[.071,.071,.015,16]}/><meshStandardMaterial color="#cad4d8"/></mesh>
 </>}
 </>;
}
