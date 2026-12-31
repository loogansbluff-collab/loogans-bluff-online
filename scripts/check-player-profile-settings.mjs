import assert from "node:assert/strict";
import {validateProfileSettings,BIO_LIMIT} from "../src/lib/playerProfileSettings.ts";
assert.deepEqual(validateProfileSettings({bio:"  Hello!  ",visibility:"private"}),{bio:"Hello!",visibility:"private"});
assert.deepEqual(validateProfileSettings({bio:"",visibility:"public"}),{bio:"",visibility:"public"});
assert.ok(validateProfileSettings({bio:"x".repeat(BIO_LIMIT),visibility:"private"}));
for(const value of [null,{}, {bio:"x".repeat(BIO_LIMIT+1),visibility:"public"},{bio:"Hi",visibility:"friends"},{bio:"Hi\u0000",visibility:"private"},{bio:42,visibility:"private"}])assert.equal(validateProfileSettings(value),null);
console.log("Profile settings validation passed.");
