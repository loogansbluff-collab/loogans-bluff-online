import assert from "node:assert/strict";
import {registerHooks} from "node:module";
import {existsSync,readFileSync} from "node:fs";
registerHooks({resolve(s,c,n){
  if(s.startsWith(".")&&c.parentURL?.startsWith("file:")&&!/\.[a-z]+$/i.test(s)){
    const u=new URL(s+".ts",c.parentURL);if(existsSync(u))return n(u.href,c);
  }
  return n(s,c);
}});
const m=await import("../src/lib/westGoldTrail.ts");
const {WEST_UNITS_PER_KM,WEST_HIGHWAY_END_X}=await import("../src/lib/westHighway.ts");
const dens=Array.from({length:m.GOLD_COUNT},(_,i)=>m.goldDen(i)).filter(Boolean);
assert.equal(m.GOLD_END_X,WEST_HIGHWAY_END_X);
assert.equal(m.GOLD_DEN_COUNT,96);
assert.equal(dens.length,96);
assert.equal(new Set(dens.map(d=>d.id)).size,96);
assert.equal(new Set(m.GOLD_DEN_CHUNKS).size,96);
assert.equal(dens.filter(d=>d.kind==="bear").length,48);
assert.equal(dens.filter(d=>d.kind==="wolf").length,48);
assert.equal(m.goldDenByNumber(0),undefined);
assert.equal(m.goldDenByNumber(97),undefined);
assert.equal(m.goldDenByNumber(1.5),undefined);
const km=x=>(m.GOLD_START_X-x)/WEST_UNITS_PER_KM;
const total=km(m.GOLD_END_X);
assert.ok(total>770&&total<772);
assert.ok(km(dens[0].points[0].x)<1);
assert.ok(total-km(dens.at(-1).points[0].x)<3);
let min=Infinity,max=0,checked=0;
for(let i=0;i<dens.length;i++){
  const d=dens[i],chunk=m.GOLD_DEN_CHUNKS[i],span=m.goldSpan(chunk);
  assert.equal(m.goldDenByNumber(i+1),d);
  const bounds={west:Math.min(...d.samples.map(p=>p.x))-12,east:Math.max(...d.samples.map(p=>p.x))+12};
  assert.ok(bounds.west>span.west&&bounds.east<span.east,"Junction stays within terrain chunk");
  assert.ok(d.z>m.GOLD_NORTH+15&&d.z<-650,"Den inside wildlife loading region");
  assert.ok(m.inGoldTerrain(d.x,d.z));
  assert.ok(Number.isFinite(m.goldSurface(d.x,d.z)));
  assert.ok(m.goldFootDry(d.x,d.z)&&m.onGoldTrail(d.x,d.z),"Cave chamber is accessible");
  for(const p of d.samples){
    assert.ok(m.inGoldTerrain(p.x,p.z));
    assert.ok(m.onGoldTrail(p.x,p.z),d.id+" route sample not walkable");
    checked++;
  }
  if(i){
    const gap=km(d.points[0].x)-km(dens[i-1].points[0].x);
    min=Math.min(min,gap);max=Math.max(max,gap);
    assert.ok(gap>=6&&gap<8.5);
  }
}
const page=readFileSync("src/app/page.tsx","utf8");
assert.match(page,/goldDenByNumber\(wildlife==="bear"\?1:2\)/);
assert.match(page,/cave!==null&&process.env.NEXT_PUBLIC_VERCEL_ENV!=="production"/);
console.log(`PASS: 96 unique caves over ${total.toFixed(1)} km; ${min.toFixed(2)}–${max.toFixed(2)} km spacing; ${checked} walkable centreline samples and 96 chambers; preview-only indexed cave spawn.`);
