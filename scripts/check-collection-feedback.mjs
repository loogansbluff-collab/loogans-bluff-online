import assert from "node:assert/strict";
import {registerHooks} from "node:module";
import {pathToFileURL} from "node:url";
import {resolve} from "node:path";
const hooks=registerHooks({resolve(specifier,context,next){
  if(specifier==="@/lib/looganBucks")return next(pathToFileURL(resolve("src/lib/looganBucks.ts")).href,context);
  if(specifier==="@/lib/playerInventory")return next(pathToFileURL(resolve("src/lib/playerInventory.ts")).href,context);
  if(specifier==="@/lib/compass")return {url:"data:text/javascript,export const normalizeHeading=x=>x",shortCircuit:true};
  if(["../data/disposal","../data/interiorCollectibles","../data/exteriorProps","../data/exteriorItemNames","../data/residentialPreview","../data/fuelShopCollectibles"].includes(specifier)&&context.parentURL?.endsWith("/playerInventory.ts"))return next(specifier+".ts",context);
  return next(specifier,context);
}});
const {useGameStore:store}=await import("../src/state/gameStore.ts");
const {DUMPSTER_CATALOG,INTERIOR_CATALOG,EXTERIOR_CATALOG,CAVE_CATALOG,RESIDENTIAL_CATALOG,FUEL_SHOP_CATALOG}=await import("../src/lib/playerInventory.ts");
const realFetch=globalThis.fetch;
let reply,requests=0;
globalThis.fetch=async()=>{requests++;return Response.json(reply.body,{status:reply.status});};
const settle=async()=>{for(let i=0;i<20&&store.getState().inventoryBusy;i++)await new Promise(r=>setTimeout(r,0));assert.equal(store.getState().inventoryBusy,false)};
try{
 const pilot=RESIDENTIAL_CATALOG[0];
 store.setState({inventoryStatus:"ready",residentialTestEnabled:false,inventoryClaimed:[],inventoryBusy:false,testCharacter:pilot.character});
 store.getState().requestCollection(pilot.source,{character:pilot.character,side:pilot.toolSide});
 assert.equal(requests,0,"pilot access must be granted by authenticated inventory response");
 for(const item of [DUMPSTER_CATALOG[0],INTERIOR_CATALOG[0],EXTERIOR_CATALOG[0],CAVE_CATALOG[0],...RESIDENTIAL_CATALOG,...FUEL_SHOP_CATALOG]){
   store.setState({inventoryStatus:"ready",residentialTestEnabled:true,inventoryClaimed:[],inventoryBusy:false,testCharacter:item.character,guestCollectionNoticeUntil:Date.now()+4500,collectionNotice:"Previous message"});
   reply={status:400,body:{code:"WRONG_TOOL"}};
   store.getState().requestCollection(item.source,{character:item.character,side:-item.toolSide});await settle();
   assert.equal(store.getState().guestCollectionNoticeUntil,0,"incorrect tool only shakes; no popup");
   assert.deepEqual(store.getState().inventoryClaimed,[]);
   const wrongCharacter=item.character==="larry"?"barry":"larry";
   store.setState({testCharacter:wrongCharacter});
   store.getState().requestCollection(item.source,{character:wrongCharacter,side:item.toolSide});await settle();
   assert.equal(store.getState().guestCollectionNoticeUntil,0);
   store.setState({testCharacter:item.character});
   reply={status:200,body:{collected:true,pointsAwarded:10,items:[{key:item.key}],badges:[{name:"Dumpster Diving"}]}};
   store.getState().requestCollection(item.source,{character:item.character,side:item.toolSide});await settle();
   assert.ok(store.getState().collectionNotice.startsWith("Collected: "));
   assert.ok(store.getState().collectionNotice.includes("+$10.00 Loogan Bucks"));
   assert.ok(store.getState().collectionNotice.includes("Badge unlocked: Dumpster Diving"));
   assert.ok(store.getState().guestCollectionNoticeUntil>Date.now());
   const priorRequests=requests;
   store.getState().requestCollection(item.source,{character:item.character,side:-item.toolSide});
   assert.ok(store.getState().collectionNotice.startsWith("Already collected: "));
   assert.equal(requests,priorRequests);
   assert.ok(!store.getState().collectionNotice.includes("Loogan Bucks"));
   store.setState({inventoryClaimed:[],guestCollectionNoticeUntil:0});
   reply={status:200,body:{collected:false,pointsAwarded:0,items:[{key:item.key}]}};
   store.getState().requestCollection(item.source,{character:item.character,side:-item.toolSide});await settle();
   assert.ok(store.getState().collectionNotice.startsWith("Already collected: "));
   assert.ok(!store.getState().collectionNotice.includes("Loogan Bucks"));
   store.setState({inventoryClaimed:[]});
   reply={status:503,body:{error:"unavailable"}};
   store.getState().requestCollection(item.source,{character:item.character,side:item.toolSide});await settle();
   assert.ok(store.getState().collectionNotice.startsWith("Could not save"));
 }
}finally{globalThis.fetch=realFetch;hooks.deregister();}
console.log("PASS: silent wrong tool/character, success, duplicate including stale inventory, and real error feedback for dumpsters, interiors, exteriors, caves and all nine residential items.");
