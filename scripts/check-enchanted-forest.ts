import assert from "node:assert/strict";
import { ADVENTURE_END_Z, ENCHANTED_START_Z, ENCHANTED_GROVE_Z, southRoute, routeAtZ, onSouthAdventure, southLandHeight, southAdventureHeight, enchantedForestBlend } from "../src/lib/southAdventure";
import { isStreetBlocked } from "../src/lib/streetCollision";
import { clearWalkBoom, needsEyeView, WALK_BOOM } from "../src/lib/thirdPersonCamera";
import { flightGroundHeight } from "../src/lib/flightObstacles";
let samples=0, cameraSamples=0;
for(let i=1;i<southRoute.length;i++)assert.ok(southRoute[i].z>southRoute[i-1].z,"route must stay monotonic");
for(let z=ENCHANTED_START_Z-5;z<ADVENTURE_END_Z-1;z+=.5){
  const p=routeAtZ(z);
  for(const side of [-1,0,1]){
    const off=(p.width-.65)*side,x=p.x+p.nx*off,pz=p.z+p.nz*off;
    assert.ok(onSouthAdventure(x,pz), "walkable path "+z);
    assert.equal(isStreetBlocked(x,pz),false,"street collision "+z);
    assert.ok(Math.abs(southAdventureHeight(x,pz)-p.y)<.16,"path elevation "+z);
    assert.ok(southLandHeight(x,pz)<southAdventureHeight(x,pz),"terrain below path "+z);
    samples++;
  }
  if(z%2===0)for(let i=0;i<8;i++){
    const y=p.y+1.6;
    const boom=clearWalkBoom(p.x,p.z,i*Math.PI/4,(x,z,d)=>flightGroundHeight(x,z)>y+1.45*d/WALK_BOOM-.24);
    assert.ok(!needsEyeView(boom,false),"terrain camera fallback "+z);
    cameraSamples++;
  }
}
assert.ok(routeAtZ(ENCHANTED_GROVE_Z).width>5);
assert.equal(enchantedForestBlend(-125,ENCHANTED_START_Z-10),0);
assert.equal(enchantedForestBlend(-125,ENCHANTED_GROVE_Z),1);
assert.equal(enchantedForestBlend(-250,ENCHANTED_GROVE_Z),0);
assert.equal(onSouthAdventure(-125,ADVENTURE_END_Z+1),false);
assert.equal(onSouthAdventure(-170,ENCHANTED_GROVE_Z),false);
console.log({samples,cameraSamples,routeEnd:ADVENTURE_END_Z});
