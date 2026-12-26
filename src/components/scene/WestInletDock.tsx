"use client";
import FlightObstacleGroup from "./FlightObstacleGroup";
import { Text } from "@react-three/drei";
import { inletDock as p } from "@/lib/inletDock";
export default function WestInletDock(){
  return <FlightObstacleGroup><group>
    <mesh position={[p.x,.43,(p.startZ+p.endZ)/2]}><boxGeometry args={[p.halfWidth*2,.23,p.endZ-p.startZ]}/><meshStandardMaterial color="#71533a" roughness={1}/></mesh>
    {Array.from({length:45},(_,i)=><mesh key={i} position={[p.x,p.deckY-.055,p.startZ+.3+i*.6]}><boxGeometry args={[p.halfWidth*2,.11,.565]}/><meshStandardMaterial color={["#b29770","#a88a63","#bc9d75"][i%3]} roughness={1}/></mesh>)}
    {Array.from({length:6},(_,i)=>p.startZ+1+i*5).flatMap((z,i)=>[-1,1].map(side=><mesh key={i+":"+side} position={[p.x+side*(p.halfWidth-.25),.32,z]}><cylinderGeometry args={[.15,.17,1.45,8]}/><meshStandardMaterial color="#68503c" roughness={1}/></mesh>))}
    <group position={[p.x,1.65,p.startZ+.4]}>
      {[-1,1].map(side=><mesh key={side} position={[side*1.35,-.60,0]}><boxGeometry args={[.11,1.75,.11]}/><meshStandardMaterial color="#674a35"/></mesh>)}
      <mesh><boxGeometry args={[3.1,.72,.12]}/><meshStandardMaterial color="#304c3a"/></mesh>
      <Text position={[0,0,.071]} fontSize={.20} color="#fff4d7" anchorX="center" anchorY="middle">BLUFF WEST INLET</Text>
    </group>
    {[-1,1].map(side=><mesh key={side} position={[p.x+side*(p.halfWidth-.35),p.deckY+.12,p.endZ-.6]}><boxGeometry args={[.39,.19,.16]}/><meshStandardMaterial color="#404b4b" metalness={.6}/></mesh>)}
  </group></FlightObstacleGroup>;
}
