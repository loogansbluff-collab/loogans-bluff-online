import assert from "node:assert/strict";
import {registerHooks} from "node:module";
import {readFileSync,existsSync} from "node:fs";
import {resolve,dirname,extname} from "node:path";
import {fileURLToPath,pathToFileURL} from "node:url";
const hooks=registerHooks({resolve(specifier,context,next){
 let path;
 if(specifier.startsWith("@/"))path=resolve("src",specifier.slice(2));
 else if(specifier.startsWith(".")&&context.parentURL?.startsWith(pathToFileURL(resolve("src")).href+"/"))path=resolve(dirname(fileURLToPath(context.parentURL)),specifier);
 if(path){
  if(!extname(path)&&existsSync(path+".ts"))path+=".ts";
  if(path.endsWith(".json")&&existsSync(path)){if(context.importAttributes?.type==="json")return next(pathToFileURL(path).href,context);return {url:"data:text/javascript,"+encodeURIComponent("export default "+readFileSync(path,"utf8")),shortCircuit:true};}
  if(existsSync(path))return next(pathToFileURL(path).href,context);
 }
 return next(specifier,context);
}});
const {entryDoorways,doorwayOpenAt,openBusinessDoorAt,barberDoor,barberDoorIntent,barberWalkEntry,barberDoorFocus}=await import("../src/lib/businessDoorSpecs.ts");
const {INTERIOR_SHOP_IDS,enterInterior,exitInterior}=await import("../src/lib/enterInterior.ts");
const {tryOpenBusinessDoorEntry,tryAutomaticEntry}=await import("../src/lib/automaticDoors.ts");
const {useGameStore:store}=await import("../src/state/gameStore.ts");
const {isStreetBlocked}=await import("../src/lib/streetCollision.ts");
const {townTrafficDepth}=await import("../src/lib/streetLayout.ts");
const {PROPS}=await import("../src/data/exteriorProps.ts");
assert.equal(entryDoorways.length,80);
assert.equal(new Set(entryDoorways.map(d=>d.id)).size,INTERIOR_SHOP_IDS.size);
let tested=0;const bad=[];
for(const door of entryDoorways){
 for(const character of ["larry","barry","garry"]){
  store.setState({mode:"street",testCharacter:character,walkingView:"third",businessEntryLockUntil:0});
  store.getState().toggleWalkingView();
  assert.equal(store.getState().walkingView,"first");
  assert.equal(store.getState().testCharacter,character);
  const x=door.x+(door.axis==="x"?door.direction:0),z=door.z+(door.axis==="z"?door.direction:0);
  assert.equal(doorwayOpenAt(door,x,z),true);
  if(door.id===barberDoor.id){
   barberDoorFocus.active=false;
   assert.equal(tryOpenBusinessDoorEntry(x,z),false,"barber cannot enter via F while looking away");
   barberDoorFocus.active=true;
  }
  assert.equal(tryOpenBusinessDoorEntry(x,z),true);
  barberDoorFocus.active=false;
  assert.equal(store.getState().interiorId,door.id);
  assert.equal(store.getState().interiorUnit,door.unit);
  assert.equal(store.getState().testCharacter,character);
  assert.equal(exitInterior(),true);
  const state=store.getState(),[px,,pz]=state.streetEntry;
  assert.equal(state.walkingView,"third");
  assert.equal(state.testCharacter,character);
  assert.equal(state.mode,"street");
  assert.equal(state.interiorId,null);
  assert.equal(isStreetBlocked(px,pz),false);
  assert.ok(townTrafficDepth(px,pz)<=.015);
  if(openBusinessDoorAt(px,pz)||Math.hypot(px-door.x,pz-door.z)<3.2||PROPS.some(p=>Math.hypot(p.x-px,p.z-pz)<1.05))bad.push({id:door.id,unit:door.unit,px,pz});
  assert.equal(tryOpenBusinessDoorEntry(px,pz),false);
  assert.equal(enterInterior(door.id,door.unit),false,"exit lock prevents immediate movement entry");
  const nearX=door.x+(door.axis==="x"?door.direction*.85:0),nearZ=door.z+(door.axis==="z"?door.direction*.85:0);
  const dx=door.axis==="x"?-door.direction*.22:0,dz=door.axis==="z"?-door.direction*.22:0;
  assert.equal(tryAutomaticEntry(nearX,nearZ,dx,dz),false,"held W cannot enter during exit lock");
  store.setState({businessEntryLockUntil:0});
  if(tryOpenBusinessDoorEntry(px,pz))bad.push({reentry:door.id,unit:door.unit});
  assert.equal(store.getState().testCharacter,character);
  tested++;
 }
}
assert.deepEqual(bad,[],"all exit points must be outside opening zones and clear of props");
console.log("PASS: "+tested+" business exits; all 80 doors, 3 characters, manual V preservation, third-person return, safe position and closed-door F guard.");
const {x,z}=barberDoor;
assert(barberDoorIntent(x,z+1.85,0,-1),"facing from sidewalk");
assert(barberDoorIntent(x,z+2.65,0,-1),"direct approach from street");
assert(!barberDoorIntent(x,z+1.85,1,0),"parallel east");
assert(!barberDoorIntent(x,z+1.85,-1,0),"parallel west");
assert(!barberDoorIntent(x,z+1.85,0,1),"turning away");
assert(!barberDoorIntent(x+2,z+1.85,0,-1),"wrong doorway");
assert(!barberWalkEntry(x,z+1.85,0,-.1,0,-1),"reading space");
assert(!barberWalkEntry(x,z+.8,0,-.1,1,0),"side-facing entry rejected");
assert(barberWalkEntry(x,z+.8,0,-.1,0,-1),"walking inward enters");
assert(!isStreetBlocked(x-3.2,z+1.85)&&townTrafficDepth(x-3.2,z+1.85)<=.015,"test spawn sidewalk");
for(const yaw of [-Math.PI/2,Math.PI/2]){
 store.setState({mode:"street",businessEntryLockUntil:0});
 assert(enterInterior(barberDoor.id,undefined,yaw));
 assert(exitInterior());
 const [px,,pz]=store.getState().streetEntry;
 assert(!barberDoorIntent(px,pz,0,-1)&&!isStreetBlocked(px,pz)&&townTrafficDepth(px,pz)<=.015,"exit clears reading zone and traffic");
 assert.equal(store.getState().walkingView,"third");
}
console.log("PASS: barber facing, sidewalk pass-by, street approach, reading buffer, entry, and both sidewalk exit headings.");
hooks.deregister();
