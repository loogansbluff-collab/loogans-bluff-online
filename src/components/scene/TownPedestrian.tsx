"use client";

import { useFrame } from "@react-three/fiber";
import { Html } from "@react-three/drei";
import { useEffect, useMemo, useRef, useState, type RefObject } from "react";
import { CanvasTexture, Group, RepeatWrapping, SRGBColorSpace, type Texture } from "three";
import { advancePedestrian, pedestrianResidents, pedestrianConversationActive, pedestrianDialogues, pedestrianRouteYaw, isBackgroundResident, backgroundIds, backgroundNames, type PedestrianId } from "@/lib/townPedestrians";
import { useGameStore } from "@/state/gameStore";
import BackgroundResidentBody from "./BackgroundResidentBody";

type Vec = [number,number,number];
const PURPLE="#784597", DARK="#58346d", SKIN="#e7b58e", HAIR="#b8bac1", PANTS="#4a4653", SHOE="#343037";
function Oval({position,scale,color,map,rotation}:{position:Vec;scale:Vec;color:string;map?:Texture;rotation?:Vec}){
  return <mesh position={position} scale={scale} rotation={rotation}><sphereGeometry args={[1,12,8]}/><meshStandardMaterial color={color} map={map} roughness={.85}/></mesh>;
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

// Original worn flannel pattern. A single texture covers shirt and sleeves.
function flannelTexture(){
  const canvas=document.createElement("canvas");canvas.width=128;canvas.height=128;
  const ctx=canvas.getContext("2d")!;
  ctx.fillStyle="#855044";ctx.fillRect(0,0,128,128);
  for(let i=0;i<128;i+=32){
    ctx.fillStyle="#493a36b5";ctx.fillRect(i,0,13,128);ctx.fillRect(0,i,128,13);
    ctx.fillStyle="#c3a58170";ctx.fillRect(i+19,0,3,128);ctx.fillRect(0,i+19,128,3);
  }
  for(let i=0;i<210;i++){
    const x=(i*73+11)%128,y=(i*49+7)%128;
    ctx.fillStyle=i%3?"#46352e34":"#d2b9944a";ctx.fillRect(x,y,2+i%3,1);
  }
  const t=new CanvasTexture(canvas);t.colorSpace=SRGBColorSpace;t.wrapS=t.wrapT=RepeatWrapping;t.repeat.set(2,2);return t;
}
type Limbs={leftLeg:RefObject<Group|null>;rightLeg:RefObject<Group|null>;leftArm:RefObject<Group|null>;rightArm:RefObject<Group|null>};
const DIVER_SKIN="#b9916f",DIVER_HAIR="#838079",JEANS="#475158";
function DiverLeg({side,limb}:{side:number;limb:RefObject<Group|null>}){
  return <group ref={limb} position={[side*.075,.71,0]}>
    <Oval position={[0,-.18,0]} scale={[.056,.23,.059]} color={JEANS}/>
    <Oval position={[0,-.44,.015]} scale={[.05,.135,.055]} color="#525b5d"/>
    <Oval position={[0,-.32,.059]} scale={[.050,.063,.012]} color={side<0?"#9b8269":"#30383c"}/>
    <Oval position={[0,-.60,.01]} scale={[.064,.10,.067]} color={side<0?"#66503e":"#3a3730"}/>
    <Oval position={[0,-.655,.055]} scale={[.077,.061,.133]} color={side<0?"#6f543b":"#423e35"}/>
  </group>;
}
function DiverArm({side,limb,map}:{side:number;limb:RefObject<Group|null>;map:Texture}){
  return <group ref={limb} position={[side*.163,1.225,.04]} rotation={[0,0,side*.06]}>
    <Oval position={[side*.016,-.13,0]} scale={[.061,.174,.061]} color="#fff" map={map}/>
    <Oval position={[side*.024,-.275,.025]} scale={[.047,.114,.052]} color="#fff" map={map}/>
    <Oval position={[side*.026,-.376,.031]} scale={[.046,.07,.037]} color={DIVER_SKIN}/>
    <Oval position={[side*.019,-.405,.054]} scale={[.019,.039,.020]} color="#c19a79"/>
  </group>;
}
function DiverBody({leftLeg,rightLeg,leftArm,rightArm}:Limbs){
  const plaid=useMemo(flannelTexture,[]);
  useEffect(()=>()=>plaid.dispose(),[plaid]);
  return <>
    <DiverLeg side={-1} limb={leftLeg}/><DiverLeg side={1} limb={rightLeg}/>
    <Oval position={[0,.76,0]} scale={[.125,.115,.092]} color={JEANS}/>
    <Oval position={[0,.97,.014]} scale={[.157,.282,.104]} color="#fff" map={plaid} rotation={[.10,0,0]}/>
    <Oval position={[0,1.17,.04]} scale={[.178,.131,.107]} color="#fff" map={plaid}/>
    <Box position={[0,1.01,.121]} size={[.017,.31,.012]} color="#46322d"/>
    <Box position={[-.084,1.12,.123]} size={[.067,.08,.014]} color="#765547"/>
    <Box position={[0,.755,.093]} size={[.071,.037,.018]} color="#88735b"/>
    {[.88,1,1.12].map(y=><Oval key={y} position={[.018,y,.126]} scale={[.012,.012,.008]} color="#ad9878"/>)}
    <DiverArm side={-1} limb={leftArm} map={plaid}/><DiverArm side={1} limb={rightArm} map={plaid}/>
    <Oval position={[0,1.28,.073]} scale={[.064,.102,.066]} color={DIVER_SKIN}/>
    <Oval position={[0,1.453,.086]} scale={[.112,.167,.113]} color={DIVER_SKIN}/>
    <Oval position={[0,1.553,.051]} scale={[.12,.093,.116]} color={DIVER_HAIR}/>
    <Oval position={[0,1.467,-.006]} scale={[.122,.128,.062]} color="#74716d"/>
    {[-1,1].map(side=><group key={side}>
      <Oval position={[side*.105,1.464,.068]} scale={[.025,.041,.027]} color={DIVER_SKIN}/>
      <Oval position={[side*.103,1.522,.025]} scale={[.033,.083,.055]} rotation={[0,0,-side*.33]} color={DIVER_HAIR}/>
      <Oval position={[side*.052,1.472,.185]} scale={[.026,.018,.009]} color="#e6d8bc"/>
      <Oval position={[side*.052,1.472,.194]} scale={[.009,.012,.006]} color="#443b35"/>
      <Oval position={[side*.051,1.505,.18]} scale={[.035,.012,.009]} color="#67635e" rotation={[0,0,side*.12]}/>
      <Oval position={[side*.083,1.402,.163]} scale={[.037,.075,.033]} color="#79766f"/>
      <Oval position={[side*.045,1.401,.192]} scale={[.052,.024,.027]} color="#98938a" rotation={[0,0,side*.3]}/>
      {Array.from({length:3},(_,i)=><Oval key={i} position={[side*(.054+i*.025),1.594-i*.012,.02-i*.012]} scale={[.027,.075,.04]} rotation={[.25,0,-side*(.45+i*.25)]} color={i%2?"#96928c":"#787671"}/>)}
    </group>)}
    <Oval position={[0,1.437,.208]} scale={[.026,.041,.035]} color="#bd9271"/>
    <Oval position={[0,1.356,.167]} scale={[.105,.109,.069]} color="#85817a"/>
    {[-.052,0,.05].map((x,i)=><Oval key={x} position={[x,1.29-i%2*.045,.155]} scale={[.041,.099,.04]} rotation={[.15,0,x*3]} color={i%2?"#928e83":"#716f69"}/>)}
  </>;
}


// Retired aviator: leather bomber, cream shearling collar, silver moustache,
// aviator shades, pressed khakis and practical flying boots.
const PILOT_LEATHER="#654333",PILOT_CUFF="#3f3029",PILOT_KHAKI="#a39b78",PILOT_HAIR="#a3a3a1";
function PilotLeg({side,limb}:{side:number;limb:RefObject<Group|null>}){
  return <group ref={limb} position={[side*.09,.75,0]}>
    <Oval position={[0,-.205,0]} scale={[.078,.27,.080]} color={PILOT_KHAKI}/>
    <Oval position={[0,-.47,.012]} scale={[.066,.17,.067]} color={PILOT_KHAKI}/>
    <Box position={[0,-.30,.071]} size={[.018,.25,.012]} color="#b9ad88"/>
    <Oval position={[0,-.625,.012]} scale={[.080,.115,.08]} color="#44372f"/>
    <Oval position={[0,-.688,.064]} scale={[.092,.061,.146]} color="#3a302a"/>
  </group>;
}
function PilotArm({side,limb}:{side:number;limb:RefObject<Group|null>}){
  return <group ref={limb} position={[side*.209,1.265,.016]} rotation={[0,0,side*.11]}>
    <Oval position={[side*.018,-.135,0]} scale={[.078,.20,.080]} color={PILOT_LEATHER}/>
    <Oval position={[side*.035,-.32,.025]} scale={[.066,.115,.066]} color={PILOT_LEATHER}/>
    <Oval position={[side*.035,-.385,.025]} scale={[.061,.045,.061]} color={PILOT_CUFF}/>
    <Oval position={[side*.036,-.441,.028]} scale={[.050,.063,.049]} color="#d5aa85"/>
  </group>;
}
function PilotBody({leftLeg,rightLeg,leftArm,rightArm}:Limbs){
  return <>
    <PilotLeg side={-1} limb={leftLeg}/><PilotLeg side={1} limb={rightLeg}/>
    <Oval position={[0,.78,0]} scale={[.175,.126,.114]} color={PILOT_KHAKI}/>
    <Oval position={[0,1.025,.012]} scale={[.205,.30,.14]} color={PILOT_LEATHER}/>
    <Oval position={[0,1.245,.012]} scale={[.224,.115,.133]} color={PILOT_LEATHER}/>
    <Oval position={[0,.831,.011]} scale={[.192,.064,.137]} color={PILOT_CUFF}/>
    <Box position={[0,1.033,.152]} size={[.022,.366,.012]} color="#b29466"/>
    <Box position={[0,1.04,.165]} size={[.026,.044,.014]} color="#d4bc85"/>
    {[-1,1].map(side=><group key={side}>
      <Oval position={[side*.086,1.274,.107]} scale={[.067,.108,.063]} rotation={[0,0,side*.68]} color="#e5d2b2"/>
      <Box position={[side*.113,.975,.139]} size={[.092,.098,.025]} color="#563a2f"/>
      <Box position={[side*.113,1.02,.16]} size={[.096,.023,.016]} color="#a47e56"/>
    </group>)}
    <Box position={[-.11,1.17,.147]} size={[.066,.038,.012]} color="#b79b62"/>
    <Box position={[-.11,1.17,.157]} size={[.022,.023,.012]} color="#dfdabd"/>
    <PilotArm side={-1} limb={leftArm}/><PilotArm side={1} limb={rightArm}/>
    <Oval position={[0,1.354,.018]} scale={[.069,.102,.064]} color="#d5aa85"/>
    <Oval position={[0,1.535,.025]} scale={[.139,.173,.135]} color="#d5aa85"/>
    <Oval position={[0,1.652,.006]} scale={[.142,.09,.136]} color={PILOT_HAIR}/>
    <Oval position={[0,1.586,-.09]} scale={[.135,.104,.052]} color="#868682"/>
    {[-1,1].map(side=><group key={side}>
      <Oval position={[side*.125,1.556,.015]} scale={[.028,.087,.064]} color={PILOT_HAIR}/>
      <Oval position={[side*.143,1.525,.025]} scale={[.023,.044,.028]} color="#caa07c"/>
      <Oval position={[side*.068,1.567,.144]} scale={[.059,.052,.023]} color="#b9a169"/>
      <Oval position={[side*.068,1.567,.159]} scale={[.052,.045,.018]} color="#252d34"/>
      <Oval position={[side*.081,1.581,.175]} scale={[.020,.008,.006]} color="#626f74"/>
      <Box position={[side*.126,1.573,.086]} size={[.012,.011,.112]} color="#b9a169"/>
      <Oval position={[side*.041,1.471,.147]} scale={[.059,.028,.032]} rotation={[0,0,side*.22]} color="#d0d0ca"/>
    </group>)}
    <Box position={[0,1.574,.165]} size={[.035,.012,.014]} color="#b9a169"/>
    <Oval position={[0,1.524,.165]} scale={[.030,.042,.042]} color="#d5aa85"/>
    <Oval position={[0,1.434,.136]} scale={[.034,.008,.009]} color="#895c4f"/>
  </>;
}

function Resident({id}:{id:PedestrianId}){
  const root=useRef<Group>(null),body=useRef<Group>(null),leftLeg=useRef<Group>(null),rightLeg=useRef<Group>(null),leftArm=useRef<Group>(null),rightArm=useRef<Group>(null);
  const phase=useRef(0),strength=useRef(0);
  const pose=pedestrianResidents[id];
  const diver=id==="diver",pilot=id==="pilot";
  const background=isBackgroundResident(id),cyclist=id==="cyclist",jogger=id==="jogger",drunk=id==="drunk";
  const talking=useRef(false);
  const [showDialogue,setShowDialogue]=useState(false);
  const character=useGameStore(state=>state.testCharacter);
  const mode=useGameStore(state=>state.mode);
  useFrame(({camera},delta)=>{
    if(!root.current||!body.current||!leftLeg.current||!rightLeg.current||!leftArm.current||!rightArm.current)return;
    const dt=Math.min(delta,.08),currentMode=useGameStore.getState().mode;
    const active=currentMode==="street"&&!document.querySelector("#casino-lobby[open]");
    const roaming=active||(background&&currentMode!=="street"&&currentMode!=="interior");
    const isTalking=pedestrianConversationActive(id,talking.current,active,camera.position.x,camera.position.z);
    if(isTalking!==talking.current){talking.current=isTalking;setShowDialogue(isTalking);}
    const p=advancePedestrian(id,dt,roaming&&!isTalking,active?camera.position.x:Infinity,active?camera.position.z:Infinity);
    const yaw=isTalking&&!cyclist?Math.atan2(camera.position.x-p.x,camera.position.z-p.z):pedestrianRouteYaw(id);
    root.current.position.set(p.x,p.ground,p.z);
    root.current.rotation.y+=Math.atan2(Math.sin(yaw-root.current.rotation.y),Math.cos(yaw-root.current.rotation.y))*Math.min(1,dt*9);
    strength.current+=(Number(p.moving)-strength.current)*Math.min(1,dt*10);
    if(p.moving)phase.current+=dt*(jogger?11.5:cyclist?8.5:drunk?4.8:id==="pensioner"?4.7:diver?5.1:pilot?5.9:id==="businessman"?8.2:7.1);
    const swing=Math.sin(phase.current)*(jogger ? .76:cyclist ? .53:drunk ? .27:id==="pensioner" ? .21:diver ? .22:pilot ? .31:.43)*strength.current;
    leftLeg.current.rotation.x=swing;rightLeg.current.rotation.x=-swing;
    leftArm.current.rotation.x=(cyclist?-1.06:jogger?-.64:0)-swing*(cyclist?0:.7);
    rightArm.current.rotation.x=(cyclist?-1.06:jogger?-.64:0)+swing*(cyclist?0:(diver||pilot||background)? .65:.3);
    body.current.position.y=cyclist?0:Math.abs(Math.sin(phase.current))*(jogger ? .045:.016)*strength.current;
    body.current.rotation.z=drunk?Math.sin(phase.current*.6)*.075*strength.current:0;
  });
  return <group ref={root} position={[pose.x,pose.ground,pose.z]} rotation={[0,pedestrianRouteYaw(id),0]}>
    <group ref={body}>
      {background?<BackgroundResidentBody id={id} leftLeg={leftLeg} rightLeg={rightLeg} leftArm={leftArm} rightArm={rightArm}/>:diver?<DiverBody leftLeg={leftLeg} rightLeg={rightLeg} leftArm={leftArm} rightArm={rightArm}/>:pilot?<PilotBody leftLeg={leftLeg} rightLeg={rightLeg} leftArm={leftArm} rightArm={rightArm}/>:<>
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
      </>}
    </group>
    {showDialogue&&mode==="street"&&<Html center position={[0,cyclist?2.12:diver?1.85:pilot?1.96:1.89,0]} zIndexRange={[45,0]} style={{pointerEvents:"none"}}>
      <div role="status" aria-live="polite" style={{width:"min(232px, 65vw)",position:"relative",padding:"9px 13px",borderRadius:12,border:"2px solid #27231f",background:"#fffdf2",color:"#27231f",fontSize:14,fontWeight:600,lineHeight:1.35,textAlign:"center",boxShadow:"0 3px 10px #0004",pointerEvents:"none"}}>
        {background&&<div style={{fontSize:11,color:"#785f42",fontWeight:700,marginBottom:2}}>{backgroundNames[id]}</div>}
        {pedestrianDialogues[id][character]}
        <span aria-hidden="true" style={{position:"absolute",width:12,height:12,bottom:-7,left:"calc(50% - 6px)",background:"#fffdf2",borderRight:"2px solid #27231f",borderBottom:"2px solid #27231f",transform:"rotate(45deg)"}}/>
      </div>
    </Html>}
  </group>;
}

export default function TownPedestrian(){return <><Resident id="grandma"/><Resident id="diver"/><Resident id="pilot"/>{backgroundIds.map(id=><Resident key={id} id={id}/>)}</>;}
