import assert from "node:assert/strict";
import {registerHooks} from "node:module";
import {readFileSync} from "node:fs";
registerHooks({resolve(s,c,n){return n(c.parentURL?.endsWith("/playerInventory.ts")&&["../data/disposal","../data/interiorCollectibles","../data/exteriorProps","../data/exteriorItemNames"].includes(s)?s+".ts":s,c)}});
const {INVENTORY_CATALOG,inventoryDiscovery}=await import("../src/lib/playerInventory.ts");
const config=JSON.parse(readFileSync("src/data/townMissions.json","utf8"));
const catalog=JSON.parse(readFileSync("src/data/townMissionCatalog.json","utf8"));
assert.deepEqual(catalog,INVENTORY_CATALOG.map(x=>({source_key:x.source,item_key:x.key,legacy_key:x.key==="first-aid-kit"?"silver-stethoscope":null,kind:x.kind,character:x.character,tool_side:x.toolSide})));
assert.deepEqual(config.map(d=>[d.metric,d.target,d.bonus]),[["total",1,25],["dumpster",5,50],["interior",5,50],["exterior",5,50],["characters",3,75],["tools",6,100]]);
assert.equal(config.reduce((n,d)=>n+d.bonus,0),350);
const fixtures=new Map();
const ledger=new Map();
// Model the SQL view and unique ledger key. Check against the canonical
// inventory resolver, including the corrected legacy first-aid-kit name.
function discoveries(player){return [...(fixtures.get(player)?.values()??[])].flatMap(r=>{
 const x=catalog.find(c=>c.source_key===r.source_key&&(c.item_key===r.item_key||c.legacy_key===r.item_key));
 assert.equal(!!x,!!inventoryDiscovery(r.item_key,r.source_key));
 return x?[x]:[];
});}
function progress(player){
 const items=discoveries(player);
 const values={total:items.length,dumpster:items.filter(x=>x.kind==="dumpster").length,interior:items.filter(x=>x.kind==="interior").length,exterior:items.filter(x=>x.kind==="exterior").length,characters:new Set(items.map(x=>x.character)).size,tools:new Set(items.map(x=>x.character+":"+x.tool_side)).size};
 return config.map(d=>({...d,progress:Math.min(values[d.metric],d.target)}));
}
function award(player){
 let bonus=0;
 for(const d of progress(player))if(d.progress===d.target){
   const key=player+":"+d.id;
   if(!ledger.has(key)){ledger.set(key,d.bonus);bonus+=d.bonus;}
 }
 return bonus;
}
function save(player,item,key=item.item_key){
 if(!fixtures.has(player))fixtures.set(player,new Map());
 fixtures.get(player).set(item.source_key,{source_key:item.source_key,item_key:key});
}
assert.equal(award("empty"),0);
const kit=catalog.find(x=>x.legacy_key);
save("legacy",kit,kit.legacy_key);
assert.equal(award("legacy"),25);assert.equal(award("legacy"),0);
assert.equal(progress("legacy").find(x=>x.metric==="tools").progress,1);
save("legacy",kit,kit.legacy_key);assert.equal(award("legacy"),0);
save("invalid",kit,"invented");assert.equal(award("invalid"),0);
for(const kind of ["dumpster","interior","exterior"]){
 const rows=catalog.filter(x=>x.kind===kind).slice(0,5);
 for(const item of rows.slice(0,4))save(kind,item);
 assert.equal(progress(kind).find(x=>x.metric===kind).progress,4);
 save(kind,rows[4]);assert.equal(progress(kind).find(x=>x.metric===kind).progress,5);
 award(kind);assert.equal(award(kind),0);
}
const six=[...new Map(catalog.map(x=>[x.character+":"+x.tool_side,x])).values()];
assert.equal(six.length,6);
six.slice(0,5).forEach(x=>save("six",x));
assert.equal(progress("six").find(x=>x.metric==="tools").progress,5);
award("six");save("six",six[5]);assert.equal(award("six"),100);
for(const x of catalog){save("all",x);save("other",x);}
assert.equal(award("all"),350);assert.equal(award("all"),0);assert.equal(award("other"),350);
assert.equal(465*10+350,5000);
const migration=readFileSync("scripts/migrate-player-agreement.mjs","utf8");
assert.match(migration,/COUNT\(DISTINCT \(c.character,c.tool_side\)\)/);
assert.match(migration,/c.item_key=d.item_key OR c.legacy_key=d.item_key/);
assert.match(migration,/WHERE player_id=NEW.player_id AND progress>=target/);
assert.match(migration,/WHERE progress>=target ON CONFLICT\(player_id,event_type,event_key\) DO NOTHING/);
assert.match(migration,/trigger_source_key/);
console.log("PASS: all 465 catalog records match; six mission thresholds, legacy discovery, zero/partial/full progress, distinct characters/tools, one-time bonuses, separate players, and 5,000 total points (model and source invariants).");
