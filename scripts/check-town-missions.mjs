import assert from "node:assert/strict";
import {registerHooks} from "node:module";
import {readFileSync} from "node:fs";
registerHooks({resolve(s,c,n){return n(c.parentURL?.endsWith("/playerInventory.ts")&&["../data/disposal","../data/interiorCollectibles","../data/exteriorProps","../data/exteriorItemNames","../data/residentialPreview","../data/fuelShopCollectibles"].includes(s)?s+".ts":s,c)}});
const {INVENTORY_CATALOG,inventoryDiscovery}=await import("../src/lib/playerInventory.ts");
const {challengeProgress}=await import("../src/lib/challengeProgress.ts");
const config=JSON.parse(readFileSync("src/data/townChallenges.json","utf8"));
const catalog=JSON.parse(readFileSync("src/data/townMissionCatalog.json","utf8"));
assert.deepEqual(config.map(d=>[d.kind,d.target]),[["dumpster",75],["interior",240],["exterior",150]]);
assert.equal(new Set(catalog.map(x=>x.source_key)).size,465);
// Validate all frozen members; the live catalog is allowed to grow, not rewrite these records.
for(const c of catalog){
 const x=INVENTORY_CATALOG.find(x=>x.source===c.source_key);
 assert.ok(x);assert.equal(x.key,c.item_key);assert.equal(x.kind,c.kind);
 assert.ok(inventoryDiscovery(c.item_key,c.source_key));
}
for(const def of config)assert.equal(catalog.filter(x=>x.kind===def.kind).length,def.target);
const fixtures=new Map(),badges=new Set(),ledger=new Map([["legacy:mission:first-discovery",25],["legacy:mission:dumpster-diver",50]]);
function save(player,item,key=item.item_key){
 if(!fixtures.has(player))fixtures.set(player,new Map());
 if(fixtures.get(player).has(item.source_key))return;
 fixtures.get(player).set(item.source_key,{source_key:item.source_key,item_key:key});
 ledger.set(player+":discovery:"+item.source_key,10);
}
function progress(player,def){
 const items=[...(fixtures.get(player)?.values()??[])];
 return items.filter(r=>catalog.some(x=>x.kind===def.kind&&x.source_key===r.source_key&&(x.item_key===r.item_key||x.legacy_key===r.item_key))).length;
}
function award(player){
 let added=0;
 for(const def of config)if(progress(player,def)===def.target){
   const key=player+":"+def.id;
   if(!badges.has(key)){badges.add(key);added++;}
 }
 return added;
}
assert.equal(award("empty"),0);
const kit=catalog.find(x=>x.legacy_key);
save("legacy",kit,kit.legacy_key);
assert.equal(progress("legacy",config[0]),1);
save("legacy",kit,kit.legacy_key);
assert.equal(progress("legacy",config[0]),1);assert.equal(award("legacy"),0);
assert.equal(ledger.get("legacy:mission:first-discovery"),25);
assert.equal(ledger.get("legacy:mission:dumpster-diver"),50);
save("invalid",kit,"invented");assert.equal(progress("invalid",config[0]),0);
for(const def of config){
 const rows=catalog.filter(x=>x.kind===def.kind);
 rows.slice(0,5).forEach(x=>save(def.kind,x));
 assert.equal(progress(def.kind,def),5);assert.equal(award(def.kind),0);
 rows.slice(5,-1).forEach(x=>save(def.kind,x));
 assert.equal(progress(def.kind,def),def.target-1);assert.equal(award(def.kind),0);
 assert.ok(challengeProgress(def.target-1,def.target).percent<100);
 save(def.kind,rows.at(-1));assert.equal(award(def.kind),1);assert.equal(award(def.kind),0);
 assert.equal(challengeProgress(def.target,def.target).percent,100);
 save(def.kind,{source_key:"new-expansion-item",item_key:"expansion"});
 assert.equal(progress(def.kind,def),def.target);assert.equal(award(def.kind),0);
}
for(const x of catalog){save("all",x);save("other",x);}
assert.equal(award("all"),3);assert.equal(award("all"),0);assert.equal(award("other"),3);
assert.equal([...ledger.entries()].filter(([k])=>k.startsWith("all:")).reduce((n,[,v])=>n+v,0),4650);
assert.equal(challengeProgress(0,100).color,"#9f414c");
assert.equal(challengeProgress(24,100).color,"#9f414c");
assert.equal(challengeProgress(25,100).color,"#d97706");
assert.equal(challengeProgress(49,100).color,"#d97706");
assert.equal(challengeProgress(50,100).color,"#3b82f6");
assert.equal(challengeProgress(99,100).color,"#3b82f6");
assert.equal(challengeProgress(100,100).color,"#22c55e");
const migration=readFileSync("scripts/migrate-player-agreement.mjs","utf8");
assert.match(migration,/PRIMARY KEY\(player_id,challenge_id\)/);
assert.match(migration,/ON CONFLICT\(id\) DO NOTHING RETURNING id/);
assert.match(migration,/JOIN fresh f ON f.id=m.challenge_id/);
assert.match(migration,/locked_catalog_verified/);
assert.match(migration,/m.item_key=d.item_key OR m.legacy_key=d.item_key/);
assert.match(migration,/WHERE player_id=NEW.player_id AND progress=target/);
assert.match(migration,/WHERE progress=target ON CONFLICT\(player_id,challenge_id\) DO NOTHING/);
assert.doesNotMatch(migration,/SELECT player_id,'mission'|DELETE FROM game.points_ledger|UPDATE game.points_ledger/);
console.log("PASS: locked 75/240/150 memberships, 5 items not complete, prior discoveries/bonuses retained, independent accounts, duplicate prevention, expansion stability, badge once, all colors, 4,650 discovery points (model/source checks).");
