// Non-monetary pilot collectible. Never connected to the token economy.
export const INVENTORY_TEST_ITEM={
  key:"first-aid-kit",source:"dumpster:LB-MEDICAL-001",
  name:"First-aid kit",category:"Salvage",rarity:"Common",
  location:"Medical clinic dumpster"
} as const;
export type InventoryEntry={key:string;name:string;category:string;rarity:string;location:string;quantity:number;collectedAt:string};
export function validInventoryClaim(input:unknown):boolean{
  if(!input||typeof input!=="object"||Array.isArray(input))return false;
  const payload=input as Record<string,unknown>;
  return Object.keys(payload).length===1&&payload.itemKey===INVENTORY_TEST_ITEM.key;
}

// Existing test discoveries retain their original row and timestamp.
export function isInventoryTestDiscovery(itemKey:unknown,sourceKey:unknown):boolean{
  return sourceKey===INVENTORY_TEST_ITEM.source&&(itemKey===INVENTORY_TEST_ITEM.key||itemKey==="silver-stethoscope");
}
