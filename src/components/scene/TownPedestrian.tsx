"use client";

import { useFrame } from "@react-three/fiber";
import { Html } from "@react-three/drei";
import { useRef, useState, type RefObject } from "react";
import { Group } from "three";
import { advancePedestrian, pedestrianPose, pedestrianConversationActive, pedestrianDialogues } from "@/lib/townPedestrians";
import { useGameStore } from "@/state/gameStore";

type Vec = [number,number,number];
const PURPLE="#784597", DARK="#58346d", SKIN="#e7b58e", HAIR="#b8bac1", PANTS="#4a4653", SHOE="#343037";
function Oval({position,scale,color}:{position:Vec;scale:Vec;color:string}){
  return <mesh position={position} scale={scale}><sphereGeometry args={[1,12,8]}/><meshStandardMaterial color={color} roughness={.85}/></mesh>;
}
function Box({position,size,color}:{position:Vec;size:Vec;color:string}){
  return <mesh position={position}><boxGeometry args={size}/><meshStandardMaterial color={color} roughness={.85}/></mesh>;
}
function Glasses(){
  return <group position={[0,1.474,.185]}>
    {[-.065,.065].map(x=><mesh key={x} position={[x,0,0]}><torusGeometry args={[.047,.008,5,14]}/><meshStandardMaterial color="#423644"/></mesh>)}
    <Box position={[0,.005,0]} size={[.036,.012,.012]} color="#423644"/>
  </group>;
}
function Leg({side,limb}:{side:number;limb:RefObject<Group|null>}){
  return <group ref={limb} position={[side*.105,.64,0]}>
    <Oval position={[0,-.23,0]} scale={[.078,.26,.078]} color={PANTS}/>
    <Oval position={[0,-.48,0]} scale={[.062,.12,.063]} color={PANTS}/>
    <Oval position={[0,-.575,.057]} scale={[.08,.06,.132]} color={SHOE}/>
  </group>;
}
function Arm({side,limb,bag=false}:{side:number;limb:RefObject<Group|null>;bag?:boolean}){
  return <group ref={limb} position={[side*.226,1.185,.013]} rotation={[0,0,side*.10]}>
    <Oval position={[side*.025,-.13,0]} scale={[.083,.19,.083]} color={PURPLE}/>
    <Oval position={[side*.045,-.315,.012]} scale={[.065,.12,.071]} color={DARK}/>
    <Oval position={[side*.045,-.408,.025]} scale={[.052,.069,.052]} color={SKIN}/>
    {bag&&<group position={[side*.065,-.425,.04]}>
      <mesh position={[0,-.035,0]}><torusGeometry args={[.075,.012,5,12]}/><meshStandardMaterial color="#67492f"/></mesh>
      <Box position={[0,-.19,0]} size={[.19,.25,.14]} color="#bc966b"/>
      <Box position={[0,-.075,0]} size={[.20,.025,.15]} color="#d1ad7b"/>
    </group>}
  </group>;
}
export default function TownPedestrian(){
  const root=useRef<Group>(null),body=useRef<Group>(null),leftLeg=useRef<Group>(null),rightLeg=useRef<Group>(null),leftArm=useRef<Group>(null),rightArm=useRef<Group>(null);
  const phase=useRef(0),strength=useRef(0);
  const talking=useRef(false);
  const [showDialogue,setShowDialogue]=useState(false);
  const character=useGameStore(state=>state.testCharacter);
  const mode=useGameStore(state=>state.mode);
  useFrame(({camera},delta)=>{
    if(!root.current||!body.current||!leftLeg.current||!rightLeg.current||!leftArm.current||!rightArm.current)return;
    const dt=Math.min(delta,.08),active=useGameStore.getState().mode==="street"&&!document.querySelector("#casino-lobby[open]");
    const isTalking=pedestrianConversationActive(talking.current,active,camera.position.x,camera.position.z);
    if(isTalking!==talking.current){talking.current=isTalking;setShowDialogue(isTalking);}
    const p=advancePedestrian(dt,active&&!isTalking,camera.position.x,camera.position.z);
    const yaw=isTalking?Math.atan2(camera.position.x-p.x,camera.position.z-p.z):(p.direction>0?0:Math.PI);
    root.current.position.set(p.x,.105,p.z);
    root.current.rotation.y+=Math.atan2(Math.sin(yaw-root.current.rotation.y),Math.cos(yaw-root.current.rotation.y))*Math.min(1,dt*9);
    strength.current+=(Number(p.moving)-strength.current)*Math.min(1,dt*10);
    if(p.moving)phase.current+=dt*7.1;
    const swing=Math.sin(phase.current)*.43*strength.current;
    leftLeg.current.rotation.x=swing;rightLeg.current.rotation.x=-swing;
    leftArm.current.rotation.x=-swing*.7;rightArm.current.rotation.x=swing*.3;
    body.current.position.y=Math.abs(Math.sin(phase.current))*.016*strength.current;
  });
  return <group ref={root} position={[pedestrianPose.x,.105,pedestrianPose.z]} rotation={[0,Math.PI,0]}>
    <group ref={body}>
      <Leg side={-1} limb={leftLeg}/><Leg side={1} limb={rightLeg}/>
      <Oval position={[0,.92,.012]} scale={[.245,.345,.15]} color={PURPLE}/>
      <Oval position={[0,.725,.012]} scale={[.263,.16,.165]} color={DARK}/>
      <Oval position={[0,1.18,.035]} scale={[.195,.125,.138]} color={PURPLE}/>
      <Box position={[0,.96,.162]} size={[.016,.39,.012]} color={DARK}/>
      {[.86,.98,1.1].map(y=><Oval key={y} position={[.035,y,.168]} scale={[.019,.019,.01]} color="#e5ceaa"/>)}
      <Arm side={-1} limb={leftArm}/><Arm side={1} limb={rightArm} bag/>
      <Oval position={[0,1.295,.035]} scale={[.077,.105,.075]} color={SKIN}/>
      <Oval position={[0,1.458,.046]} scale={[.145,.19,.139]} color={SKIN}/>
      <Oval position={[0,1.565,.013]} scale={[.151,.109,.151]} color={HAIR}/>
      <Oval position={[0,1.59,-.102]} scale={[.095,.087,.09]} color={HAIR}/>
      {[-1,1].map(s=><group key={s}>
        <Oval position={[s*.125,1.49,.012]} scale={[.042,.115,.085]} color={HAIR}/>
        <Oval position={[s*.143,1.435,.052]} scale={[.024,.041,.027]} color={SKIN}/>
        <Oval position={[s*.065,1.476,.162]} scale={[.033,.023,.012]} color="#fff7ed"/>
        <Oval position={[s*.065,1.476,.174]} scale={[.012,.015,.008]} color="#3c3035"/>
        <Oval position={[s*.068,1.521,.151]} scale={[.034,.008,.009]} color="#85848a"/>
      </group>)}
      <Oval position={[0,1.444,.178]} scale={[.032,.041,.037]} color={SKIN}/>
      <Oval position={[0,1.386,.158]} scale={[.035,.009,.008]} color="#995f60"/>
      <Glasses/>
    </group>
    {showDialogue&&mode==="street"&&<Html center position={[0,1.89,0]} zIndexRange={[45,0]} style={{pointerEvents:"none"}}>
      <div role="status" aria-live="polite" style={{width:"min(232px, 65vw)",position:"relative",padding:"9px 13px",borderRadius:12,border:"2px solid #27231f",background:"#fffdf2",color:"#27231f",fontSize:14,fontWeight:600,lineHeight:1.35,textAlign:"center",boxShadow:"0 3px 10px #0004",pointerEvents:"none"}}>
        {pedestrianDialogues.grandma[character]}
        <span aria-hidden="true" style={{position:"absolute",width:12,height:12,bottom:-7,left:"calc(50% - 6px)",background:"#fffdf2",borderRight:"2px solid #27231f",borderBottom:"2px solid #27231f",transform:"rotate(45deg)"}}/>
      </div>
    </Html>}
  </group>;
}
