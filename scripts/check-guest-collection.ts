import assert from "node:assert/strict";
import { GUEST_COLLECTION_MESSAGE, GUEST_COLLECTION_NOTICE_MS, useGameStore } from "../src/state/gameStore";

assert.equal(GUEST_COLLECTION_MESSAGE,"Create a free account to collect all items!");
assert.ok(GUEST_COLLECTION_NOTICE_MS>=4000);
const base=useGameStore.getState();
assert.equal(base.guestCollectionNoticeUntil,0);
for(const mode of ["street","interior"] as const){
  base.setMode(mode);
  for(const character of ["larry","barry","garry"] as const){
    base.setTestCharacter(character);
    const before=Date.now();
    assert.equal(base.requestCollection(),false);
    const after=useGameStore.getState();
    assert.ok(after.guestCollectionNoticeUntil>=before+GUEST_COLLECTION_NOTICE_MS);
    assert.equal(after.mode,mode);
    assert.equal(after.testCharacter,character);
    assert.deepEqual(after.forestGoods,[]);
    assert.deepEqual(after.claimedForestGoods,[]);
  }
}
for(const id of ["goblin-charm","goblin-token","goblin-relic"] as const){
  assert.equal(base.collectForestGood(id),false);
  assert.equal(base.collectForestGood(id),false);
}
assert.deepEqual(useGameStore.getState().forestGoods,[]);
assert.deepEqual(useGameStore.getState().claimedForestGoods,[]);
assert.equal(base.stealForestGood(),null);
console.log("Guest collection refusal: all characters, both modes, repeated forest pickups, no rewards, no state changes to movement.");
