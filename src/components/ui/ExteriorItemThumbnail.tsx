"use client";
import {Canvas} from "@react-three/fiber";
import {Bounds} from "@react-three/drei";
import {ExteriorPropShape} from "@/components/scene/MainStreetProps";
import type {InventoryDefinition} from "@/lib/playerInventory";
type Definition=Extract<InventoryDefinition,{kind:"exterior"}>;
export default function ExteriorItemThumbnail({definition,name}:{definition:Definition;name:string}){
 return <div role="img" aria-label={name} className="h-24 w-24 shrink-0 overflow-hidden rounded-lg border border-slate-700 bg-slate-800">
   <Canvas camera={{position:[-3,2.1,5],fov:34,near:0.01,far:30}} frameloop="demand" dpr={[1,1.5]} gl={{alpha:true,antialias:true}} fallback={<span className="flex h-full items-center justify-center p-2 text-center text-xs text-slate-300">{name}</span>}>
     <ambientLight intensity={0.85}/><directionalLight position={[-10.81,30,19.58]} intensity={1.2}/>
     <Bounds fit clip observe margin={1.22}><ExteriorPropShape kind={definition.model}/></Bounds>
   </Canvas>
 </div>;
}
