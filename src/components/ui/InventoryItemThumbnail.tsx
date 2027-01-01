"use client";
import dynamic from "next/dynamic";
import {Canvas} from "@react-three/fiber";
import {DumpsterItemModel} from "@/components/scene/Salvage";
import {CaveItemModel} from "@/components/scene/GoldCaveCollectible";
import {disposal} from "@/data/disposal";
import {inventoryItemByKey} from "@/lib/playerInventory";

const FuelShopItemThumbnail=dynamic(()=>import("./FuelShopItemThumbnail"),{ssr:false});
const ExteriorItemThumbnail=dynamic(()=>import("./ExteriorItemThumbnail"),{ssr:false});
const InteriorItemThumbnail=dynamic(()=>import("./InteriorItemThumbnail"),{ssr:false});

// Use the exact original model, including its paint, label and geometry.
export default function InventoryItemThumbnail({itemKey,name}:{itemKey:string;name:string}){
  const definition=inventoryItemByKey(itemKey);
  if(!definition)return null;
  if(definition.kind==="fuelShop")return <FuelShopItemThumbnail definition={definition} name={name}/>;
  if(definition.kind==="interior"||definition.kind==="residential")return <InteriorItemThumbnail definition={definition} name={name}/>;
  if(definition.kind==="exterior")return <ExteriorItemThumbnail definition={definition} name={name}/>;
  if(definition.kind==="cave")return <div role="img" aria-label={name} className="h-24 w-24 shrink-0 overflow-hidden rounded-lg border border-slate-700 bg-slate-800">
    <Canvas camera={{position:[.9,.85,1.35],fov:40,near:.1,far:10}} frameloop="demand" dpr={[1,1.5]} gl={{alpha:true,antialias:true}}>
      <ambientLight intensity={1.2}/><directionalLight position={[3,5,4]} intensity={2}/><group position={[0,-.28,0]}><CaveItemModel model={definition.model}/></group>
    </Canvas>
  </div>;
  const item={...disposal[definition.index],index:definition.index};
  return <div role="img" aria-label={name} className="h-24 w-24 shrink-0 overflow-hidden rounded-lg border border-slate-700 bg-slate-800">
    <Canvas camera={{position:[-0.42,0.50,1.12],fov:item.model==="case"?29:40,near:0.1,far:10}} frameloop="demand" dpr={[1,1.5]} gl={{alpha:true,antialias:true}} fallback={<span className="flex h-full items-center justify-center p-2 text-center text-xs text-slate-300">{name}</span>}>
      {/* Match the town daylight and front-facing view from inside the dumpster. */}
      <ambientLight intensity={0.8}/>
      <directionalLight position={[-10.81,30,19.58]} intensity={1}/>
      {/* Salvage uses a -0.78 rad placement rotation in the world; cancel it for this front view. */}
      <group rotation={[0,item.model==="clip"?0.46:0.78,0]}><DumpsterItemModel item={item}/></group>
    </Canvas>
  </div>;
}
