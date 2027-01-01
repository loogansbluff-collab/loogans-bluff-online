"use client";
import {useRef,useState} from "react";
import {useFrame} from "@react-three/fiber";
import {MathUtils,type Group} from "three";
import {residentialDoor} from "@/lib/residentialDoors";
import {nextResidentialJoke} from "@/data/residentialHumour";
import {useGameStore} from "@/state/gameStore";
import DoorwayMessage from "./DoorwayMessage";

// Same visual vocabulary as AutomaticDoor, with a rotated rural approach.
export default function ResidentialEntranceDoor({lot,color,width=.95}:{lot:number;color:string;width?:number}){
 const d=residentialDoor(lot)!;
 const hinge=useRef<Group>(null),wasOpen=useRef(false);
 const [lines,setLines]=useState<readonly string[]>([]);
 const height=2.05;
 useFrame((_,delta)=>{
   const s=useGameStore.getState(),p=d.local(s.playerPosition[0],s.playerPosition[2]);
   const open=s.mode==="street"&&Date.now()>=s.businessEntryLockUntil&&Math.abs(p.x-d.x)<width/2+.7&&p.z>=d.z&&p.z-d.z<2.8;
   if(open&&!wasOpen.current)setLines(nextResidentialJoke(lot,"entrance"));
   wasOpen.current=open;
   if(hinge.current)hinge.current.rotation.y=MathUtils.damp(hinge.current.rotation.y,open?-Math.PI*.48:0,10,delta);
 });
 return <group position={[d.x,.095,d.z]}>
   <mesh position={[0,height/2,.012]}><boxGeometry args={[width,height,.025]}/><meshBasicMaterial color="#080e1b" toneMapped={false}/></mesh>
   {lines.length>0&&<DoorwayMessage kind="entrance" customLines={lines} position={[0,height*.64,.03]} rotation={[0,0,0]} width={width*.89}/>}
   <group ref={hinge} position={[-width/2,height/2,.095]}>
     <mesh position={[width/2,0,0]}><boxGeometry args={[width,height,.10]}/><meshStandardMaterial color={color}/></mesh>
     <mesh position={[width/2,.52,.065]}><boxGeometry args={[width*.57,.48,.025]}/><meshStandardMaterial color="#657d81"/></mesh>
     <mesh position={[width*.83,-.03,.08]}><sphereGeometry args={[.045,10,10]}/><meshStandardMaterial color="#d6b36a"/></mesh>
   </group>
 </group>;
}
