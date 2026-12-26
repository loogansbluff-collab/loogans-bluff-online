"use client";
import { Text } from "@react-three/drei";
import { useWorldFrame } from "@/lib/useWorldFrame";
import { useRef } from "react";
import { Group,MathUtils } from "three";
import { HOSPITAL_X,HOSPITAL_Z,HOSPITAL_FLOOR_Y,HOSPITAL_ROOF_Y,HOSPITAL_ELEVATOR_X,HOSPITAL_ELEVATOR_FRONT,HOSPITAL_ROOF_LIFT,hospitalWalls,hospitalDesk } from "@/lib/hospitalInterior";
type V=[number,number,number];
function Box({p,s,c,glow=false}:{p:V;s:V;c:string;glow?:boolean}){
 return <mesh position={p}><boxGeometry args={s}/><meshStandardMaterial color={c} roughness={.73} emissive={glow?c:"#000000"} emissiveIntensity={glow?.48:0}/></mesh>;
}
function Label({p,w,lines,color="#164b61",ink="#eff8f7",font=.20,rotation=0}:{p:V;w:number;lines:string[];color?:string;ink?:string;font?:number;rotation?:number}){
 const fittedFont=Math.min(font,(w-.24)/Math.max(1,...lines.map(l=>l.length*.69)));
 return <group position={p} rotation={[0,rotation,0]}><Box p={[0,0,0]} s={[w,lines.length*font*1.35+.15,.065]} c={color}/>
 {lines.map((l,i)=><Text key={i} position={[0,((lines.length-1)/2-i)*font*1.35,.041]} fontSize={fittedFont} maxWidth={w-.15} whiteSpace="nowrap" textAlign="center" anchorX="center" anchorY="middle" color={ink}>{l}</Text>)}</group>;
}
// Independent sliding door panels, with no opaque slab behind the opening.
function SlidingDoor({p,w,h,glass=false,roof=false,rotation=0,locked=false}:{p:V;w:number;h:number;glass?:boolean;roof?:boolean;rotation?:number;locked?:boolean}){
 const left=useRef<Group>(null),right=useRef<Group>(null),root=useRef<Group>(null),open=useRef(0);
 useWorldFrame(({camera},dt)=>{
  if(!root.current||!left.current||!right.current)return;
  const pos=root.current.getWorldPosition(root.current.position.clone());
  const level=roof?camera.position.y>12:camera.position.y<5.5;
  const near=level&&Math.hypot(camera.position.x-pos.x,camera.position.z-pos.z)<(glass?5.6:3.5);
  open.current=MathUtils.damp(open.current,!locked&&near?1:0,14,dt);
  left.current.position.x=-w/4-open.current*w/2;
  right.current.position.x=w/4+open.current*w/2;
 });
 return <group ref={root} position={p} rotation={[0,rotation,0]}>
  <Box p={[0,h+.10,0]} s={[w+.28,.20,.26]} c="#809297"/>
  {[-1,1].map((side,i)=><group key={side} ref={i?right:left} position={[side*w/4,0,0]}>
   <Box p={[0,.10,0]} s={[w/2-.03,.20,.10]} c="#789399"/>
   <Box p={[0,h-.075,0]} s={[w/2-.03,.15,.10]} c="#789399"/>
   {[-1,1].map(edge=><Box key={edge} p={[edge*(w/4-.065),h/2,0]} s={[.10,h,.11]} c="#789399"/>)}
   <mesh position={[0,h/2,0]}><boxGeometry args={[w/2-.16,h-.27,.07]}/><meshStandardMaterial color={glass?"#8bc3d3":"#a4b5bc"} transparent={glass} opacity={glass?.24:1} roughness={glass?.15:.42} depthWrite={!glass}/></mesh>
   {!glass&&<Box p={[0,h*.73,.055]} s={[w/2-.30,.40,.035]} c="#314c5a"/>}
   <Box p={[0,h*.42,.08]} s={[w/2-.20,.07,.07]} c="#d3e4e4"/>
  </group>)}
 </group>;
}
function Receptionist(){
 const body=useRef<Group>(null),torso=useRef<Group>(null),legL=useRef<Group>(null),legR=useRef<Group>(null),armL=useRef<Group>(null),armR=useRef<Group>(null);
 useWorldFrame(({clock,camera})=>{
  if(!body.current||!torso.current||!legL.current||!legR.current||!armL.current||!armR.current)return;
  if(Math.hypot(camera.position.x-HOSPITAL_X,camera.position.z-HOSPITAL_Z)>95)return;
  const t=clock.getElapsedTime(),phase=t%14;
  const walking=phase<4||phase>=7&&phase<11;
  const offset=phase<4?-1.55+3.1*phase/4:phase<7?1.55:phase<11?1.55-3.1*(phase-7)/4:-1.55;
  body.current.position.x=hospitalDesk.x+offset;
  body.current.rotation.y=walking?(phase<4?Math.PI/2:-Math.PI/2):0;
  const swing=walking?Math.sin(t*9)*.48:0;
  legL.current.rotation.x=swing;legR.current.rotation.x=-swing;armL.current.rotation.x=-swing;armR.current.rotation.x=swing;
  torso.current.rotation.x=walking?0:Math.sin(Math.PI*Math.min(1,(phase<7?(phase-4)/3:(phase-11)/3)))*.37;
 });
 const skin="#e0b08b",uniform="#34838c",pants="#273b45";
 return <group ref={body} position={[hospitalDesk.x,HOSPITAL_FLOOR_Y,3.02]}>
  {[-1,1].map((s,i)=><group ref={i?legR:legL} key={s} position={[s*.11,.76,0]}><Box p={[0,-.31,0]} s={[.16,.62,.17]} c={pants}/><Box p={[0,-.68,.065]} s={[.19,.15,.28]} c="#26313a"/></group>)}
  <group ref={torso} position={[0,.77,0]}>
   <Box p={[0,.30,0]} s={[.43,.60,.26]} c={uniform}/>
   <Box p={[.12,.47,.143]} s={[.13,.08,.025]} c="#f4f7e8"/>
   {[-1,1].map((s,i)=><group ref={i?armR:armL} key={s} position={[s*.26,.50,0]}><Box p={[0,-.16,0]} s={[.15,.36,.15]} c={uniform}/><Box p={[0,-.38,0]} s={[.13,.14,.14]} c={skin}/></group>)}
   <mesh position={[0,.79,.015]}><sphereGeometry args={[.155,12,8]}/><meshStandardMaterial color={skin}/></mesh>
   <mesh position={[0,.88,-.025]} scale={[1,.62,1]}><sphereGeometry args={[.164,12,8]}/><meshStandardMaterial color="#4a342c"/></mesh>
   {[-1,1].map(s=><mesh key={s} position={[s*.058,.803,.156]}><sphereGeometry args={[.018,8,6]}/><meshStandardMaterial color="#252c2d"/></mesh>)}
  </group>
 </group>;
}
export function HospitalGroundInterior(){
 return <group position={[HOSPITAL_X,0,HOSPITAL_Z]}>
  <Box p={[0,.04,0]} s={[31.7,.08,17.7]} c="#d6dedc"/>
  <Box p={[0,4.03,0]} s={[31.9,.14,17.9]} c="#e8ece8"/>
  {hospitalWalls.map((w,i)=><group key={i}>
   <Box p={[w.x,2.06,w.z]} s={[w.w,3.96,w.d]} c="#dce6e4"/>
   <Box p={[w.x,.48,w.z]} s={[w.w+.015,.79,w.d+.015]} c="#9cb5bb"/>
  </group>)}
  {/* Main tiled aisle and branching corridor wayfinding strips. */}
  <Box p={[0,.086,1.7]} s={[4.9,.012,13.6]} c="#adc7ca"/>
  <Box p={[0,.091,-.1]} s={[30.7,.012,3.25]} c="#adc7ca"/>
  {[-8,-4,0,4,8].map(z=><Box key={z} p={[0,.102,z]} s={[4.9,.012,.025]} c="#7e9da4"/>)}
  {[-12,-8,-4,4,8,12].map(x=><Box key={x} p={[x,.104,-.1]} s={[.025,.012,3.25]} c="#7e9da4"/>)}
  {[5.8,2.6,-.4,-3.8,-7.2].map(z=><Box key={z} p={[0,3.90,z]} s={[2.5,.10,.40]} c="#effbf7" glow/>)}
  {[-11,-6,6,11].map(x=><Box key={x} p={[x,3.90,-.1]} s={[.40,.10,2.1]} c="#effbf7" glow/>)}
  <SlidingDoor p={[0,HOSPITAL_FLOOR_Y,9.05]} w={5.9} h={3.60} glass/>
  {[-1,1].map(s=><Box key={s} p={[s*1.85,3.67,1.87]} s={[.075,.55,.075]} c="#81969b"/>)}
  <Label p={[0,3.25,1.87]} w={5.1} lines={["← PATIENT SERVICES   |   DIAGNOSTICS →"]} font={.225} rotation={0}/>
  {[-1,1].map(s=><Box key={s} p={[s*1.85,3.67,-2.76]} s={[.075,.55,.075]} c="#81969b"/>)}
  <Label p={[0,3.28,-2.76]} w={5.2} lines={["ELEVATORS"]} font={.31}/>
  <Label p={[HOSPITAL_ELEVATOR_X,3.25,HOSPITAL_ELEVATOR_FRONT+.46]} w={2.85} color="#a72f33" lines={["EMERGENCY AIR","AMBULANCE • ROOFTOP"]} font={.18}/>
  <Label p={[3.0,3.25,HOSPITAL_ELEVATOR_FRONT+.46]} w={2.9} lines={["BASEMENT • MORGUE","No appointment necessary."]} font={.18}/>
  <SlidingDoor p={[HOSPITAL_ELEVATOR_X,HOSPITAL_FLOOR_Y,HOSPITAL_ELEVATOR_FRONT+.03]} w={2.27} h={2.48}/>
  <SlidingDoor p={[3,HOSPITAL_FLOOR_Y,HOSPITAL_ELEVATOR_FRONT+.24]} w={2.27} h={2.48} locked/>
  <Label p={[3,1.16,HOSPITAL_ELEVATOR_FRONT+.38]} w={1.48} lines={["NOT IN SERVICE"]} color="#49565c" font={.15}/>
  <Box p={[hospitalDesk.x,.63,hospitalDesk.z]} s={[hospitalDesk.w,1.10,hospitalDesk.d]} c="#819ca4"/>
  <Box p={[hospitalDesk.x,1.24,hospitalDesk.z]} s={[hospitalDesk.w+.18,.13,hospitalDesk.d+.16]} c="#dfe7e4"/>
  <Label p={[hospitalDesk.x,.83,hospitalDesk.z+.59]} w={4.35} lines={["RECEPTION • VISITOR INFORMATION"]} font={.23}/>
  <Label p={[hospitalDesk.x,2.52,2.13]} w={4.8} lines={["BLUFF GENERAL HOSPITAL","Please have your next of kin ready."]} font={.20}/>
  {[-1,1].map(s=><Box key={s} p={[hospitalDesk.x+s*2.44,.64,3.01]} s={[.25,1.1,1.65]} c="#819ca4"/>)}
  <Box p={[hospitalDesk.x+1.15,1.51,3.95]} s={[.55,.41,.12]} c="#30434c"/>
  <Box p={[hospitalDesk.x+1.15,1.30,3.95]} s={[.16,.11,.16]} c="#30434c"/>
  <Box p={[hospitalDesk.x-1.05,1.33,4.02]} s={[.35,.055,.31]} c="#f5f4dc"/>
  <Receptionist/>
  {/* Waiting seats stay outside the central walking aisle. */}
  {[-11.6,-10.5,-9.4].map(x=><group key={x}><Box p={[x,.52,5.75]} s={[.83,.15,.60]} c="#43818d"/><Box p={[x,.88,5.46]} s={[.83,.65,.12]} c="#43818d"/>{[-1,1].map(s=><Box key={s} p={[x+s*.25,.26,5.75]} s={[.10,.50,.12]} c="#6d7d81"/>)}</group>)}
 </group>;
}
export function HospitalRoofAccess(){
 const e=HOSPITAL_ROOF_LIFT;
 return <>
 <group position={[e.x,HOSPITAL_ROOF_Y,e.z]}>
  <Box p={[-1.04,1.75,0]} s={[.20,3.50,3.05]} c="#a1aaa9"/>
  {[-1,1].map(s=><Box key={s} p={[0,1.75,s*1.43]} s={[2.20,3.50,.19]} c="#a1aaa9"/>)}
  <Box p={[0,3.51,0]} s={[2.28,.12,3.12]} c="#58666b"/>
  <Box p={[0,.045,0]} s={[2.18,.09,3.05]} c="#bac8c9"/>
  <SlidingDoor p={[1.11,0,0]} w={2.27} h={2.48} rotation={Math.PI/2} roof/>
  <group position={[1.20,2.92,0]} rotation={[0,Math.PI/2,0]}><Label p={[0,0,0]} w={2.85} lines={["EMERGENCY ELEVATOR","RETURN TO GROUND FLOOR"]} color="#a72f33" font={.18}/></group>
 </group>
 <group position={[HOSPITAL_X,HOSPITAL_ROOF_Y,HOSPITAL_Z]}>
  {[-1,1].map(s=><group key={s}>
   {[.57,1.12].map(y=><group key={y}><Box p={[0,y,s*8.84]} s={[31.7,.085,.085]} c="#b6c7ca"/><Box p={[s*15.84,y,0]} s={[.085,.085,17.68]} c="#b6c7ca"/></group>)}
   {Array.from({length:12},(_,i)=><Box key={i} p={[-15.84+i*31.68/11,.59,s*8.84]} s={[.09,1.18,.09]} c="#8a9b9d"/>)}
   {Array.from({length:8},(_,i)=><Box key={i} p={[s*15.84,.59,-8.84+i*17.68/7]} s={[.09,1.18,.09]} c="#8a9b9d"/>)}
  </group>)}
 </group>
 </>;
}
