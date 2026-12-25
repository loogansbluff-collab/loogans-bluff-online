"use client";
import { Text } from "@react-three/drei";
import { useEffect,useMemo } from "react";
import { makeRotorcraft } from "@/components/scene/WestAirport";
import { hospitalAirAmbulance as aircraft,hospitalRoofPad } from "@/lib/northFacilities";

// This is an original static medical variant of Bluff's existing aircraft.
// It intentionally does not register as a gyrocopter or a landable pad.
const paint={body:"#c3212b",glass:"#111b25",dark:"#252a2e",metal:"#b3b9bb",white:"#f4f1e7",accent:"#e4a52c",rubber:"#1c2225",red:"#e34437",green:"#23a458"};
export default function HospitalAirAmbulance(){
  const parts=useMemo(()=>makeRotorcraft("helicopter",true),[]);
  useEffect(()=>()=>parts.forEach(p=>p.geometry.dispose()),[parts]);
  return <>
    {/* Independent parking bay, not marked with a landing H. */}
    <group position={[aircraft.x,hospitalRoofPad.y+.018,aircraft.z-1.1]}>
      {[-1,1].flatMap(side=>[-1,1].map(end=><group key={side+":"+end} position={[side*3.05,0,end*5.5]}>
        <mesh position={[-side*.65,0,0]} rotation={[-Math.PI/2,0,0]}><planeGeometry args={[1.4,.10]}/><meshBasicMaterial color="#e9c54b"/></mesh>
        <mesh position={[0,0,-end*.65]} rotation={[-Math.PI/2,0,0]}><planeGeometry args={[.10,1.4]}/><meshBasicMaterial color="#e9c54b"/></mesh>
      </group>))}
    </group>
    <group name={aircraft.id} position={[aircraft.x,aircraft.y,aircraft.z]} scale={aircraft.scale}>
      {parts.map(({paint:finish,geometry})=><mesh key={finish} geometry={geometry}>
        <meshStandardMaterial color={paint[finish]} roughness={finish==="glass"?.18:finish==="body"?.34:finish==="metal"?.35:.72} metalness={finish==="metal"?.52:finish==="body"?.18:finish==="glass"?.12:0}/>
      </mesh>)}
      {[-1,1].map(side=><group key={side}>
        <Text position={[side*1.155,1.40,.02]} rotation={[0,side*Math.PI/2,0]} color="#fff6ec" fontSize={.23} maxWidth={2.85} whiteSpace="nowrap" anchorX="center" anchorY="middle" outlineWidth={.006} outlineColor="#9a1720">BLUFF AIR AMBULANCE</Text>
        <Text position={[side*.37,2.19,-3.3]} rotation={[0,side*Math.PI/2,0]} color="#fff6ec" fontSize={.21} anchorX="center" anchorY="middle">BAA-01</Text>
      </group>)}
    </group>
  </>;
}
