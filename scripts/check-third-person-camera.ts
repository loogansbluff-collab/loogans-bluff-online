import assert from "node:assert/strict";
import { clearWalkBoom, MIN_WALK_BOOM, WALK_BOOM } from "../src/lib/thirdPersonCamera";

const clear = clearWalkBoom(0, 0, 0, () => false);
assert.ok(Math.abs(clear - WALK_BOOM) < 1e-8);
const wall = clearWalkBoom(0, 0, 0, (_, z) => z >= 3.2);
assert.ok(wall >= MIN_WALK_BOOM && wall < 3.2);
assert.ok(clearWalkBoom(0, 0, 0, (_, z) => z >= 1.5) < MIN_WALK_BOOM);
assert.ok(clearWalkBoom(0, 0, Math.PI / 2, (x) => x >= 2) < MIN_WALK_BOOM);
assert.equal(clearWalkBoom(0, 0, Math.PI, () => true), 0);
console.log("Third-person camera boom checks passed");
