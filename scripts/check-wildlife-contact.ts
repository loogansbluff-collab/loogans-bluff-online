import {strict as assert} from "node:assert";
import {facesWildlife,chooseWildlifeShove,contactPose,shoveProgress,cameraShudder,CONTACT_IMPACT,CONTACT_END,SHAKE_DURATION,beginWildlifeContact,impactWildlifeContact,endWildlifeContact,takeWildlifeImpact,wildlifeBraced,clearWildlifeContact,finishWildlifeImpact,wildlifeContactProfile,pupShouldHide,pupCanEmerge} from "../src/lib/wildlifeContact";
const animal={x:0,z:0},player={x:0,z:-3.1};
assert.ok(facesWildlife(animal,0,player,{x:0,z:1}));
assert.ok(!facesWildlife(animal,0,player,{x:0,z:-1}));
assert.ok(!facesWildlife(animal,0,{x:3,z:0},{x:-1,z:0}));
assert.ok(!facesWildlife(animal,0,{x:0,z:-5},{x:0,z:1}));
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

for(const [kind,profile] of Object.entries(wildlifeContactProfile)){
 const at={x:0,z:-profile.reach*.95};
 assert.ok(facesWildlife(animal,0,at,{x:0,z:1},profile.reach),kind);
 assert.ok(!facesWildlife(animal,0,{x:0,z:-profile.reach-.1},{x:0,z:1},profile.reach),kind);
 const result=chooseWildlifeShove(at,animal,()=>true,1,profile.strength);
 assert.ok(Math.abs(Math.abs(result.x)-1.65*profile.strength)<.0001,kind);
}
assert.equal(Object.keys(wildlifeContactProfile).length,9);
assert.ok(pupShouldHide(3,true));assert.ok(!pupShouldHide(5,true));assert.ok(!pupCanEmerge(5,true));assert.ok(pupCanEmerge(9,true));
console.log("All nine adult species, scaled contact reach and shove, exclusive recovery, and pup retreat hysteresis passed.");
