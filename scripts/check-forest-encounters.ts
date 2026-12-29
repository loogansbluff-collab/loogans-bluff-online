import assert from "node:assert/strict";
import { forestBumpAttempt, updateForestDweller, removeForestDweller, takeForestBump, forestGoods, forestBumpLine, dwellerProfiles, chooseForestRecoil, type DwellerId } from "../src/lib/forestEncounters";
import { useGameStore } from "../src/state/gameStore";
import { routeAtZ,onSouthAdventure,forestPropBlocked } from "../src/lib/southAdventure";
const p=routeAtZ(759),x=p.x,z=p.z;
updateForestDweller(1,x,z,true,x+.9,z,0);
assert.equal(forestBumpAttempt(x+.9,z,x+.85,z,0).blocked,false);
assert.equal(forestBumpAttempt(x+.85,z,x+.77,z,0.1).fresh,true);
assert.ok(takeForestBump(1));
assert.equal(takeForestBump(1),null);
assert.equal(forestBumpAttempt(x+.85,z,x+.77,z,0.2).fresh,false,"one event per bump");
assert.equal(forestBumpAttempt(x+.77,z,x+.95,z,1).blocked,false,"retreat allowed");
updateForestDweller(1,x,z,true,x+2,z,4);
assert.equal(forestBumpAttempt(x+.85,z,x+.77,z,4.1).fresh,true,"rearm after retreat/cooldown");
removeForestDweller(1);
const state=useGameStore.getState();
assert.equal(state.stealForestGood(),null);
assert.equal(state.collectForestGood(forestGoods[1].id),true);
assert.equal(state.collectForestGood(forestGoods[1].id),false,"can't farm same pouch");
assert.equal(state.collectForestGood(forestGoods[2].id),true);
assert.equal(state.stealForestGood(),forestGoods[1].id);
assert.deepEqual(useGameStore.getState().forestGoods,[forestGoods[2].id]);
assert.equal(state.collectForestGood(forestGoods[1].id),false,"stolen pouch remains collected");
assert.equal(state.stealForestGood(),forestGoods[2].id);
assert.equal(state.stealForestGood(),null);
assert.equal(dwellerProfiles[0].steals,false);assert.equal(dwellerProfiles[2].steals,false);
for(const id of [1,3,4] as const){
  assert.equal(dwellerProfiles[id].steals,true);
  assert.ok(forestBumpLine(id,"garry","goblin-charm").includes("Goblin charm"));
  assert.ok(!forestBumpLine(id,"garry",null).includes("Goblin charm"));
}
const lines=([0,1,2,3,4] as DwellerId[]).map(id=>forestBumpLine(id,"larry",null));
assert.equal(new Set(lines).size,5);
for(const good of forestGoods){assert.ok(onSouthAdventure(good.x,good.z));assert.ok(!forestPropBlocked(good.x,good.z));}
const d=chooseForestRecoil(x,z,x+.8,z);assert.ok(Math.hypot(d.x,d.z)>.2);assert.ok(onSouthAdventure(x+d.x,z+d.z));
console.log("Forest encounters: collision, retreat, cooldown, unique dialogue, pickup and one-item theft passed");
