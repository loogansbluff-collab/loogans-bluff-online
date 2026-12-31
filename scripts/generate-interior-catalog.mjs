import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import { readFileSync,writeFileSync,existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
registerHooks({resolve(specifier,context,nextResolve){
  if(specifier.startsWith(".")&&context.parentURL?.startsWith("file:")&&!/\.[cm]?[jt]sx?$/.test(specifier)){
    const url=new URL(specifier+".ts",context.parentURL);
    if(existsSync(fileURLToPath(url)))return nextResolve(url.href,context);
  }
  return nextResolve(specifier,context);
}});
const {disposal}=await import("../src/data/disposal.ts");
const {shopItems,businesses}=await import("../src/components/interior/shopLayouts.ts");
const {venues}=await import("../src/components/interior/business/venues.ts");
const roomIds=disposal.flatMap(({id})=>id==="LB-HOME-004"?Array.from({length:6},(_,i)=>id+"/"+(i+1)):[id]);
const characters=["larry","barry","garry"];
const catalog=roomIds.flatMap(roomId=>{
  const targets=venues[roomId]?.targets??businesses.get(roomId)?.targets??shopItems(roomId);
  assert.equal(targets.length,3,roomId);
  return Array.from({length:3},(_,index)=>{
    const item=targets[index];assert.ok(item?.name&&item.model&&item.find,roomId+" role "+index);
    const {min,max}=item.box;
    const worldSize=[max.x-min.x,max.y-min.y,max.z-min.z];
    const size=(Math.abs(item.turn)%2===1?[worldSize[2],worldSize[1],worldSize[0]]:worldSize).map(n=>Number(n.toFixed(5)));
    assert.ok(size.every(n=>n>0&&Number.isFinite(n)));
    assert.ok(item.key==="Q"||item.key==="G");
    return {roomId,character:characters[index],toolSide:item.key==="Q"?-1:1,name:item.name,model:item.model,size};
  });
});
assert.equal(new Set(catalog.map(i=>i.roomId+":"+i.character)).size,catalog.length);
const result="// Generated from the real interior search targets. Run scripts/generate-interior-catalog.mjs to update.\nexport const interiorCollectibles = [\n"+catalog.map(i=>"  "+JSON.stringify(i)+",").join("\n")+"\n] as const;\n";
const target=new URL("../src/data/interiorCollectibles.ts",import.meta.url);
if(process.argv.includes("--check"))assert.equal(readFileSync(target,"utf8"),result,"Interior catalogue must reflect existing room layouts");
else writeFileSync(target,result);
console.log(catalog.length+" targets in "+roomIds.length+" rooms; every room has one assigned object per character.");
