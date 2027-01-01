import {fuelShopCollectibles,fuelShopSource} from "../data/fuelShopCollectibles";
import caveItems from "../data/goldCaveCollectibles.json" with {type:"json"};
import {disposal} from "../data/disposal";
import {PROPS} from "../data/exteriorProps";
import {exteriorItemNames} from "../data/exteriorItemNames";
import {interiorCollectibles} from "../data/interiorCollectibles";
import {residentialPilots,residentialId,residentialSource,residentialPilotEnabled} from "../data/residentialPreview";

// Non-monetary discoveries only. Stable source IDs prevent duplicate claims.
export const INVENTORY_RATE_LIMIT=8;
export const INVENTORY_RATE_WINDOW_SECONDS=60;
export const DUMPSTER_CATALOG=disposal.map((item,index)=>({
  kind:"dumpster" as const,
  key:item.id==="LB-MEDICAL-001"?"first-aid-kit":"dumpster:"+item.id,
  source:"dumpster:"+item.id,buildingId:item.id,
  name:item.label,category:"Salvage",rarity:"Common",model:item.model,index,
  character:item.character,toolSide:item.toolSide,
  enabled:true
}));
type InteriorTarget={roomId:string;character:"larry"|"barry"|"garry";toolSide:-1|1;name:string;model:string;size:readonly [number,number,number]};
const targets:readonly InteriorTarget[]=interiorCollectibles;
export const interiorSource=(roomId:string,index:number)=>"interior:"+roomId+":"+["larry","barry","garry"][index];
export const INTERIOR_CATALOG=targets.map(item=>({
  ...item,kind:"interior" as const,buildingId:item.roomId.split("/")[0],
  key:"interior:"+item.roomId+":"+item.character,
  source:"interior:"+item.roomId+":"+item.character,
  category:"Interior",rarity:"Common",enabled:true
}));
export const exteriorSource=(id:string)=>"exterior:"+id;
export const EXTERIOR_CATALOG=PROPS.map(prop=>({
  kind:"exterior" as const,key:exteriorSource(prop.id),source:exteriorSource(prop.id),buildingId:prop.building,
  name:exteriorItemNames[prop.kind],model:prop.kind,character:prop.character,toolSide:prop.side,
  category:"Exterior",rarity:"Common",enabled:true
}));
export const CAVE_CATALOG=caveItems.map(item=>({
  ...item,kind:"cave" as const,source:item.key,buildingId:item.key,
  character:item.character as "larry"|"barry"|"garry",toolSide:item.toolSide as -1|1,
  category:"Cave",rarity:"Common",enabled:true
}));
// Only the three approved test layouts, with independent stable IDs. Never add
// them to the frozen town or cave challenge membership snapshots.
export const RESIDENTIAL_CATALOG=residentialPilots.flatMap(home=>home.targets.map(target=>({
  ...target,kind:"residential" as const,lot:home.lot,buildingId:residentialId(home.lot),
  key:residentialSource(home.lot,target.character),source:residentialSource(home.lot,target.character),
  category:"Residential",rarity:"Common",enabled:residentialPilotEnabled()
})));
export const FUEL_SHOP_CATALOG=fuelShopCollectibles.map(target=>({
 ...target,kind:"fuelShop" as const,buildingId:target.stationId+"-SHOP",
 key:fuelShopSource(target.stationId,target.character),source:fuelShopSource(target.stationId,target.character),
 category:"Service Station",rarity:"Common",enabled:true
}));
export const INVENTORY_CATALOG=[...DUMPSTER_CATALOG,...INTERIOR_CATALOG,...EXTERIOR_CATALOG,...CAVE_CATALOG,...RESIDENTIAL_CATALOG,...FUEL_SHOP_CATALOG];
export type InventoryDefinition=typeof INVENTORY_CATALOG[number];
export const INVENTORY_TEST_ITEM=DUMPSTER_CATALOG.find(item=>item.buildingId==="LB-MEDICAL-001")!;
export const POINTS_BY_RARITY={Common:10,Uncommon:25,Rare:50,Epic:100,Legendary:250} as const;
export function pointsForRarity(rarity:string):number{
  if(!Object.prototype.hasOwnProperty.call(POINTS_BY_RARITY,rarity))throw new Error("Unknown collectible rarity");
  return POINTS_BY_RARITY[rarity as keyof typeof POINTS_BY_RARITY];
}
export type InventoryEntry={key:string;name:string;category:string;rarity:string;location:string;quantity:number;collectedAt:string;pointsAwarded:number};
export function inventoryItemByKey(key:unknown){return typeof key==="string"?INVENTORY_CATALOG.find(item=>item.key===key):undefined;}
export function inventoryItemBySource(source:unknown){return typeof source==="string"?INVENTORY_CATALOG.find(item=>item.source===source):undefined;}
export type InventoryToolImpact={character:unknown;side:unknown};
export function inventoryToolMatches(item:InventoryDefinition,character:unknown,side:unknown):boolean{
  return item.enabled&&item.character===character&&item.toolSide===side;
}
// A legitimate tool attempt can be incorrect, but must contain a real character and hand.
export function inventoryAttempt(input:unknown){
  if(!input||typeof input!=="object"||Array.isArray(input))return null;
  const payload=input as Record<string,unknown>;
  if(Object.keys(payload).length!==3)return null;
  const item=inventoryItemByKey(payload.itemKey);
  const {character,side}=payload;
  if(!item?.enabled||!(character==="larry"||character==="barry"||character==="garry")||!(side===-1||side===1))return null;
  return {item,character,side};
}
export function validInventoryClaim(input:unknown):InventoryDefinition|null{
  const attempt=inventoryAttempt(input);
  return attempt&&inventoryToolMatches(attempt.item,attempt.character,attempt.side)?attempt.item:null;
}
export function inventoryDiscovery(itemKey:unknown,sourceKey:unknown):InventoryDefinition|undefined{
  const item=inventoryItemBySource(sourceKey);
  if(item&&(item.key===itemKey||(item.key==="first-aid-kit"&&itemKey==="silver-stethoscope")))return item;
}
