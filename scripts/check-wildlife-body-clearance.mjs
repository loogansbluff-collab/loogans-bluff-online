import assert from "node:assert/strict";
import {registerHooks} from "node:module";
import {existsSync,readFileSync} from "node:fs";
registerHooks({resolve(s,c,n){if(s.startsWith(".")&&c.parentURL?.startsWith("file:")&&!/\.[a-z]+$/i.test(s)){const u=new URL(s+".ts",c.parentURL);if(existsSync(u))return n(u.href,c);}return n(s,c);}});
const {wildlifeBodyBlocks,wildlifeBodyTouches,wildlifeBodyAllowsPose,caveGuardianReset,setWildlifeBody,removeWildlifeBody,wildlifeBodyContact,wildlifeCanBump,bumpWildlifeBody,queueWildlifeBodyImpact,beginWildlifeContact,impactWildlifeContact,endWildlifeContact,takeWildlifeImpact,finishWildlifeImpact,clearWildlifeContact,chooseWildlifeShove,wildlifeBodyTouchesVehicle,wildlifeVehicleContact}=await import("../src/lib/wildlifeContact.ts");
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
let checks=0,frontChecks=0,bumpChecks=0,vehicleChecks=0;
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
// Verify the actual shared bump and recovery machinery, not just solid bodies.
for(const kind of Object.keys(wildlifeTraits))for(const yaw of Array.from({length:16},(_,i)=>i*Math.PI/8)){
 const body={x:0,z:0,y:0,kind,yaw};
 const front={x:-Math.sin(yaw),z:-Math.cos(yaw)},view={x:-front.x,z:-front.z};
 let p={x:front.x*4,z:front.z*4},triggered=false;
 for(let d=3.95;d>.01;d-=.05){
   const q={x:front.x*d,z:front.z*d};
   if(wildlifeCanBump(body,p,view,0)){triggered=true;break;}
   assert.ok(!wildlifeBodyBlocks(body,p,q,0),kind+" blocked before bump");
   p=q;
 }
 assert.ok(triggered,kind+" front bump");
 assert.ok(!wildlifeBodyTouches(body,p,0),kind+" before physical overlap");
 assert.ok(!wildlifeCanBump(body,p,view,5),kind+" elevated player");
 const token=Symbol();
 setWildlifeBody(token,body);
 assert.ok(beginWildlifeContact(token,body,1,100));
 impactWildlifeContact(token,100);
 assert.ok(takeWildlifeImpact());endWildlifeContact(token);finishWildlifeImpact();
 assert.ok(!bumpWildlifeBody(body,500),kind+" no repeat during cooldown");
 frontChecks++;
 for(const offset of [0,Math.PI/2,Math.PI,Math.PI*1.5]){
   const direction={x:Math.sin(yaw+offset),z:Math.cos(yaw+offset)};
   let from={x:direction.x*4,z:direction.z*4},blocked=false;
   for(let d=3.95;d>.01;d-=.05){
     const to={x:direction.x*d,z:direction.z*d};
     if(wildlifeBodyContact(from,to,0)){
       removeWildlifeBody(token);setWildlifeBody(token,body);
       assert.ok(bumpWildlifeBody(body,4000));
       const impact=takeWildlifeImpact();assert.ok(impact);
       const shove=chooseWildlifeShove(from,impact,(x,z)=>!wildlifeBodyBlocks(body,from,{x,z},0),1,impact.strength);
       assert.ok(Math.hypot(shove.x,shove.z)>0,kind+" safe shove");
       assert.ok(!wildlifeBodyTouches(body,{x:from.x+shove.x,z:from.z+shove.z},0));
       finishWildlifeImpact();assert.ok(!bumpWildlifeBody(body,4100));blocked=true;bumpChecks++;break;
     }
     from=to;
   }
   assert.ok(blocked,kind+" side or rear contact");
 }
 assert.ok(!queueWildlifeBodyImpact(token,{...body,guardian:{x:10,z:10}},9000));
 assert.ok(!queueWildlifeBodyImpact(token,{...body,pup:true},9000));
 for(const carYaw of [0,Math.PI/2,Math.PI,Math.PI*1.5]){
   const car={x:0,z:0,yaw:carYaw};
   assert.ok(wildlifeBodyTouchesVehicle(body,car,1.8,4,0,1.5),kind+" direct vehicle hit");
   assert.ok(!wildlifeBodyTouchesVehicle(body,{...car,x:10},1.8,4,0,1.5),kind+" near miss");
   assert.ok(!wildlifeBodyTouchesVehicle(body,car,1.8,4,5,1.5),kind+" different elevation");
   assert.equal(wildlifeVehicleContact(car,1.8,4,()=>0,1.5),body);
   vehicleChecks++;
 }
 removeWildlifeBody(token);clearWildlifeContact();
}
const goat={x:0,z:0,y:0,kind:"goat",yaw:0};
assert.ok(wildlifeBodyTouchesVehicle(goat,{x:1.20,z:0,yaw:0},1.8,4,0,1.5),"true flank hit");
assert.ok(!wildlifeBodyTouchesVehicle(goat,{x:1.22,z:0,yaw:0},1.8,4,0,1.5),"centimetre clearance near miss");
const drivingCode=readFileSync("src/components/scene/RentalDrivingControls.tsx","utf8");
assert.match(drivingCode,/if\(next.x<=WEST_HIGHWAY_START_X&&wildlifeVehicleContact/);
assert.match(drivingCode,/Object.assign\(p,restart\);setCarPose\(car.id,p\)/);
assert.match(drivingCode,/if\(!canDrive\(car,next\)\)\{speed.current=0/);
const {westRoadPose,westHighwayDrive}=await import("../src/lib/westHighway.ts");
for(const d of [20,12,30,8]){
 const r=westRoadPose(d);assert.ok(westHighwayDrive(r.x-r.tz*.97,r.z+r.tx*.97), "highway return lane");
}
console.log("PASS:",frontChecks,"front bump checks;",bumpChecks,"body bump/shove checks;",vehicleChecks,"vehicle collision checks; cooldown, pups and guardian exclusions; highway reset poses.");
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
