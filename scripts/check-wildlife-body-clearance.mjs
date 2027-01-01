import assert from "node:assert/strict";
import {registerHooks} from "node:module";
import {existsSync,readFileSync} from "node:fs";
registerHooks({resolve(s,c,n){if(s.startsWith(".")&&c.parentURL?.startsWith("file:")&&!/\.[a-z]+$/i.test(s)){const u=new URL(s+".ts",c.parentURL);if(existsSync(u))return n(u.href,c);}return n(s,c);}});
const {wildlifeBodyBlocks,wildlifeBodyTouches,wildlifeBodyAllowsPose,caveGuardianReset,setWildlifeBody,removeWildlifeBody,wildlifeBodyContact}=await import("../src/lib/wildlifeContact.ts");
const {wildlifeTraits}=await import("../src/lib/wildlife.ts");
const {goldDenByNumber,goldCavePatrol,denDistance,onGoldTrail}=await import("../src/lib/westGoldTrail.ts");
const b={x:0,z:0,y:0,yaw:0,kind:"bear",guardian:{x:0,z:100}};
assert.ok(wildlifeBodyTouches(b,{x:0,z:-2.18},0),"muzzle + avatar space");
assert.ok(wildlifeBodyTouches(b,{x:1.15,z:0},0),"flank + avatar space");
assert.ok(!wildlifeBodyTouches(b,{x:1.34,z:0},0),"space to walk past bear on cave pathway");
assert.ok(wildlifeBodyTouches(b,{x:0,z:1.65},0),"rear + avatar space");
assert.ok(!wildlifeBodyTouches(b,{x:0,z:-2.35},0));
assert.ok(!wildlifeBodyTouches(b,{x:0,z:0},3),"separate elevation");
assert.ok(!wildlifeBodyAllowsPose(b,{...b,z:1.1},{x:0,z:2.1},0),"bear walking into stationary player");
assert.ok(!wildlifeBodyAllowsPose(b,{...b,yaw:Math.PI/2},{x:-1.95,z:0},0),"turning muzzle into stationary player");
assert.ok(wildlifeBodyAllowsPose(b,{...b,z:-1},{x:0,z:2.1},0),"can move away along path");
assert.deepEqual(caveGuardianReset(b,-.1),b.guardian);
assert.equal(caveGuardianReset(b,.1),null);
let checks=0;
for(const kind of Object.keys(wildlifeTraits))for(const yaw of Array.from({length:16},(_,i)=>i*Math.PI/8)){
 const body={...b,kind,yaw};
 for(let a=0;a<Math.PI*2;a+=Math.PI/16){
  const dx=Math.sin(a),dz=Math.cos(a);
  let p={x:dx*4,z:dz*4},stopped=false;
  for(let d=3.95;d>0;d-=.05){
   const q={x:dx*d,z:dz*d};
   if(wildlifeBodyBlocks(body,p,q,0)){assert.ok(!wildlifeBodyTouches(body,p,0));assert.ok(wildlifeBodyTouches(body,q,0));stopped=true;break;}
   p=q;
  }
  assert.ok(stopped,kind+" approach");
  assert.ok(!wildlifeBodyBlocks(body,{x:0,z:0},{x:dx*4,z:dz*4},0));
  checks++;
 }
}
for(let i=1;i<=96;i++){
 const den=goldDenByNumber(i),route=goldCavePatrol(den);
 assert.ok(route.every(p=>onGoldTrail(p.x,p.z)&&denDistance(den,p.x,p.z)<.001));
}
const token=Symbol();setWildlifeBody(token,b);
assert.equal(wildlifeBodyContact({x:0,z:-2.3},{x:0,z:-2.15},0),b);
removeWildlifeBody(token);
assert.equal(wildlifeBodyContact({x:0,z:-2.3},{x:0,z:-2.15},0),null);
const code=readFileSync("src/components/scene/Wildlife.tsx","utf8");
assert.match(code,/wildlifeBodyAllowsPose\(previous,\{x:p.x,z:p.z,y,yaw,kind\}/);
assert.match(code,/clock.current=oldClock;p=wildlifePatrol\(route,clock.current,pace/);
assert.match(code,/return wildlifeRoute\(goldCavePatrol\(site.den\)\)/);
console.log("PASS:",checks,"approach directions; muzzle/flank/rear; movement and rotation contact; escape; guard reset unchanged; all 96 routes remain on-path.");
