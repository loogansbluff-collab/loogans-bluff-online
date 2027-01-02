import assert from "node:assert/strict";
import {registerHooks} from "node:module";
import {pathToFileURL} from "node:url";
import {resolve} from "node:path";
import {readFileSync} from "node:fs";
import {readPublicGameStats,readTownChallengeProgress} from "../src/lib/playerGameStats.ts";
import {challengeProgress} from "../src/lib/challengeProgress.ts";

const config=JSON.parse(readFileSync("src/data/townChallenges.json","utf8"));
const rows=(progress)=>config.map((d,i)=>({challenge_id:d.id,target:d.target,progress:progress[i],completedAt:progress[i]===d.target?"2026-12-31 12:00:00+00":null}));
const initial={points:"445",discoveries:"17",challenges:rows([7,9,1])};
assert.deepEqual(readPublicGameStats(initial).challenges.map(c=>c.progress),[7,9,1]);
assert.equal(readPublicGameStats(initial).points,445);
assert.equal(readPublicGameStats(initial).discoveries,17);
assert.equal(readPublicGameStats({...initial,points:455,discoveries:18,challenges:rows([7,9,2])}).discoveries,18);
assert.equal(readPublicGameStats({points:750,discoveries:75,challenges:rows([75,0,0])}).challenges.filter(c=>c.completedAt).length,1);
assert.equal(readPublicGameStats({points:0,discoveries:0,challenges:rows([0,0,0])}).points,0);
assert.throws(()=>readPublicGameStats({...initial,discoveries:16}));
assert.throws(()=>readPublicGameStats({...initial,points:null}));
assert.throws(()=>readPublicGameStats({...initial,points:-1}));
assert.throws(()=>readTownChallengeProgress(rows([76,9,1])));
assert.throws(()=>readTownChallengeProgress([...initial.challenges,initial.challenges[0]]));
assert.throws(()=>readTownChallengeProgress([{...initial.challenges[0],completedAt:"2026-12-31"},...initial.challenges.slice(1)]));
assert.equal(challengeProgress(1,150).percent,0.7);
assert.equal(challengeProgress(7,75).percent,9.3);
assert.equal(challengeProgress(9,240).percent,3.8);
assert.equal(challengeProgress(9999,10000).percent,99.9);
assert.equal(challengeProgress(9999,10000).color,"#3b82f6");
assert.equal(challengeProgress(75,75).percent,100);

// Exercise the real server function with a mocked SQL transport. The mock checks
// that the privacy constraints and player-scoped aggregates are part of the one query.
let fixture=null,queryCount=0;
const testPlayer="12345678-1234-4234-8234-123456789abc";
let discoveries=Array.from({length:8},(_,i)=>({
  item_key:"gold-cave:"+String(i+1).padStart(3,"0"),source_key:"gold-cave:"+String(i+1).padStart(3,"0"),
  collectedAt:"2026-12-31 18:"+String(i).padStart(2,"0")+":00+00",pointsAwarded:10
}));
globalThis.profileStatsMockSql=async(strings,...params)=>{
  queryCount++;
  const sql=strings.join("?");
  if(sql.includes("FROM game.inventory_discoveries d JOIN game.points_ledger l")){
    assert.match(sql,/WHERE d\.player_id=\?::uuid ORDER BY d\.collected_at DESC,d\.source_key ASC/);
    assert.equal(params[0],testPlayer);
    return discoveries.slice().reverse();
  }
  assert.match(sql,/WHERE lower\(p.username\)=lower\(\?\)/);
  assert.match(sql,/p.profile_visibility='public' AND p.profile_shared_at IS NOT NULL AND NOT p.profile_hidden/);
  assert.match(sql,/p.terms_version=\? AND p.privacy_version=\? AND p.policies_accepted_at IS NOT NULL/);
  for(const alias of ["l","d","c"])assert.ok(sql.includes(alias+".player_id=p.id"));
  assert.doesNotMatch(sql,/SELECT\s+(?:p\.)?\*|email|last_login|source_key|item_key|identities/i);
  if(!fixture||fixture.username.toLowerCase()!==String(params[0]).toLowerCase()||fixture.visibility!=="public"||!fixture.shared||fixture.hidden||!fixture.accepted)return [];
  return [{...initial,username:fixture.username,bio:"Hello",createdAt:"2026-12-31",hasAvatar:false,hasBanner:false,social_x:"",social_twitch:"",social_youtube:"",email:"must not leak",id:"must not leak",lastLoginAt:"must not leak"}];
};
const mocks={
  "server-only":"",
  "@neondatabase/serverless":"export const neon=()=>globalThis.profileStatsMockSql;",
  "@/data/townChallenges.json":"export default "+JSON.stringify(config),
  "@/data/goldCaveChallenge.json":"export default "+readFileSync("src/data/goldCaveChallenge.json","utf8"),
  "@/lib/playerSignupPolicy":"export const playerSignupsOpen=()=>false;",
  "@/lib/playerUsername":"export const usernameError=()=>null;",
  "@/lib/policyVersions":"export const TERMS_VERSION='test',PRIVACY_VERSION='test';"
};
const hooks=registerHooks({resolve(s,c,n){
  if(Object.hasOwn(mocks,s))return {url:"data:text/javascript,"+encodeURIComponent(mocks[s]),shortCircuit:true};
  if(s.startsWith("@/"))return n(pathToFileURL(resolve("src/"+s.slice(2)+".ts")).href,c);
  if(c.parentURL?.endsWith("/playerInventory.ts")&&s.startsWith("../data/")&&!s.endsWith(".json"))return n(s+".ts",c);
  return n(s,c);
},load(url,c,n){
  if(url.endsWith("/data/town.json"))return {format:"module",source:"export default "+readFileSync(new URL(url),"utf8"),shortCircuit:true};
  return n(url,c);
}});
const previousURL=process.env.PLAYER_DATABASE_URL;
process.env.PLAYER_DATABASE_URL="postgresql://loogans_game_app:test@localhost/neondb?sslmode=require";
try{
  const {getPublicProfile,getPlayerInventory}=await import("../src/lib/playerDatabase.ts");
  assert.equal(await getPublicProfile("bad/name"),null);
  assert.equal(queryCount,0);
  fixture={username:"Test_Player",visibility:"public",shared:true,hidden:false,accepted:true};
  const profile=await getPublicProfile("test_player");
  assert.equal(queryCount,1);
  assert.equal(profile.stats.discoveries,17);
  assert.deepEqual(Object.keys(profile).sort(),["bio","createdAt","hasAvatar","hasBanner","socialLinks","stats","username"].sort());
  for(const patch of [{visibility:"private"},{shared:false},{hidden:true},{accepted:false}]){
    const saved=fixture;fixture={...fixture,...patch};
    assert.equal(await getPublicProfile("Test_Player"),null);
    fixture=saved;
  }
  assert.equal(await getPublicProfile("Different"),null);
  const inventory=await getPlayerInventory(testPlayer);
  assert.deepEqual(inventory.map(x=>x.key),discoveries.slice().reverse().map(x=>x.item_key));
  assert.equal(inventory[0].key,"gold-cave:008");
  assert.equal(inventory.at(-1).key,"gold-cave:001");
  assert.equal(inventory.slice(0,6).at(-1).key,"gold-cave:003");
  assert.equal(inventory.slice(6).at(0).key,"gold-cave:002");
  assert.ok(inventory.every(x=>x.pointsAwarded===10));
  assert.equal(inventory[0].location,"Gold Rush Trail — Cave 008");
  const {INVENTORY_CATALOG}=await import("../src/lib/playerInventory.ts");
  const {townData}=await import("../src/data/town.ts");
  discoveries=INVENTORY_CATALOG.map((item,i)=>({item_key:item.key,source_key:item.source,collectedAt:"2026-12-31 18:00:00+00",pointsAwarded:10}));
  const all=await getPlayerInventory(testPlayer);
  assert.equal(all.length,INVENTORY_CATALOG.length);
  const byKey=new Map(all.map(item=>[item.key,item]));
  for(const item of INVENTORY_CATALOG){
    const saved=byKey.get(item.key);
    assert.equal(saved.pointsAwarded,10);
    assert.equal(saved.quantity,1);
    if(item.kind==="cave")assert.equal(saved.location,"Gold Rush Trail — Cave "+String(item.caveNumber).padStart(3,"0"));
    else if(item.kind==="fuelShop")assert.equal(saved.location,"West Highway — "+item.stationName+" — Interior");
    else if(item.kind==="residential")assert.match(saved.location,/^West Highway — Property 00[123] — .+ — Interior$/);
    else {
      const building=townData.buildings.find(b=>b.id===item.buildingId);
      assert.ok(building,"Missing building for "+item.key);
      const area=item.kind==="dumpster"?"Dumpster":item.kind==="exterior"?"Exterior":"Interior";
      const unit=item.kind==="interior"&&item.roomId.includes("/")?(item.roomId.endsWith("/6")?" — Office":" — Room "+item.roomId.split("/")[1]):"";
      assert.equal(saved.location,"Town — "+building.name+" — "+area+unit);
    }
  }
  console.log("PASS: all "+all.length+" catalogue discoveries have region, exact location and unchanged points.");
  assert.match(readFileSync("src/components/ui/PlayerInventoryList.tsx","utf8"),/pageItems=\(inventory\?\?\[\]\)\.slice\(current\*PAGE_SIZE,\(current\+1\)\*PAGE_SIZE\)/);
  console.log("PASS: inventory query orders newest first before pagination, with a stable tie-breaker and unchanged points (mock SQL).");
}finally{
  hooks.deregister();delete globalThis.profileStatsMockSql;
  if(previousURL===undefined)delete process.env.PLAYER_DATABASE_URL;else process.env.PLAYER_DATABASE_URL=previousURL;
}
const page=readFileSync("src/app/player/[username]/page.tsx","utf8");
assert.match(page,/dynamic="force-dynamic"/);
assert.match(page,/if\(!profile\)notFound\(\)/);
assert.match(page,/profile.stats.points/);
assert.match(page,/profile.stats.discoveries/);
assert.match(page,/challenges=\{profile.stats.challenges\} publicView/);
assert.doesNotMatch(page,/PlayerInventoryList|getPlayerInventory/);
console.log("PASS: exact decimal percentages, saved stats including old bonuses, badges, independent account scoping, private/hidden/unshared/unknown profile denial (mock SQL), no private data returned.");

const unavailable=readFileSync("src/app/player/[username]/not-found.tsx","utf8");
assert.match(unavailable,/This player has made their profile private\./);
assert.match(unavailable,/profile is unavailable or the link is incorrect/);
assert.doesNotMatch(unavailable,/getPublicProfile|playerDatabase|params|username|profile\.stats/);
console.log("PASS: profile-specific unavailable page does not query or disclose account existence.");
