import {strict as assert} from "node:assert";
import {facesWildlife,chooseWildlifeShove,contactPose,shoveProgress,cameraShudder,CONTACT_IMPACT,CONTACT_END,SHAKE_DURATION,beginWildlifeContact,impactWildlifeContact,endWildlifeContact,takeWildlifeImpact,wildlifeBraced,clearWildlifeContact,finishWildlifeImpact,wildlifeContactProfile,pupShouldHide,pupCanEmerge,wildlifeCanBump,wildlifeBodyTouches,wildlifeBodyBlocks,type WildlifeBody} from "../src/lib/wildlifeContact";
const animal={x:0,z:0},player={x:0,z:-3.1};
assert.ok(facesWildlife(animal,0,player,{x:0,z:1}));
assert.ok(!facesWildlife(animal,0,player,{x:0,z:-1}));
assert.ok(!facesWildlife(animal,0,{x:3,z:0},{x:-1,z:0}));
assert.ok(!facesWildlife(animal,0,{x:0,z:-5},{x:0,z:1},3.4));
const shove=chooseWildlifeShove(player,animal,()=>true);
assert.ok(Math.abs(shove.x)>1.5&&shove.z<0);
const blocked=chooseWildlifeShove(player,animal,x=>x>=0);
assert.ok(blocked.x>1.5);
assert.deepEqual(chooseWildlifeShove(player,animal,()=>false),{x:0,z:0});
assert.ok(contactPose(CONTACT_IMPACT).lunge>.99&&contactPose(CONTACT_IMPACT).lower>.99);
assert.deepEqual(contactPose(CONTACT_END),{lower:0,lunge:0});
assert.equal(shoveProgress(0),0);assert.equal(shoveProgress(1),1);
assert.ok(Math.abs(cameraShudder(0).x)>.03);assert.ok(Math.abs(cameraShudder(SHAKE_DURATION).x)<.001);
const token=Symbol();assert.ok(beginWildlifeContact(token,animal));assert.ok(wildlifeBraced());impactWildlifeContact(token);assert.deepEqual(takeWildlifeImpact(),{...animal,strength:1});impactWildlifeContact(token);assert.equal(takeWildlifeImpact(),null);endWildlifeContact(token);assert.ok(!wildlifeBraced());assert.ok(!beginWildlifeContact(Symbol(),animal));finishWildlifeImpact();assert.ok(beginWildlifeContact(Symbol(),animal));clearWildlifeContact();
console.log("Head-on contact, single impact, safe lateral shove, recoil, shake and reset passed.");

for(const kind of Object.keys(wildlifeContactProfile) as (keyof typeof wildlifeContactProfile)[]){
 const profile=wildlifeContactProfile[kind];
 const body:WildlifeBody={...animal,y:0,yaw:0,kind};
 const view={x:0,z:1};
 let at={x:0,z:-4};
 assert.ok(!wildlifeCanBump(body,at,view,0),kind+" distant player");
 while(at.z<0&&!wildlifeCanBump(body,at,view,0)){
  const next={x:0,z:at.z+.025};
  assert.ok(!wildlifeBodyBlocks(body,at,next,0),kind+" blocked before bump");
  at=next;
 }
 assert.ok(wildlifeCanBump(body,at,view,0),kind+" frontal contact");
 assert.ok(!wildlifeBodyTouches(body,at,0),kind+" avatar clearance");
 assert.ok(!wildlifeCanBump(body,at,{x:0,z:-1},0),kind+" facing away");
 const result=chooseWildlifeShove(at,animal,()=>true,1,profile.strength);
 assert.ok(Math.abs(Math.abs(result.x)-1.65*profile.strength)<.0001,kind);
}
assert.equal(Object.keys(wildlifeContactProfile).length,9);
assert.ok(pupShouldHide(3,true));assert.ok(!pupShouldHide(5,true));assert.ok(!pupCanEmerge(5,true));assert.ok(pupCanEmerge(9,true));
console.log("All nine adult species, shared body-boundary contact and scaled shove, exclusive recovery, and pup retreat hysteresis passed.");
