import assert from 'node:assert/strict';
import {registerHooks} from 'node:module';
import {existsSync} from 'node:fs';
registerHooks({resolve(s,c,n){if(s.startsWith(".")&&c.parentURL?.startsWith("file:")&&!/\.[a-z]+$/i.test(s)){const u=new URL(s+".ts",c.parentURL);if(existsSync(u))return n(u.href,c);}return n(s,c);}});
const g=await import('../src/lib/westGoldTrail.ts'),w=await import('../src/lib/westHighway.ts'),geo=await import('../src/lib/goldTrailGeometry.ts'),wc=await import('../src/lib/wildlifeContact.ts'),{wildlifeTraits,wildlifeRoute,wildlifePatrol,peacefulSpeed}=await import('../src/lib/wildlife.ts'),{appendWestSurfacePolygon}=await import('../src/lib/westSurfacePatch.ts');
for(const kind of Object.keys(wildlifeTraits)){
 for(const yaw of [0,Math.PI/2,Math.PI,Math.PI*1.5]){
  const b={kind,x:0,y:0,z:0,yaw};
  for(const [x,z] of [[0,1],[0,-1],[1,0],[-1,0]]){
   assert.ok(wc.wildlifeBodyBlocks(b,{x:x*3,z:z*3},{x:x*.08,z:z*.08},0),kind+' side/rear');
   assert.ok(!wc.wildlifeBodyBlocks(b,{x:x*.08,z:z*.08},{x:x*3,z:z*3},0),kind+' escape');
   assert.ok(!wc.wildlifeBodyBlocks(b,{x:x*3,z:z*3},{x:x*.08,z:z*.08},5),kind+' separate floor');
  }
 }
}
const guard={kind:'bear',x:0,y:0,z:0,yaw:0,guardian:{x:0,z:15}};
assert.deepEqual(wc.caveGuardianReset(guard,-1),guard.guardian);
assert.equal(wc.caveGuardianReset(guard,1),null);
assert.equal(wc.caveGuardianReset(guard,0),null);
const owner=Symbol();wc.setWildlifeBody(owner,guard);assert.equal(wc.wildlifeBodyContact({x:3,z:0},{x:.05,z:0},0),guard);wc.removeWildlifeBody(owner);assert.equal(wc.wildlifeBodyContact({x:3,z:0},{x:.05,z:0},0),null);
let mainTriangles=0,junctionTriangles=0,junctionWorst=Infinity,bridgeWorst=Infinity,roadTriangles=0,dens=0;
function checkMesh(mesh,junction=false){
 for(let i=0;i<mesh.indices.length;i+=3){
  const [a,b,c]=mesh.indices.slice(i,i+3).map(k=>mesh.vertices[k]);
  assert.ok([a,b,c].every(v=>v&&Number.isFinite(v.y)&&Number.isFinite(v.x)&&Number.isFinite(v.z)));
  const x=(a.x+b.x+c.x)/3,z=(a.z+b.z+c.z)/3,y=(a.y+b.y+c.y)/3;
  const gap=y-g.goldSurface(x,z);
  if(junction){junctionTriangles++;junctionWorst=Math.min(junctionWorst,gap);}
  else if(a.bridge){bridgeWorst=Math.min(bridgeWorst,gap);}
  else{mainTriangles++;assert.ok(Math.abs(gap-geo.GOLD_GRAVEL_LIFT)<.0001,'main gravel crossed terrain '+gap);}
 }
}
for(let i=0;i<g.GOLD_COUNT;i++){
 const den=g.goldDen(i),bounds=den?geo.goldJunctionBounds(den):null;
 if(den){
  const route=wildlifeRoute(g.goldCavePatrol(den));
  const entrance=den.points[0];
  assert.ok(route.length>19&&entrance&&g.onGoldTrail(entrance.x,entrance.z));
  const far=route.points[0];assert.ok(far.z-den.z>21&&g.denDistance(den,far.x,far.z)<.001);
  assert.ok(g.goldCaveEyeView(den.x,den.z));
  assert.ok(g.goldCaveEyeView(den.x,den.z+4.5,true));
  assert.ok(!g.goldCaveEyeView(den.x,den.z+4.5,false));
  assert.ok(!g.goldCaveEyeView(den.x,den.z+6,true));
  assert.ok(!g.goldCaveEyeView(entrance.x,entrance.z,true));
  assert.equal(entrance.z,g.goldPath(entrance.x).z);
  assert.ok(g.goldFootDry(entrance.x,entrance.z)&&Math.hypot(den.x-entrance.x,den.z-entrance.z)>70);
  for(let t=0;t<35;t+=.25){const p=wildlifePatrol(route,t,peacefulSpeed[den.kind]);assert.ok(Number.isFinite(p.x)&&g.onGoldTrail(p.x,p.z)&&g.denDistance(den,p.x,p.z)<.001,den.id+' guard route');}
  const j=geo.goldJunctionMesh(den);checkMesh(j,true);dens++;
 }
 checkMesh(geo.goldMainTrailMesh(i,bounds));
 const {east,west}=g.goldSpan(i);
 for(let x=east;x>=west;x-=16){const p=g.goldPath(x);assert.ok(g.goldFootDry(x,p.z));}
 if(i%50===0)console.log('Checked trail section',i+1,'of',g.GOLD_COUNT);
}
for(let chunk=-1;chunk<=w.WEST_LAST_CHUNK;chunk++){
 const east=chunk<0?w.WEST_HIGHWAY_START_X:w.WEST_TERRAIN_START_X-chunk*w.WEST_CHUNK_LENGTH;
 const west=chunk<0?w.WEST_TERRAIN_START_X:east-w.WEST_CHUNK_LENGTH;
 const start=w.WEST_HIGHWAY_START_X-east,end=Math.min(w.WEST_ROADBLOCK_D,w.WEST_HIGHWAY_START_X-west);
 for(let d=start;d<end;d+=12){
  const b=Math.min(d+1.4,end),edge=(l,side)=>{const p=w.westRoadPose(l);return [p.x-p.tz*side*5.2,p.z+p.tx*side*5.2];};
  const pos=[],inds=[];appendWestSurfacePolygon([edge(d,-1),edge(b,-1),edge(b,1),edge(d,1)],.04,pos,inds);
  assert.ok(inds.length>0);
  for(let i=0;i<inds.length;i+=3){
   const pts=inds.slice(i,i+3).map(k=>pos.slice(k*3,k*3+3));
   const [x,y,z]=[0,1,2].map(k=>pts.reduce((sum,p)=>sum+p[k],0)/3);
   assert.ok(Math.abs(y-w.westTerrainSurface(x,z)-.04)<.0001,'highway pavement crossed terrain');
   roadTriangles++;
  }
 }
}
assert.equal(dens,96);
assert.ok(bridgeWorst>0,"bridge deck crossed terrain: "+bridgeWorst);
assert.ok(Math.abs(junctionWorst-geo.GOLD_GRAVEL_LIFT)<.0001,'junction gravel crossed terrain: '+junctionWorst);
console.log({trailSections:g.GOLD_COUNT,highwaySections:w.WEST_LAST_CHUNK+2,dens,mainTriangles,junctionTriangles,junctionWorst,bridgeWorst,roadTriangles});
