"use client";
import {Canvas} from "@react-three/fiber";
import {Salvage} from "@/components/scene/Salvage";
import {disposal} from "@/data/disposal";
import {INVENTORY_TEST_ITEM} from "@/lib/playerInventory";

// Use the exact original model, including its paint, label and geometry.
const index=disposal.findIndex(item=>"dumpster:"+item.id===INVENTORY_TEST_ITEM.source);
const kit=index>=0?{...disposal[index],index}:null;
export default function InventoryItemThumbnail({itemKey,name}:{itemKey:string;name:string}){
  if(itemKey!==INVENTORY_TEST_ITEM.key||!kit)return null;
  return <div role="img" aria-label={name} className="h-24 w-24 shrink-0 overflow-hidden rounded-lg border border-slate-700 bg-slate-800">
    <Canvas orthographic camera={{position:[0.85,1.25,1.2],zoom:112,near:0.1,far:10}} frameloop="demand" dpr={[1,1.5]} gl={{alpha:true,antialias:true}} fallback={<span className="flex h-full items-center justify-center p-2 text-center text-xs text-slate-300">{name}</span>}>
      <ambientLight intensity={1.4}/>
      <directionalLight position={[1,3,2]} intensity={2}/>
      <directionalLight position={[-1,1,-2]} intensity={0.7}/>
      <Salvage item={kit}/>
    </Canvas>
  </div>;
}
