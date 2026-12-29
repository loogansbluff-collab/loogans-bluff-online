"use client";

import { useEffect, useMemo, type RefObject } from "react";
import { Group, LinearFilter, LinearMipmapLinearFilter, type Texture } from "three";
import { makePlaid } from "./LarryHands";
import { makeBlueCoveralls } from "./BarryHands";
import { makeGreenShirt } from "./GarryHands";

type Character="larry"|"barry"|"garry";
type Vec=[number,number,number];
export type Limb="leftLeg"|"rightLeg"|"leftArm"|"rightArm"|"leftElbow"|"rightElbow"|"head";
type Limbs=RefObject<Record<Limb,Group|null>>;
const skin="#d99a72";
const ignoreRaycast=()=>{};
function Oval({p,s,c,map,r}:{p:Vec;s:Vec;c:string;map?:Texture;r?:Vec}){
  return <mesh position={p} scale={s} rotation={r} raycast={ignoreRaycast}><sphereGeometry args={[1,12,8]}/><meshStandardMaterial color={c} map={map} roughness={.85}/></mesh>;
}
function Box({p,s,c,map,r}:{p:Vec;s:Vec;c:string;map?:Texture;r?:Vec}){
  return <mesh position={p} rotation={r} raycast={ignoreRaycast}><boxGeometry args={s}/><meshStandardMaterial color={c} map={map} roughness={.85}/></mesh>;
}
function Spike({p,r,c}:{p:Vec;r:Vec;c:string}){
  return <mesh position={p} rotation={r} raycast={ignoreRaycast}><coneGeometry args={[.082,.23,7]}/><meshStandardMaterial color={c} roughness={.85}/></mesh>;
}

export default function PlayerAvatar({character,limbs}:{character:Character;limbs:Limbs}){
  const larry=character==="larry",barry=character==="barry",garry=character==="garry";
  const fabric=useMemo(()=>{
    const texture=larry?makePlaid():barry?makeBlueCoveralls():makeGreenShirt();
    // World-space clothing is seen from much farther away than the HUD.
    // Mipmaps and linear sampling keep the fine cloth pattern from shimmering.
    texture.generateMipmaps=true;
    texture.minFilter=LinearMipmapLinearFilter;
    texture.magFilter=LinearFilter;
    texture.needsUpdate=true;
    return texture;
  },[larry,barry]);
  useEffect(()=>()=>fabric.dispose(),[fabric]);
  const trousers=barry?"#265399":garry?"#8b7457":"#34435a";
  const hair=larry?"#c9342d":barry?"#1e2025":"#7d6554";
  const width=garry?.25:larry?.23:.20;
  const cuff=larry?"#791d24":barry?"#203e72":"#286e38";
  const assign=(name:Limb)=>(node:Group|null)=>{limbs.current[name]=node;};
  return <group>
    <Oval p={[0,.80,0]} s={[width*.93,.17,.14]} c={trousers}/>
    <Oval p={[0,1.10,0]} s={[width,.32,garry?.17:.145]} c="#ffffff" map={fabric}/>
    <Oval p={[0,1.32,0]} s={[width,.12,.135]} c="#ffffff" map={fabric}/>
    {larry&&<><Box p={[0,1.10,.15]} s={[.022,.38,.02]} c="#52282a"/>{[.94,1.05,1.16,1.27].map(y=><Oval key={y} p={[0,y,.17]} s={[.013,.013,.009]} c="#342326"/>)}</>}
    {barry&&<><Box p={[0,1.12,.15]} s={[.023,.37,.015]} c="#b6bfc5"/><Box p={[-.10,1.19,.14]} s={[.085,.11,.024]} c="#203e72"/></>}
    {[-1,1].map(side=><group key={side} position={[side*.105,.79,0]} ref={assign(side<0?"rightLeg":"leftLeg")}>
      <Oval p={[0,-.21,0]} s={[.087,.25,.085]} c={trousers}/>
      <Oval p={[0,-.52,0]} s={[.075,.22,.075]} c={trousers}/>
      <Oval p={[0,-.72,.055]} s={[.091,.07,.145]} c="#302b29"/>
    </group>)}
    {[-1,1].map(side=><group key={side} position={[side*(width+.026),1.33,.01]} rotation={[0,0,side*.11]} ref={assign(side<0?"rightArm":"leftArm")}>
      <Oval p={[0,-.115,0]} s={[.077,.165,.076]} c="#ffffff" map={fabric}/>
      <group position={[0,-.23,0]} ref={assign(side<0?"rightElbow":"leftElbow")}>
        <Oval p={[0,-.075,.008]} s={[.061,.12,.06]} c={garry?skin:"#ffffff"} map={garry?undefined:fabric}/>
        {!garry&&<Box p={[0,-.155,.008]} s={[.10,.042,.105]} c={cuff}/>}
        <Oval p={[0,-.20,.012]} s={[.056,.067,.054]} c={skin}/>
      </group>
      {/* Tools are stowed in third person; the original eye-view rig draws them for close work. */}
    </group>)}
    <Oval p={[0,1.45,0]} s={[.075,.12,.075]} c={skin}/>
    <group position={[0,1.64,0]} ref={assign("head")}>
      <Oval p={[0,0,0]} s={[garry?.17:.145,.19,.145]} c={skin}/>
      {garry?<Oval p={[0,.00,-.095]} s={[.155,.12,.065]} c={hair}/>:
        <><Oval p={[0,.115,-.025]} s={[.151,.085,.135]} c={hair}/>{[-.13,-.065,0,.065,.13].map((x,i)=><Spike key={x} p={[x,.20+(i%2)*.018,-.025]} r={[-.18,0,-x*2.6]} c={hair}/>)}</>}
      {[-1,1].map(side=><group key={side}>
        <Oval p={[side*.14,-.025,0]} s={[.027,.049,.026]} c={skin}/>
        {garry&&<Oval p={[side*.135,.05,-.035]} s={[.043,.07,.07]} c={hair}/>}
        <Oval p={[side*.055,.02,.133]} s={[.034,.031,.016]} c="#f9f6ee"/>
        <Oval p={[side*.055,.019,.147]} s={[.014,.018,.008]} c="#292420"/>
        <Oval p={[side*.058,.072,.13]} s={[.042,.01,.01]} c={hair}/>
      </group>)}
      <Oval p={[0,-.015,.147]} s={[.038,.037,.042]} c={skin}/>
      <Oval p={[0,-.09,.125]} s={[.052,.013,.012]} c="#8d493d"/>
    </group>
  </group>;
}
