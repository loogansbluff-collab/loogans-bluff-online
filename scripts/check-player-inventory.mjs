import assert from "node:assert/strict";
import {registerHooks} from "node:module";
registerHooks({resolve(specifier,context,nextResolve){return nextResolve(specifier==="../data/disposal"&&context.parentURL?.endsWith("/playerInventory.ts")?"../data/disposal.ts":specifier,context)}});
const {validInventoryClaim,inventoryAttempt,inventoryToolMatches,DUMPSTER_CATALOG,INVENTORY_TEST_ITEM,inventoryDiscovery,inventoryItemBySource,INVENTORY_RATE_LIMIT,INVENTORY_RATE_WINDOW_SECONDS}=await import("../src/lib/playerInventory.ts");
assert.equal(DUMPSTER_CATALOG.length,75);
assert.equal(new Set(DUMPSTER_CATALOG.map(i=>i.key)).size,75);
assert.equal(new Set(DUMPSTER_CATALOG.map(i=>i.source)).size,75);
const characters=["larry","barry","garry"];
let permitted=0,rejected=0;
for(const item of DUMPSTER_CATALOG){
  assert.equal(inventoryItemBySource(item.source),item);
  assert.equal(inventoryDiscovery(item.key,item.source),item);
  assert.ok(item.name&&item.model&&item.enabled);
  let matches=0;
  for(const character of characters)for(const side of [-1,1]){
    const expected=item.character===character&&item.toolSide===side;
    assert.equal(inventoryToolMatches(item,character,side),expected);
    assert.equal(inventoryAttempt({itemKey:item.key,character,side})?.item,item);
    assert.equal(validInventoryClaim({itemKey:item.key,character,side}),expected?item:null);
    if(expected){matches++;permitted++;}else rejected++;
  }
  assert.equal(matches,1);
  assert.equal(validInventoryClaim({itemKey:item.key}),null);
  assert.equal(inventoryAttempt({itemKey:item.key}),null);
}
assert.equal(permitted,75);
assert.equal(rejected,375);
for(const character of characters){
  for(const side of [-1,1])assert.ok(DUMPSTER_CATALOG.some(i=>i.character===character&&i.toolSide===side));
}
const kit=INVENTORY_TEST_ITEM;
assert.equal(kit.character,"larry");
assert.equal(kit.toolSide,-1);
assert.equal(inventoryToolMatches({...kit,enabled:false},"larry",-1),false);
for(const payload of [null,{},[],{itemKey:"invented",character:"larry",side:-1},{itemKey:kit.key,character:"larry",side:"-1"},{itemKey:kit.key,character:"larry",side:-1,quantity:100},{itemKey:kit.key,character:"larry",side:-1,playerId:"someone"},{itemKey:kit.key,character:"larry"},{itemKey:kit.key,side:-1}])assert.equal(validInventoryClaim(payload),null);
assert.equal(INVENTORY_TEST_ITEM.name,"First-aid kit");
assert.equal(inventoryDiscovery("silver-stethoscope",INVENTORY_TEST_ITEM.source),INVENTORY_TEST_ITEM);
assert.equal(inventoryDiscovery("first-aid-kit","other"),undefined);
assert.equal(inventoryDiscovery("unknown",INVENTORY_TEST_ITEM.source),undefined);
assert.equal(INVENTORY_RATE_LIMIT,8);assert.equal(INVENTORY_RATE_WINDOW_SECONDS,60);
console.log("All 450 character/tool combinations checked: 75 permitted, 375 rejected. Legacy discoveries and rate configuration passed.");
