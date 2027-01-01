"use client";
import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { Group,MeshStandardMaterial,type BufferGeometry } from "three";
import { wildlifeTraits } from "@/lib/wildlife";
import { mooseBody,mooseHead,mooseEar,mooseFrontLeg,mooseRearLeg,mooseAntler,mooseGait,MOOSE_ANTLER } from "@/lib/mooseGeometry";
type Part={color:string;geometry:BufferGeometry};
type Motion={speed:number;time:number;alert:boolean;bumpLower?:number;bumpLunge?:number};
const materials=new Map<string,MeshStandardMaterial>();
function material(color:string){
 let m=materials.get(color);if(!m){m=new MeshStandardMaterial({color,roughness:.91});materials.set(color,m);}return m;
}
function parts(items:Part[]){
 return items.map(({geometry,color})=><mesh key={color} geometry={geometry} material={material(color)}/>);
}
export default function MooseModel({motion,pup=false}:{motion:React.RefObject<Motion>;pup?:boolean}){
 const root=useRef<Group>(null),head=useRef<Group>(null),hips=useRef<(Group|null)[]>([]),knees=useRef<(Group|null)[]>([]),ears=useRef<(Group|null)[]>([]);
 useFrame(()=>{
  if(!root.current||root.current.parent?.parent?.visible===false)return;
  const {time,speed,alert,bumpLower=0,bumpLunge=0}=motion.current,stride=Math.min(1,speed/1.6);
  if(root.current){root.current.position.y=Math.sin(time*11.6)*.012*stride;root.current.position.z=-.38*bumpLunge;root.current.rotation.x=-.10*bumpLower;}
  for(let i=0;i<4;i++){
   const {hip,knee}=mooseGait(time,speed,i);
   if(hips.current[i])hips.current[i]!.rotation.x=hip;
   if(knees.current[i])knees.current[i]!.rotation.x=-knee;
  }
  if(head.current){head.current.rotation.x=(alert?-.08:0)-.43*bumpLower+Math.sin(time*5.8)*.035*stride;head.current.rotation.y=Math.sin(time*.75)*.035;}
  for(let i=0;i<2;i++)if(ears.current[i])ears.current[i]!.rotation.y=(i===0?-1:1)*Math.sin(time*1.35+i)*.08;
 });
 return <group scale={wildlifeTraits.moose.size*(pup?.46:1)} dispose={null}>
  <group ref={root}>
   {parts(mooseBody)}
   <group position={[0,1.49,-.73]} ref={head}>
    {parts(mooseHead)}
    {[-1,1].map((side,i)=><group key={side} position={[side*.153,.225,.042]}>
     <group rotation={[.04,0,-side*.96]}><group ref={g=>{ears.current[i]=g}}>{parts(mooseEar)}</group></group>
     {!pup&&<group position={[side*.13,.067,-.045]} scale={[side,1,1]}><mesh geometry={mooseAntler} material={material(MOOSE_ANTLER)}/></group>}
    </group>)}
   </group>
   {[-1,1].flatMap((side,i)=>[true,false].map((front,j)=>{
    const index=i*2+j,leg=front?mooseFrontLeg:mooseRearLeg;
    return <group key={index} position={[side*(front?.215:.205),.90,front?-.42:.51]} ref={g=>{hips.current[index]=g;}}>
     {parts(leg.top)}
     <group ref={g=>{knees.current[index]=g;}} position={[0,-leg.upperLength,leg.jointZ]}>{parts(leg.bottom)}</group>
    </group>;
   }))}
  </group>
 </group>;
}

