import assert from "node:assert/strict";
import {validInventoryClaim,INVENTORY_TEST_ITEM,isInventoryTestDiscovery} from "../src/lib/playerInventory.ts";
assert.equal(validInventoryClaim({itemKey:INVENTORY_TEST_ITEM.key}),true);
for(const payload of [null,{},[],{itemKey:"invented"},{itemKey:INVENTORY_TEST_ITEM.key,quantity:100},{itemKey:INVENTORY_TEST_ITEM.key,playerId:"someone"}])assert.equal(validInventoryClaim(payload),false);
console.log("Inventory pilot claim validation passed.");

assert.equal(INVENTORY_TEST_ITEM.name,"First-aid kit");
assert.equal(isInventoryTestDiscovery("silver-stethoscope",INVENTORY_TEST_ITEM.source),true);
assert.equal(isInventoryTestDiscovery("first-aid-kit",INVENTORY_TEST_ITEM.source),true);
assert.equal(isInventoryTestDiscovery("first-aid-kit","other"),false);
assert.equal(isInventoryTestDiscovery("unknown",INVENTORY_TEST_ITEM.source),false);
console.log("Original discovery compatibility passed.");
