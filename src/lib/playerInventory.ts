import {disposal} from "../data/disposal";

// Non-monetary discoveries only. Stable source IDs prevent duplicate claims.
export const INVENTORY_RATE_LIMIT=8;
export const INVENTORY_RATE_WINDOW_SECONDS=60;
export const DUMPSTER_CATALOG=disposal.map((item,index)=>({
  key:item.id==="LB-MEDICAL-001"?"first-aid-kit":"dumpster:"+item.id,
  source:"dumpster:"+item.id,buildingId:item.id,
  name:item.label,category:"Salvage",rarity:"Common",model:item.model,index,
  enabled:true
}));
export type InventoryDefinition=typeof DUMPSTER_CATALOG[number];
export const INVENTORY_TEST_ITEM=DUMPSTER_CATALOG.find(item=>item.buildingId==="LB-MEDICAL-001")!;
export type InventoryEntry={key:string;name:string;category:string;rarity:string;location:string;quantity:number;collectedAt:string};
export function inventoryItemByKey(key:unknown){return typeof key==="string"?DUMPSTER_CATALOG.find(item=>item.key===key):undefined;}
export function inventoryItemBySource(source:unknown){return typeof source==="string"?DUMPSTER_CATALOG.find(item=>item.source===source):undefined;}
export function validInventoryClaim(input:unknown):InventoryDefinition|null{
  if(!input||typeof input!=="object"||Array.isArray(input))return null;
  const payload=input as Record<string,unknown>;
  if(Object.keys(payload).length!==1)return null;
  const item=inventoryItemByKey(payload.itemKey);
  return item?.enabled?item:null;
}
export function inventoryDiscovery(itemKey:unknown,sourceKey:unknown):InventoryDefinition|undefined{
  const item=inventoryItemBySource(sourceKey);
  if(item&&(item.key===itemKey||(item.key==="first-aid-kit"&&itemKey==="silver-stethoscope")))return item;
}
