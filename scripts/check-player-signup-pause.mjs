// No database writes or real sign-ins. Exercise the actual Auth.js callbacks
// against simulated existing and new Google identities.
import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import { pathToFileURL } from "node:url";
import { resolve } from "node:path";

const stub = source => "data:text/javascript," + encodeURIComponent(source);
const authMock = stub("export default config => ({handlers:{},auth:()=>null,signIn:()=>{},signOut:()=>{},...((globalThis.signupCallbacks=config.callbacks),{})})");
const databaseMock = stub(`
  const db=globalThis.signupTestDb;
  export const googlePlayerExists=async subject=>db.ids.has(subject);
  export const signInExistingGooglePlayer=async subject=>{db.existing++;return db.ids.get(subject)??null};
  export const findOrCreateGooglePlayer=async subject=>{db.creates++;db.ids.set(subject,"created");return "created"};
  export const playerExists=async()=>true;
  export const getPlayerProfile=async()=>null;
`);
const consentMock = stub("export const readPlayerConsent=async()=>globalThis.signupTestDb.consent");
const hooks = registerHooks({resolve(specifier, context, next) {
  const mocks = {"server-only":stub(""),"next-auth":authMock,"next-auth/providers/google":stub("export default {}"),"@/lib/playerDatabase":databaseMock,"@/lib/playerConsent":consentMock,"@/lib/playerSignupPolicy":pathToFileURL(resolve("src/lib/playerSignupPolicy.ts")).href};
  return Object.hasOwn(mocks,specifier)?{url:mocks[specifier],shortCircuit:true}:next(specifier,context);
}});
globalThis.signupTestDb = {ids:new Map([["one","id-one"],["two","id-two"],["three","id-three"]]),existing:0,creates:0,consent:null};
for(const name of ["AUTH_GOOGLE_ID","AUTH_GOOGLE_SECRET","AUTH_SECRET","AUTH_URL","PLAYER_DATABASE_URL"])process.env[name]="mock";
const {playerSignupsOpen}=await import("../src/lib/playerSignupPolicy.ts");
await import("../src/lib/playerAuth.ts");
const {signIn,jwt}=globalThis.signupCallbacks, db=globalThis.signupTestDb;
const request=subject=>({token:{},account:{provider:"google",providerAccountId:subject},profile:{email_verified:true,email:"test@example.invalid"}});
for (const setting of [undefined,"false","invalid"]) {
  if(setting===undefined)delete process.env.PLAYER_SIGNUPS_OPEN;else process.env.PLAYER_SIGNUPS_OPEN=setting;
  assert.equal(playerSignupsOpen(),false);
  for(const consent of [null,{username:"Tester"}]) {
    db.consent=consent;
    for(const subject of ["one","two","three"]) {
      assert.equal(await signIn(request(subject)),true);
      assert.deepEqual(await jwt(request(subject)),{sub:"id-"+subject});
    }
    assert.equal(await signIn(request("new")),"/player-account?error=signups_closed");
    assert.equal(await jwt(request("new")),null);
    assert.equal(db.creates,0,"closed signups must never call creation");
  }
}
const bad=request("one");bad.profile.email_verified=false;
assert.equal(await signIn(bad),false);
assert.equal(await jwt(bad),null);
assert.deepEqual(await jwt({token:{sub:"id-one"}}),{sub:"id-one"});
process.env.PLAYER_SIGNUPS_OPEN="true";
assert.equal(playerSignupsOpen(),true);
db.consent=null;
assert.equal(await signIn(request("new")),false);
assert.equal(await jwt(request("new")),null);
db.consent={username:"Tester"};
assert.equal(await signIn(request("new")),true);
assert.deepEqual(await jwt(request("new")),{sub:"created"});
assert.equal(db.creates,1);
hooks.deregister();
console.log("PASS: 3 existing identities, closed/default/invalid setting, stale consent, direct callback, unverified identity, existing session, reopening and consent.");
