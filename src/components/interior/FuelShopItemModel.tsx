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
const bagStyles:Partial<Record<FuelShopModel,{label:string;color:string;w:number;h:number;d:number}>>={
 candy:{label:"CANDY",color:"#a82c9d",w:.32,h:.34,d:.17},
 chips:{label:"BBQ CHIPS",color:"#dc8c24",w:.30,h:.34,d:.16},
 jerky:{label:"JERKY",color:"#803c28",w:.26,h:.30,d:.13},
 pretzels:{label:"PRETZELS",color:"#2872ae",w:.30,h:.32,d:.16},
 cookies:{label:"COOKIES",color:"#b66c35",w:.28,h:.25,d:.14},
 nuts:{label:"TRAIL MIX",color:"#43783e",w:.26,h:.30,d:.14},
 granola:{label:"GRANOLA",color:"#a5743b",w:.34,h:.10,d:.14},
};
function Packet({style}:{style:NonNullable<(typeof bagStyles)[FuelShopModel]>}){
 const {label,color,w,h,d}=style;
 const map=useMemo(()=>{
  const c=document.createElement("canvas");c.width=256;c.height=256;const g=c.getContext("2d")!;
  g.fillStyle=color;g.fillRect(0,0,256,256);g.fillStyle="#f7e8c4";g.fillRect(12,12,232,16);g.fillRect(12,228,232,16);
  g.fillStyle="#fff5d7";g.fillRect(12,86,232,82);g.fillStyle="#28231e";g.textAlign="center";g.textBaseline="middle";g.font="bold 36px Arial";const fit=Math.min(1,218/g.measureText(label).width);g.font="bold "+Math.floor(36*fit)+"px Arial";g.fillText(label,128,127);
  const t=new CanvasTexture(c);t.colorSpace=SRGBColorSpace;return t;
 },[label,color]);useEffect(()=>()=>map.dispose(),[map]);
 return <><mesh position={[0,h/2,0]} scale={[w/2,h/2,d/2]}><sphereGeometry args={[1,12,8]}/><meshStandardMaterial color={color}/></mesh>
  <Box p={[0,.018,0]} s={[w,.035,d*.7]} c={color}/><Box p={[0,h-.018,0]} s={[w,.035,d*.7]} c={color}/>
  <mesh position={[0,h/2,d/2+.001]}><planeGeometry args={[w*.88,h*.78]}/><meshBasicMaterial map={map} toneMapped={false}/></mesh></>;
}
function Cup({color,drink,straw=false}:{color:string;drink:string;straw?:boolean}){
 return <><mesh position={[0,.14,0]}><cylinderGeometry args={[.115,.083,.28,16]}/><meshStandardMaterial color={color}/></mesh>
 <mesh position={[0,.28,0]}><cylinderGeometry args={[.119,.119,.019,16]}/><meshStandardMaterial color="#e8e4d5"/></mesh>
 <mesh position={[0,.291,0]}><cylinderGeometry args={[.103,.103,.012,16]}/><meshStandardMaterial color={drink}/></mesh>
 {straw&&<mesh position={[.028,.338,0]} rotation={[0,0,-.13]}><cylinderGeometry args={[.012,.012,.10,8]}/><meshStandardMaterial color="#e94a48"/></mesh>}</>;
}
function Ellipsoid({p,s,c}:{p:Vec;s:Vec;c:string}){return <mesh position={p} scale={s}><sphereGeometry args={[1,16,10]}/><meshStandardMaterial color={c}/></mesh>;}
function Snack({kind}:{kind:FuelShopModel}){
 const bag=bagStyles[kind];if(bag)return <Packet style={bag}/>;
 switch(kind){
  case "slushie":return <Cup color="#a3e3fb" drink="#168dcb" straw/>;
  case "chocolate":return <Cup color="#a54b2f" drink="#6c391e"/>;
  case "tea":return <Cup color="#b3cf85" drink="#b96b2f"/>;
  case "hotdog":return <><Ellipsoid p={[0,.061,0]} s={[.195,.061,.096]} c="#d99b55"/><Ellipsoid p={[0,.104,0]} s={[.18,.048,.047]} c="#aa4930"/><Box p={[0,.151,0]} s={[.25,.008,.015]} c="#e1b328"/></>;
  case "donut":return <><mesh position={[0,.059,0]} rotation={[Math.PI/2,0,0]}><torusGeometry args={[.092,.055,9,24]}/><meshStandardMaterial color="#cc914b"/></mesh><mesh position={[0,.083,0]} rotation={[Math.PI/2,0,0]}><torusGeometry args={[.092,.043,9,24]}/><meshStandardMaterial color="#c58c44"/></mesh></>;
  case "sandwich":return <><Box p={[0,.038,0]} s={[.32,.076,.24]} c="#d2aa6d"/><Box p={[0,.085,0]} s={[.31,.025,.23]} c="#53924c"/><Box p={[0,.11,0]} s={[.30,.024,.22]} c="#e5a45a"/><Box p={[0,.16,0]} s={[.32,.076,.24]} c="#e6c391"/></>;
  case "juice":return <><mesh position={[0,.14,0]}><cylinderGeometry args={[.094,.10,.28,14]}/><meshStandardMaterial color="#e69827"/></mesh><mesh position={[0,.30,0]}><cylinderGeometry args={[.055,.086,.04,14]}/><meshStandardMaterial color="#f6aa3a"/></mesh><mesh position={[0,.335,0]}><cylinderGeometry args={[.057,.057,.025,14]}/><meshStandardMaterial color="#497f39"/></mesh><Box p={[0,.15,.094]} s={[.13,.14,.012]} c="#fff4ce"/></>;
  case "muffin":return <><mesh position={[0,.075,0]}><cylinderGeometry args={[.108,.079,.15,12]}/><meshStandardMaterial color="#c9af7e"/></mesh><Ellipsoid p={[0,.15,0]} s={[.133,.085,.133]} c="#a87845"/>{[[-.055,.207,.035],[.049,.213,-.03],[.025,.20,.075]].map((p,i)=><Ellipsoid key={i} p={p as Vec} s={[.022,.015,.022]} c="#343858"/>)}</>;
  default:return null;
 }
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
 </group>:kind==="pop"?<>
  <mesh position={[0,.12,0]}><cylinderGeometry args={[.076,.076,.24,16]}/><meshStandardMaterial color="#c84240"/></mesh>
  <mesh position={[0,.246,0]}><cylinderGeometry args={[.071,.071,.015,16]}/><meshStandardMaterial color="#cad4d8"/></mesh>
 </>:<Snack kind={kind}/>}
 </>;
}
