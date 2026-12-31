import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { COLLECTIBLE_SHAKE_MS, collectibleShakeOffset } from "../src/lib/collectibleShake.ts";

assert.equal(COLLECTIBLE_SHAKE_MS, 3000);
const rest = [0, 0, 0];
for (const time of [-10, 0, 3000, 4000, NaN, Infinity])
  assert.deepEqual(collectibleShakeOffset(time), rest);
let earlyPeak=0, latePeak=0;
for (let time=1;time<3000;time+=1) {
  const [x,y,z] = collectibleShakeOffset(time);
  assert.equal(y,0, "no vertical movement");
  assert.ok(Math.abs(x)<=0.065 && Math.abs(z)<=0.027);
  if(time<500)earlyPeak=Math.max(earlyPeak,Math.abs(x));
  if(time>2500)latePeak=Math.max(latePeak,Math.abs(x));
}
assert.ok(earlyPeak>0.05);
assert.ok(latePeak>0.01 && latePeak<earlyPeak);
assert.deepEqual(collectibleShakeOffset(217),collectibleShakeOffset(217),"repeated hits use the same motion");

// Verify both production interaction sites start feedback before trying to save,
// and only listen to tool impacts, not mouse clicks. The inventory checks are separate.
for (const [path, event, start] of [
  ["src/components/scene/BluffDisposal.tsx","loogans-tool-impact","shakeStarted.current = performance.now();"],
  ["src/components/interior/ShopSearch.tsx","loogans-interior-impact","shakeStarts.current.set(target.current, performance.now());"],
  ["src/components/scene/MainStreetProps.tsx","loogans-tool-impact","shaking.current.set(target, performance.now());"],
]) {
  const source=readFileSync(path,"utf8");
  assert.ok(source.includes(start));
  const afterStart=source.slice(source.indexOf(start));
  assert.match(afterStart,/requestCollection\(/);
  assert.ok(afterStart.indexOf("requestCollection(")<afterStart.indexOf("addEventListener("));
  assert.ok(source.includes('addEventListener("'+event+'"'));
  assert.doesNotMatch(source,/addEventListener\(["']click["']|onClick\s*=/);
  assert.ok(source.includes("collectibleShakeOffset(elapsed)"));
}
console.log("PASS: 3-second bounded, damped shake; rest pose; all three tool-impact wiring checks.");
