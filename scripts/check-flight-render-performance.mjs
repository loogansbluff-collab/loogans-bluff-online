import assert from "node:assert/strict";
import {createRequire} from "node:module";
import path from "node:path";
import fs from "node:fs";
const require=createRequire(import.meta.url),Module=require("node:module"),ts=require("typescript");
const root=process.cwd(),resolve=Module._resolveFilename;
Module._resolveFilename=function(specifier,...args){
  if(specifier.startsWith("@/")){
    const candidate=path.join(root,"src",specifier.slice(2));
    specifier=fs.existsSync(candidate+".ts")?candidate+".ts":candidate;
  }
  return resolve.call(this,specifier,...args);
};
require.extensions[".ts"]=(module,filename)=>module._compile(ts.transpileModule(fs.readFileSync(filename,"utf8"),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,esModuleInterop:true}}).outputText,filename);
const g=require("../src/lib/westGoldTrail.ts"),p=require("../src/lib/goldTrailRenderPolicy.ts");
const f=require("../src/lib/flightObstacles.ts");
const clamp=v=>Math.max(0,Math.min(1,v));
function referenceSurface(x,z){
  if(!g.inGoldTerrain(x,z))return 0;
  const {east,west}=g.goldSpan(g.goldSection(x)),n=Math.ceil((east-west)/g.GOLD_STEP),step=(east-west)/n;
  const k=Math.min(n-1,Math.max(0,Math.floor((east-x)/step))),x0=east-k*step,x1=x0-step;
  const j=Math.min((g.GOLD_SOUTH-g.GOLD_NORTH)/g.GOLD_STEP-1,Math.max(0,Math.floor((z-g.GOLD_NORTH)/g.GOLD_STEP)));
  const z0=g.GOLD_NORTH+j*g.GOLD_STEP,z1=z0+g.GOLD_STEP,u=clamp((x0-x)/step),v=clamp((z-z0)/g.GOLD_STEP);
  const a=g.goldRawHeight(x0,z0),b=g.goldRawHeight(x1,z0),c=g.goldRawHeight(x0,z1),d=g.goldRawHeight(x1,z1);
  return u+v<=1?a+(b-a)*u+(c-a)*v:d+(c-d)*(1-u)+(b-d)*(1-v);
}
let checked=0;
for(let i=1;i<=96;i++){
 const den=g.goldDenByNumber(i);assert.ok(den);
 for(const q of [den,...den.points,...g.goldCavePatrol(den)]){
  assert.ok(Math.abs(g.goldSurface(q.x,q.z)-referenceSurface(q.x,q.z))<1e-7,den.id);checked++;
 }
}
for(const i of [0,1,10,g.GOLD_COUNT-2,g.GOLD_COUNT-1]){
 const {east,west}=g.goldSpan(i);
 for(const u of [.001,.24,.5,.99])for(const z of [g.GOLD_NORTH+.1,-1200,-700,g.GOLD_SOUTH-.1]){
  const x=east-(east-west)*u;assert.ok(Math.abs(g.goldSurface(x,z)-referenceSurface(x,z))<1e-7);checked++;
 }
}
assert.equal(p.goldTrailNeedsDetail(0,false),false);
assert.equal(p.goldTrailNeedsDetail(0,true),false);
assert.equal(p.goldTrailNeedsDetail(g.GOLD_SOUTH+510,false),false);
assert.equal(p.goldTrailNeedsDetail(g.GOLD_SOUTH+510,true),true);
assert.equal(p.goldTrailNeedsDetail(g.GOLD_NORTH+10,false),true);
assert.equal(p.goldTrailFullRadius(true,false),5);assert.equal(p.goldTrailFullRadius(true,true),3);assert.equal(p.goldTrailFullRadius(false,true),-1);
const wanted=p.goldTrailWantedChunks(50,3,g.GOLD_COUNT);let full=[];
assert.deepEqual(p.stepGoldTrailChunks(full,wanted,50,true),[50]);
for(let i=0;i<wanted.length;i++){const next=p.stepGoldTrailChunks(full,wanted,50,true);assert.equal(next.length,full.length+1);full=next;}
assert.deepEqual(full,wanted);
assert.equal(p.stepGoldTrailChunks(full,wanted,50,true),full);
assert.deepEqual(p.stepGoldTrailChunks([],wanted,50,false),wanted);
assert.equal(p.stepGoldTrailChunks(full,[],50,true).length,full.length-1);

assert.equal(p.goldTrailLiveWildlife(50,false),true);assert.equal(p.goldTrailLiveWildlife(70,false),false);assert.equal(p.goldTrailLiveWildlife(70,true),true);assert.equal(p.goldTrailLiveWildlife(86,true),false);
const den=g.goldDenByNumber(1);
function referenceWarning(point,velocity,heading,kind){
 if(f.flightObstacleAt(point,heading,3,kind))return true;
 const speed=Math.hypot(velocity.x,velocity.y,velocity.z);if(speed<.1)return false;
 const steps=Math.max(1,Math.ceil(speed*2/5));
 for(let i=1;i<=steps;i++){
  const t=2*i/steps,x=point.x+velocity.x*t,z=point.z+velocity.z*t;
  const y=Math.max(point.y+velocity.y*t,f.protectedFlightFloor(x,z));
  if(f.flightObstacleAt({x,y,z},heading,3,kind))return true;
 }
 return false;
}
for(const kind of ["helicopter","gyro"])for(const [point,velocity,heading] of [
 [{x:den.x,y:den.y+100,z:den.z},{x:-233,y:0,z:0},Math.PI/2],
 [{x:den.x,y:den.y+1,z:den.z},{x:0,y:0,z:0},0],
 [{x:0,y:180,z:0},{x:-233,y:-9,z:0},Math.PI/2],
 [{x:0,y:2,z:0},{x:0,y:0,z:12},Math.PI]
]){
 const scan=f.beginFlightWarningScan(point,velocity,heading,kind);let result=null,calls=0;
 while(result===null){const before=scan.next;result=f.advanceFlightWarningScan(scan,12);assert.ok(scan.next-before<=12);assert.ok(++calls<=20);}
 assert.equal(result,referenceWarning(point,velocity,heading,kind));assert.equal(result,f.approachingFlightObstacle(point,velocity,heading,kind));
}
const samples=Array.from({length:15000},(_,i)=>({x:den.x+(i%64)*.12,z:den.z+Math.floor(i/64)%64*.12}));
let t=performance.now();for(const q of samples)referenceSurface(q.x,q.z);const rawMs=performance.now()-t;
for(const q of samples)g.goldSurface(q.x,q.z);
t=performance.now();for(const q of samples)g.goldSurface(q.x,q.z);const cachedMs=performance.now()-t;
console.log({checked,rawMs:Math.round(rawMs),cachedMs:Math.round(cachedMs),speedup:(rawMs/cachedMs).toFixed(1),warningBudget:12});
console.log("All 96 cave route heights, terrain detail hysteresis and incremental warning scan match the original geometry and collision queries.");
