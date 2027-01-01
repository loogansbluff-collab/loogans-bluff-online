"use client";
import {Canvas} from "@react-three/fiber";
import FuelShopItemModel from "@/components/interior/FuelShopItemModel";
import type {InventoryDefinition} from "@/lib/playerInventory";
type Definition=Extract<InventoryDefinition,{kind:"fuelShop"}>;
export default function FuelShopItemThumbnail({definition,name}:{definition:Definition;name:string}){
 const scale=.65/Math.max(...definition.size);
 return <div role="img" aria-label={name} className="h-24 w-24 shrink-0 overflow-hidden rounded-lg border border-slate-700 bg-slate-800">
   <Canvas camera={{position:[-.54,.63,1.45],fov:34,near:.1,far:10}} frameloop="demand" dpr={[1,1.5]} gl={{alpha:true,antialias:true}}>
    <ambientLight intensity={.85}/><directionalLight position={[-10.81,30,19.58]} intensity={1.2}/>
    <group scale={scale}><group position={[0,-definition.size[1]/2,0]}><FuelShopItemModel kind={definition.model}/></group></group>
   </Canvas>
 </div>;
}
