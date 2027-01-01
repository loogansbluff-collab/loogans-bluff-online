import assert from "node:assert/strict";
import {registerHooks} from "node:module";
import {pathToFileURL} from "node:url";
import {resolve} from "node:path";
import {readFileSync} from "node:fs";

const hooks=registerHooks({resolve(specifier,context,next){
  if(specifier==="@/lib/playerSignupPolicy")return next(pathToFileURL(resolve("src/lib/playerSignupPolicy.ts")).href,context);
  if(specifier==="@/lib/playerInventory")return next(pathToFileURL(resolve("src/lib/playerInventory.ts")).href,context);
  if(specifier==="@/lib/playerAuth")return {url:"data:text/javascript,export const currentActivatedPlayerId=async()=>globalThis.pointsTestPlayer",shortCircuit:true};
  if(specifier==="@/lib/playerDatabase")return {url:"data:text/javascript,export const getPlayerInventory=(id)=>globalThis.pointsTestRead(id);export const collectInventoryItem=(id,key)=>globalThis.pointsTestCollect(id,key);export const getNewChallengeBadges=async()=>[{name:'Dumpster Diving'}]",shortCircuit:true};
  if(["../data/disposal","../data/interiorCollectibles","../data/exteriorProps","../data/exteriorItemNames"].includes(specifier)&&context.parentURL?.endsWith("/playerInventory.ts"))return next(specifier+".ts",context);
  return next(specifier,context);
}});
try{
 const {INVENTORY_CATALOG,pointsForRarity,POINTS_BY_RARITY,inventoryItemByKey}=await import("../src/lib/playerInventory.ts");
 assert.deepEqual(POINTS_BY_RARITY,{Common:10,Uncommon:25,Rare:50,Epic:100,Legendary:250});
 assert.equal(INVENTORY_CATALOG.length,561);
 assert.equal(INVENTORY_CATALOG.reduce((sum,item)=>sum+pointsForRarity(item.rarity),0),5610);
 assert.throws(()=>pointsForRarity("invalid"));
 const {GET,POST}=await import("../src/app/api/player/inventory/route.ts");
 const accounts=new Map();
 let writeAttempts=0;
 globalThis.pointsTestRead=async id=>[...(accounts.get(id)?.values()??[])];
 globalThis.pointsTestCollect=async(id,key)=>{
   writeAttempts++;
   if(!accounts.has(id))accounts.set(id,new Map());
   const items=accounts.get(id);
   if(items.has(key))return "already";
   const item=inventoryItemByKey(key);
   items.set(key,{key,pointsAwarded:pointsForRarity(item.rarity)});
   return "collected";
 };
 const post=async body=>{
   const response=await POST(new Request("https://loogans.online/api/player/inventory",{method:"POST",headers:{origin:"https://loogans.online","content-type":"application/json"},body:JSON.stringify(body)}));
   return {status:response.status,...await response.json()};
 };
 const item=INVENTORY_CATALOG[0], correct={itemKey:item.key,character:item.character,side:item.toolSide};
 globalThis.pointsTestPlayer=null;
 assert.equal((await GET()).status,401);
 assert.equal((await post(correct)).status,401);
 assert.equal(writeAttempts,0);
 globalThis.pointsTestPlayer="player-A";
 const oldSignup=process.env.PLAYER_SIGNUPS_OPEN;
 try{
   process.env.PLAYER_SIGNUPS_OPEN="false";
   assert.equal((await (await GET()).json()).caveTestEnabled,true);
   process.env.PLAYER_SIGNUPS_OPEN="true";
   assert.equal((await (await GET()).json()).caveTestEnabled,false);
 }finally{if(oldSignup===undefined)delete process.env.PLAYER_SIGNUPS_OPEN;else process.env.PLAYER_SIGNUPS_OPEN=oldSignup;}
 assert.equal((await post({itemKey:item.key})).status,400);
 assert.equal((await post({...correct,pointsAwarded:999999})).status,400);
 assert.equal((await post({...correct,side:-item.toolSide})).code,"WRONG_TOOL");
 assert.equal(writeAttempts,0);
 const first=await post(correct);
 assert.equal(first.collected,true);assert.equal(first.pointsAwarded,10);assert.deepEqual(first.badges,[{name:"Dumpster Diving"}]);
 const again=await post(correct);
 assert.equal(again.collected,false);assert.equal(again.pointsAwarded,0);assert.deepEqual(again.badges,[]);
 const wrongAfter=await post({...correct,side:-item.toolSide});
 assert.equal(wrongAfter.collected,false);assert.equal(wrongAfter.pointsAwarded,0);
 assert.equal(writeAttempts,2);
 globalThis.pointsTestPlayer="player-B";
 assert.equal((await post(correct)).pointsAwarded,10);
 for(const id of ["player-A","player-B"]){
   assert.equal((await globalThis.pointsTestRead(id)).reduce((sum,entry)=>sum+entry.pointsAwarded,0),10);
 }
 // Verify critical database invariants in the actual migration source. The
 // production build also verifies schema, permissions, trigger and backfill.
 const migration=readFileSync("scripts/migrate-player-agreement.mjs","utf8");
 assert.match(migration,/PRIMARY KEY\(player_id,event_type,event_key\)/);
 assert.match(migration,/AFTER INSERT ON game\.inventory_discoveries/);
 assert.match(migration,/SECURITY DEFINER SET search_path=pg_catalog/);
 assert.match(migration,/REFERENCES game\.players\(id\) ON DELETE CASCADE/);
 assert.equal((migration.match(/ON CONFLICT\(player_id,event_type,event_key\) DO NOTHING/g)??[]).length,2);
 assert.match(migration,/REVOKE ALL ON game\.points_ledger FROM PUBLIC, loogans_game_app/);
 assert.match(migration,/GRANT SELECT ON game\.points_ledger TO loogans_game_app/);
 console.log("PASS: rarity table, 5,610 total points, guest and tampered requests, wrong tool, duplicate and independent player API awards (mock DB), migration invariants.");
}finally{
 delete globalThis.pointsTestPlayer;delete globalThis.pointsTestRead;delete globalThis.pointsTestCollect;hooks.deregister();
}
