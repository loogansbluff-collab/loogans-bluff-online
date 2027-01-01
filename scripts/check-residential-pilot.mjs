import assert from "node:assert/strict";
import {registerHooks} from "node:module";
import {existsSync} from "node:fs";
registerHooks({resolve(s,c,n){if(s.startsWith(".")&&c.parentURL?.startsWith("file:")&&!/\.[a-z]+$/i.test(s)){const u=new URL(s+".ts",c.parentURL);if(existsSync(u))return n(u.href,c);}return n(s,c);}});
const {residentialPilots,residentialSource,residentialPilotEnabled}=await import("../src/data/residentialPreview.ts");
const {residentialDoor,residentialEntryAt,residentialExitPose}=await import("../src/lib/residentialDoors.ts");
const {westHighwayWalk,westHighwaySignBlocked}=await import("../src/lib/westHighway.ts");
assert.deepEqual(residentialPilots.map(p=>p.lot),[1,2,3]);
assert.equal(new Set(residentialPilots.flatMap(p=>p.targets.map(t=>residentialSource(p.lot,t.character)))).size,9);
for(const p of residentialPilots){
 assert.deepEqual(p.targets.map(t=>t.character),["larry","barry","garry"]);
 const d=residentialDoor(p.lot);assert(d);assert(residentialExitPose(p.lot));
 const start=d.outside,end=d.world(d.x,d.z+.79);
 assert(westHighwayWalk(start.x,start.z));assert(!westHighwaySignBlocked(start.x,start.z));
 let found=false;
 for(let i=0;i<40;i++){
  const a=d.world(d.x,d.local(start.x,start.z).z-(d.local(start.x,start.z).z-d.z-.79)*i/40);
  const b=d.world(d.x,d.local(start.x,start.z).z-(d.local(start.x,start.z).z-d.z-.79)*(i+1)/40);
  assert(!westHighwaySignBlocked(a.x,a.z),"walkway blocked for lot "+p.lot);
  if(residentialEntryAt(a.x,a.z,b.x-a.x,b.z-a.z)){found=true;break;}
 }
 assert(found,"no forward entry for lot "+p.lot);
 assert(!residentialEntryAt(end.x,end.z,start.x-end.x,start.z-end.z),"backwards must not enter");
 const off=d.world(d.x+1.2,d.z+.9),offNext=d.world(d.x+1.2,d.z+.7);
 assert(!residentialEntryAt(off.x,off.z,offNext.x-off.x,offNext.z-off.z),"side wall must not enter");
 console.log(p.lot,d.lot.name,"entry/exit OK",JSON.stringify(d.outside));
}
assert.equal(residentialDoor(4),undefined);
process.env.NEXT_PUBLIC_VERCEL_ENV="production";
assert(residentialPilotEnabled());
const d=residentialDoor(1),a=d.world(d.x,d.z+.9),b=d.world(d.x,d.z+.7);
assert(residentialEntryAt(a.x,a.z,b.x-a.x,b.z-a.z));
for(let lot=4;lot<=632;lot++)assert.equal(residentialDoor(lot),undefined);
console.log("Three approved live pilot doors; nine unique items; all other 629 lots have no entry.");
