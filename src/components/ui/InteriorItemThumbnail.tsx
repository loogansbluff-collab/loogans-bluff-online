"use client";
import {Canvas} from "@react-three/fiber";
import {useMemo} from "react";
import MainStreetProp from "@/components/interior/MainStreetProp";
import {item} from "@/components/interior/mainStreetItems";
import type {InventoryDefinition} from "@/lib/playerInventory";
type Definition=Extract<InventoryDefinition,{kind:"interior"|"residential"}>;
export default function InteriorItemThumbnail({definition,name}:{definition:Definition;name:string}){
 const [w,h,d]=definition.size;
 const scale=0.65/Math.max(w,h,d);
 // Reuse the exact visible prop, at the scale needed to fit the inventory tile.
 const prop=useMemo(()=>item(definition.model,name,"",definition.toolSide===-1?"Q":"G",[0,-h/2,0],[w,h,d]),[definition,name,w,h,d]);
 return <div role="img" aria-label={name} className="h-24 w-24 shrink-0 overflow-hidden rounded-lg border border-slate-700 bg-slate-800">
   <Canvas camera={{position:[-0.54,0.63,1.45],fov:34,near:0.1,far:10}} frameloop="demand" dpr={[1,1.5]} gl={{alpha:true,antialias:true}} fallback={<span className="flex h-full items-center justify-center p-2 text-center text-xs text-slate-300">{name}</span>}>
     <ambientLight intensity={0.85}/>
     <directionalLight position={[-10.81,30,19.58]} intensity={1.2}/>
     <group scale={scale}><MainStreetProp item={prop} active={false} searched={false}/></group>
   </Canvas>
 </div>;
}
