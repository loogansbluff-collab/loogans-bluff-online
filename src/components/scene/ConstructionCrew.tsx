"use client";
import { useRef,useState } from "react";
import { useFrame } from "@react-three/fiber";
import { Html } from "@react-three/drei";
import { Group } from "three";
import { constructionCrew,constructionPose,constructionConversation,type CrewMember,type CrewPose } from "@/lib/constructionCrew";
import { firstFarmhouseYaw,westTerrainSurface,type WestLot } from "@/lib/westHighway";
import { useGameStore } from "@/state/gameStore";

type Vec=[number,number,number];
function Oval({p,s,color}:{p:Vec;s:Vec;color:string}){
 return <mesh position={p} scale={s}><sphereGeometry args={[1,12,8]}/><meshStandardMaterial color={color} roughness={.82}/></mesh>;
}
function Block({p,s,color,rot}:{p:Vec;s:Vec;color:string;rot?:Vec}){
 return <mesh position={p} rotation={rot}><boxGeometry args={s}/><meshStandardMaterial color={color} roughness={.84}/></mesh>;
}
function Hammer(){
 return <group position={[0,-.03,.05]} rotation={[Math.PI/2,0,0]}>
   <mesh position={[0,.14,0]}><cylinderGeometry args={[.022,.025,.32,8]}/><meshStandardMaterial color="#92714b"/></mesh>
   <Block p={[0,.30,0]} s={[.21,.085,.09]} color="#535c60"/>
   <Block p={[.105,.275,0]} s={[.085,.045,.07]} rot={[0,0,-.4]} color="#535c60"/>
 </group>;
}
function Worker({member,index,lot,base,positions,active,joke}:{member:CrewMember;index:number;lot:WestLot;base:number;positions:React.MutableRefObject<CrewPose[]>;active:boolean;joke:number}){
 const root=useRef<Group>(null),body=useRef<Group>(null),left=useRef<Group>(null),right=useRef<Group>(null),legL=useRef<Group>(null),legR=useRef<Group>(null),board=useRef<Group>(null),eyes=useRef<Group>(null);
 const phase=useRef(index===2?2:0);
 const yaw=firstFarmhouseYaw(lot),c=Math.cos(yaw),s=Math.sin(yaw);
 useFrame(({camera,clock},delta)=>{
   if(!root.current||!body.current||!left.current||!right.current||!legL.current||!legR.current||!board.current||!eyes.current)return;
   if(!active)phase.current+=Math.min(delta,.1);
   const p=constructionPose(member.job,phase.current);positions.current[index]=p;
   const y=westTerrainSurface(lot.x+c*p.x+s*p.z,lot.z-s*p.x+c*p.z)-base;
   const dx=camera.position.x-lot.x,dz=camera.position.z-lot.z,lx=c*dx-s*dz,lz=s*dx+c*dz;
   const target=active?Math.atan2(lx-p.x,lz-p.z):p.yaw;
   const r=root.current; r.position.set(p.x,y,p.z);
   r.rotation.y+=Math.atan2(Math.sin(target-r.rotation.y),Math.cos(target-r.rotation.y))*Math.min(1,delta*9);
   const gait=!active&&p.walking?Math.sin(phase.current*8):0;
   legL.current.rotation.x=gait*.49;legR.current.rotation.x=-gait*.49;
   body.current.position.y=Math.abs(gait)*.026;
   body.current.rotation.x=0;
   left.current.rotation.set(-gait*.36,0,.11);right.current.rotation.set(gait*.36,0,-.11);
   board.current.visible=p.board>=0;
   if(p.board>=0){
     const lift=p.board;
     body.current.rotation.x=active?0:(1-lift)*.46;
     left.current.rotation.set(-.45-lift*.95,0,.25);right.current.rotation.set(-.45-lift*.95,0,-.25);
     board.current.position.set(0,.50+lift*.53,.40+lift*.12);
     board.current.rotation.set(0,0,0);
   }else if(!active&&p.activity==="hammer"){
     right.current.rotation.x=-1.18-Math.sin(p.motion*8)*.72;
     left.current.rotation.x=-.72;
   }else if(!active&&p.activity==="mix"){
     right.current.rotation.x=-1.05-Math.sin(p.motion*4)*.38;
     left.current.rotation.x=-.95+Math.sin(p.motion*4)*.25;
     body.current.rotation.x=.12+Math.sin(p.motion*4)*.05;
   }else if(active){
     left.current.rotation.x=-.10;right.current.rotation.x=-.12;
   }
   const blink=(clock.elapsedTime+index*1.27)%4.6;
   eyes.current.scale.y=blink<.11?.12:1;
 });
 const skin=member.skin,pants="#414851",belt="#353b3c",reflect="#e4e6d8";
 return <group ref={root}>
   {[-1,1].map(side=><group key={side} ref={side<0?legL:legR} position={[side*.13,.76,0]}>
     <Oval p={[0,-.25,0]} s={[.112,.34,.12]} color={pants}/>
     <Block p={[0,-.43,.005]} s={[.21,.07,.23]} color="#bfc5b7"/>
     <Oval p={[0,-.64,.06]} s={[.12,.105,.19]} color="#302e2c"/>
   </group>)}
   <group ref={body}>
     <Oval p={[0,.84,0]} s={[.24,.15,.15]} color={belt}/>
     <Oval p={[0,1.08,0]} s={[.26,.35,.16]} color={member.shirt}/>
     <Oval p={[0,1.08,.018]} s={[.235,.325,.174]} color={member.vest}/>
     <Block p={[0,.91,.167]} s={[.39,.065,.025]} color={reflect}/>
     {[-1,1].map(side=><Block key={side} p={[side*.105,1.17,.163]} s={[.06,.28,.026]} color={reflect}/>)}
     <Block p={[0,1.11,.181]} s={[.018,.35,.015]} color="#565a51"/>
     {[-1,1].map(side=><group key={side} ref={side<0?left:right} position={[side*.265,1.28,0]}>
       <Oval p={[0,-.13,0]} s={[.089,.20,.095]} color={member.shirt}/>
       <Oval p={[0,-.34,.018]} s={[.072,.16,.075]} color={member.shirt}/>
       <Oval p={[0,-.48,.038]} s={[.079,.10,.075]} color={skin}/>
       {side===1&&member.job==="hammer"&&<group position={[0,-.48,.038]}><Hammer/></group>}
     </group>)}
     <Oval p={[0,1.40,0]} s={[.083,.10,.083]} color={skin}/>
     <Oval p={[0,1.59,0]} s={[.166,.205,.155]} color={skin}/>
     <Oval p={[0,1.66,-.067]} s={[.167,.13,.115]} color={member.hair}/>
     {[-1,1].map(side=><Oval key={side} p={[side*.158,1.58,0]} s={[.036,.054,.030]} color={skin}/>)}
     <group ref={eyes} position={[0,1.62,.143]}>
       {[-1,1].map(side=><group key={side} position={[side*.063,0,0]}>
         <Oval p={[0,0,0]} s={[.043,.029,.018]} color="#f8f4e8"/>
         <Oval p={[0,-.001,.014]} s={[.017,.021,.009]} color="#34474b"/>
         <Oval p={[.004,.006,.022]} s={[.005,.005,.003]} color="#ffffff"/>
       </group>)}
     </group>
     {[-1,1].map(side=><Block key={side} p={[side*.062,1.669,.140]} s={[.076,.015,.016]} rot={[0,0,side*-.10]} color={member.hair}/>)}
     <Oval p={[0,1.575,.158]} s={[.032,.044,.044]} color={skin}/>
     <Oval p={[0,1.515,.140]} s={[.052,.012,.012]} color="#754c41"/>
     <mesh position={[0,1.728,0]} scale={[1,.68,1]}><sphereGeometry args={[.207,20,12,0,Math.PI*2,0,Math.PI/2]}/><meshStandardMaterial color={member.hat} roughness={.43}/></mesh>
     <mesh position={[0,1.735,.025]}><cylinderGeometry args={[.226,.226,.037,20]}/><meshStandardMaterial color={member.hat} roughness={.48}/></mesh>
     <Block p={[0,1.848,0]} s={[.045,.028,.21]} color={member.hat}/>
   </group>
   <group ref={board} visible={false}><Block p={[0,0,0]} s={[1.85,.10,.23]} color="#c5a36f"/></group>
   {active&&<Html center position={[0,2.18,0]} zIndexRange={[45,0]} style={{pointerEvents:"none"}}>
     <div role="status" style={{width:"max-content",maxWidth:250,whiteSpace:"normal",background:"rgba(24,29,32,.95)",color:"#fff",padding:"9px 12px",border:"1px solid #e2d9b8",borderRadius:10,textAlign:"center",fontSize:14,lineHeight:1.35,boxShadow:"0 3px 12px #0006"}}>
       <strong style={{color:"#f6d772",display:"block",marginBottom:3}}>{member.name}</strong>{member.jokes[joke]}
     </div>
   </Html>}
 </group>;
}
export default function ConstructionCrew({lot,base}:{lot:WestLot;base:number}){
 const positions=useRef(constructionCrew.map(m=>constructionPose(m.job,0)));
 const current=useRef<number|null>(null),visits=useRef([0,0,0]);
 const [dialogue,setDialogue]=useState<{worker:number;joke:number}|null>(null);
 const yaw=firstFarmhouseYaw(lot),c=Math.cos(yaw),s=Math.sin(yaw);
 useFrame(({camera})=>{
   const dx=camera.position.x-lot.x,dz=camera.position.z-lot.z;
   const next=useGameStore.getState().mode==="street"&&Math.abs(camera.position.y-base)<4?constructionConversation(positions.current,current.current,c*dx-s*dz,s*dx+c*dz):null;
   if(next!==current.current){
     current.current=next;
     setDialogue(next===null?null:{worker:next,joke:visits.current[next]++%3});
   }
 });
 return <>{constructionCrew.map((member,index)=><Worker key={member.job} member={member} index={index} lot={lot} base={base} positions={positions} active={dialogue?.worker===index} joke={dialogue?.worker===index?dialogue.joke:0}/>)}</>;
}
export function MixerDrum({animate}:{animate:boolean}){
 const drum=useRef<Group>(null);
 useFrame((_,delta)=>{if(animate&&drum.current)drum.current.rotation.y+=Math.min(delta,.1)*1.5;});
 return <group position={[0,.95,0]} rotation={[Math.PI/3,0,0]}>
   <group ref={drum}>
     <mesh><cylinderGeometry args={[.48,.35,.78,18]}/><meshStandardMaterial color="#d99931" roughness={.83}/></mesh>
     <mesh position={[0,.4,0]} rotation={[Math.PI/2,0,0]}><torusGeometry args={[.42,.075,8,20]}/><meshStandardMaterial color="#454744"/></mesh>
     <mesh position={[0,.42,0]} rotation={[-Math.PI/2,0,0]}><circleGeometry args={[.36,16]}/><meshStandardMaterial color="#524937"/></mesh>
     {[0,1,2].map(i=><group key={i} rotation={[0,i*Math.PI*2/3,0]}><Block p={[0,.015,.421]} s={[.065,.63,.035]} rot={[-.16,0,0]} color="#a56d25"/><Block p={[0,.438,.16]} s={[.07,.045,.23]} color="#827566"/></group>)}
   </group>
 </group>;
}
