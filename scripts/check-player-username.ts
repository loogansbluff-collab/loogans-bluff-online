import assert from "node:assert/strict";
import {usernameError} from "../src/lib/playerUsername";
for(const name of ["LoogansBoss","Larry_123","ABC","a".repeat(20)])assert.equal(usernameError(name),null);
for(const name of ["ab","a".repeat(21),"with space","hello!","Admin123","MOD_99","looganstv","fuck123"])assert.notEqual(usernameError(name),null);
console.log("Username validation passed.");
