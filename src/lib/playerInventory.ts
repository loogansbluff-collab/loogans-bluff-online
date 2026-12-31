// Non-monetary pilot collectible. Never connected to the token economy.
export const INVENTORY_TEST_ITEM={
  key:"silver-stethoscope",source:"dumpster:LB-MEDICAL-001",
  name:"Silver stethoscope",category:"Salvage",rarity:"Common",
  location:"Medical clinic dumpster"
} as const;
export type InventoryEntry={key:string;name:string;category:string;rarity:string;location:string;quantity:number;collectedAt:string};
export function validInventoryClaim(input:unknown):boolean{
  if(!input||typeof input!=="object"||Array.isArray(input))return false;
  const payload=input as Record<string,unknown>;
  return Object.keys(payload).length===1&&payload.itemKey===INVENTORY_TEST_ITEM.key;
}
