import assert from "node:assert/strict";
import {validInventoryClaim,INVENTORY_TEST_ITEM} from "../src/lib/playerInventory.ts";
assert.equal(validInventoryClaim({itemKey:INVENTORY_TEST_ITEM.key}),true);
for(const payload of [null,{},[],{itemKey:"invented"},{itemKey:INVENTORY_TEST_ITEM.key,quantity:100},{itemKey:INVENTORY_TEST_ITEM.key,playerId:"someone"}])assert.equal(validInventoryClaim(payload),false);
console.log("Inventory pilot claim validation passed.");
