import assert from "node:assert/strict";
import {registerHooks} from "node:module";
registerHooks({resolve(specifier,context,nextResolve){return nextResolve(specifier==="../data/disposal"&&context.parentURL?.endsWith("/playerInventory.ts")?"../data/disposal.ts":specifier,context)}});
const {validInventoryClaim,DUMPSTER_CATALOG,INVENTORY_TEST_ITEM,inventoryDiscovery,inventoryItemBySource,INVENTORY_RATE_LIMIT,INVENTORY_RATE_WINDOW_SECONDS}=await import("../src/lib/playerInventory.ts");
assert.equal(DUMPSTER_CATALOG.length,75);
assert.equal(new Set(DUMPSTER_CATALOG.map(i=>i.key)).size,75);
assert.equal(new Set(DUMPSTER_CATALOG.map(i=>i.source)).size,75);
for(const item of DUMPSTER_CATALOG){assert.equal(validInventoryClaim({itemKey:item.key}),item);assert.equal(inventoryItemBySource(item.source),item);assert.equal(inventoryDiscovery(item.key,item.source),item);assert.ok(item.name&&item.model&&item.enabled);}
for(const payload of [null,{},[],{itemKey:"invented"},{itemKey:INVENTORY_TEST_ITEM.key,quantity:100},{itemKey:INVENTORY_TEST_ITEM.key,playerId:"someone"}])assert.equal(validInventoryClaim(payload),null);
assert.equal(INVENTORY_TEST_ITEM.name,"First-aid kit");
assert.equal(inventoryDiscovery("silver-stethoscope",INVENTORY_TEST_ITEM.source),INVENTORY_TEST_ITEM);
assert.equal(inventoryDiscovery("first-aid-kit","other"),undefined);
assert.equal(inventoryDiscovery("unknown",INVENTORY_TEST_ITEM.source),undefined);
assert.equal(INVENTORY_RATE_LIMIT,8);assert.equal(INVENTORY_RATE_WINDOW_SECONDS,60);
console.log("All 75 dumpster catalogue entries, claim validation, legacy discovery and rate configuration passed.");
