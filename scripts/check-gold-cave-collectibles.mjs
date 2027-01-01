import assert from "node:assert/strict";
import {registerHooks} from "node:module";
import {existsSync,readFileSync} from "node:fs";
registerHooks({resolve(s,c,n){if(s.startsWith(".")&&c.parentURL?.startsWith("file:")&&!/\.[a-z]+$/i.test(s)){const u=new URL(s+".ts",c.parentURL);if(existsSync(u))return n(u.href,c);}return n(s,c);}});
const {CAVE_CATALOG,INVENTORY_CATALOG,validInventoryClaim,inventoryDiscovery,pointsForRarity}=await import("../src/lib/playerInventory.ts");
const {goldDenByNumber,goldCaveTestEntry,goldCaveEyeView,goldSurface,onGoldTrail,goldFootDry,goldCavePatrol,denDistance}=await import("../src/lib/westGoldTrail.ts");
const {goldCaveItemPlacement}=await import("../src/lib/goldCaveItemPlacement.ts");
const {buildCaveModel}=await import("../src/components/scene/caveModels.ts");
const {wildlifeRoute,wildlifePatrol,peacefulSpeed}=await import("../src/lib/wildlife.ts");
const {readTownChallengeProgress}=await import("../src/lib/playerGameStats.ts");
const snapshot=JSON.parse(readFileSync("src/data/goldCaveChallenge.json","utf8"));
assert.equal(CAVE_CATALOG.length,96);assert.equal(INVENTORY_CATALOG.length,588);
for(const field of ["key","source","name","model","caveNumber"])assert.equal(new Set(CAVE_CATALOG.map(x=>x[field])).size,96,field);
assert.equal(goldCaveTestEntry(0),undefined);assert.equal(goldCaveTestEntry(97),undefined);assert.equal(goldCaveTestEntry(1.5),undefined);
let accepted=0,rejected=0,bears=0,wolves=0,points=0,patrols=0;
const assignment=new Map();
for(const item of CAVE_CATALOG){
 const den=goldDenByNumber(item.caveNumber),p=goldCaveItemPlacement(den,item.caveNumber);
 const entry=goldCaveTestEntry(item.caveNumber);
 assert.ok(entry&&onGoldTrail(entry.x,entry.z)&&!goldCaveEyeView(entry.x,entry.z)&&entry.z-den.z>=7&&entry.z-den.z<=9);
 assert.ok(den&&goldCaveEyeView(p.x,p.z)&&goldFootDry(p.x,p.z));
 assert.ok(Math.abs(p.y-goldSurface(p.x,p.z)-.035)<1e-7);
 assert.ok(Math.abs(p.y-den.y)<1.5,"floor "+item.caveNumber);
 assert.equal(snapshot.members[item.caveNumber-1].source_key,item.source);
 assert.equal(inventoryDiscovery(item.key,item.source),item);
 for(const c of ["larry","barry","garry"])for(const side of [-1,1]){
  const valid=c===item.character&&side===item.toolSide;
  assert.equal(!!validInventoryClaim({itemKey:item.key,character:c,side}),valid);
  valid?accepted++:rejected++;
 }
 const key=item.character+":"+item.toolSide;assignment.set(key,(assignment.get(key)??0)+1);
 const geom=buildCaveModel(item.model),b=geom.boundingBox;
 assert.ok(geom.attributes.position.count>0&&geom.attributes.position.array.every(Number.isFinite)&&geom.attributes.normal.array.every(Number.isFinite));
 assert.ok(Math.abs(b.min.y)<1e-5&&b.max.y<=.721&&b.max.x<=.361&&b.min.x>=-.361&&b.max.z<=.361&&b.min.z>=-.361);
 geom.dispose();
 const route=wildlifeRoute(goldCavePatrol(den));
 for(let t=0;t<38.5;t+=.25){const q=wildlifePatrol(route,t,peacefulSpeed[den.kind]);assert.ok(onGoldTrail(q.x,q.z)&&denDistance(den,q.x,q.z)<.001);patrols++;}
 den.kind==="bear"?bears++:wolves++;
 points+=pointsForRarity(item.rarity);
}
assert.equal(accepted,96);assert.equal(rejected,480);assert.equal(bears,48);assert.equal(wolves,48);assert.equal(points,960);assert.deepEqual([...assignment.values()],[16,16,16,16,16,16]);
const town=JSON.parse(readFileSync("src/data/townChallenges.json","utf8"));
const rows=town.map(d=>({challenge_id:d.id,target:d.target,progress:0,completedAt:null}));
assert.equal(readTownChallengeProgress([...rows,{challenge_id:snapshot.id,target:96,progress:95,completedAt:null}]).at(-1).progress,95);
assert.equal(readTownChallengeProgress([...rows,{challenge_id:snapshot.id,target:96,progress:96,completedAt:"2026-12-31"}]).at(-1).completedAt,"2026-12-31");
const code=readFileSync("src/components/scene/GoldCaveCollectible.tsx","utf8");
assert.match(code,/start.current=performance.now\(\);\s*state.requestCollection/);
assert.match(code,/addEventListener\("loogans-tool-impact"/);
assert.doesNotMatch(code,/onClick|addEventListener\("click"/);
console.log({caves:96,accepted,rejected,bears,wolves,points,patrols,models:96,assignment:[...assignment]});
