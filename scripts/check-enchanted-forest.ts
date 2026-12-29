import assert from "node:assert/strict";
import { ADVENTURE_END_Z, ENCHANTED_START_Z, ENCHANTED_GROVE_Z, southRoute, routeAtZ, onSouthAdventure, southLandHeight, southAdventureHeight, enchantedForestBlend, enchantedSign, enchantedSignClearance, mountainWalkingLight, forestWeather, forestRecording, FOREST_RECORDING_SPAWN_Z, GOBLIN_HIDEOUT_Z, WITCH_DEN_Z, SPIRIT_POOL_Z, witchRitualSite, witchBodySite, witchContact, witchWarnings, witchFarewells, WITCH_RING_RADIUS, ritualCenter, advanceWitchEncounter, emptyWitchEncounter, WITCH_CONTACT_RADIUS, forestDens, forestDenPoint, forestDenWidth, DEN_MOUTH, DEN_END, forestDenTreeClearance, spiritPoolSite, forestPropBlocked } from "../src/lib/southAdventure";
import { isStreetBlocked } from "../src/lib/streetCollision";
import { clearWalkBoom, needsEyeView, WALK_BOOM } from "../src/lib/thirdPersonCamera";
import { flightGroundHeight } from "../src/lib/flightObstacles";
let samples=0, cameraSamples=0;
for(let i=1;i<southRoute.length;i++)assert.ok(southRoute[i].z>southRoute[i-1].z,"route must stay monotonic");
for(let z=ENCHANTED_START_Z-5;z<ADVENTURE_END_Z-1;z+=.5){
  const p=routeAtZ(z);
  for(const side of [-1,0,1]){
    const off=(p.width-.65)*side,x=p.x+p.nx*off,pz=p.z+p.nz*off;
    assert.ok(onSouthAdventure(x,pz), "walkable path "+z);
    assert.equal(isStreetBlocked(x,pz),forestPropBlocked(x,pz),"street collision "+z);
    assert.ok(Math.abs(southAdventureHeight(x,pz)-p.y)<.16,"path elevation "+z);
    assert.ok(southLandHeight(x,pz)<southAdventureHeight(x,pz),"terrain below path "+z);
    samples++;
  }
  if(z%2===0)for(let i=0;i<8;i++){
    const y=p.y+1.6;
    const boom=clearWalkBoom(p.x,p.z,i*Math.PI/4,(x,z,d)=>flightGroundHeight(x,z)>y+1.45*d/WALK_BOOM-.24);
    assert.ok(!needsEyeView(boom,false),"terrain camera fallback "+z);
    cameraSamples++;
  }
}
assert.ok(routeAtZ(ENCHANTED_GROVE_Z).width>5);
assert.equal(enchantedForestBlend(-125,ENCHANTED_START_Z-10),0);
assert.equal(enchantedForestBlend(-125,ENCHANTED_GROVE_Z),1);
assert.equal(enchantedForestBlend(-250,ENCHANTED_GROVE_Z),0);
assert.equal(onSouthAdventure(-125,ADVENTURE_END_Z+1),false);
assert.equal(onSouthAdventure(-170,ENCHANTED_GROVE_Z),false);
console.log({samples,cameraSamples,routeEnd:ADVENTURE_END_Z});

// Survey all board corners plus the ground under both posts. Sampling the
// footprint with a margin accounts for the terrain's 1.15 m triangulation.
const sign=enchantedSign, signGround=southLandHeight(sign.x,sign.z);
for(let u=-2.1;u<=2.11;u+=.15)for(let v=-.7;v<=.71;v+=.15){
  const x=sign.x+Math.cos(sign.yaw)*u+Math.sin(sign.yaw)*v;
  const z=sign.z-Math.sin(sign.yaw)*u+Math.cos(sign.yaw)*v;
  assert.ok(southLandHeight(x,z)<signGround+.35,"sign terrain clearance");
  assert.ok(enchantedSignClearance(x,z),"sign tree exclusion");
}
for(let z=ENCHANTED_START_Z-7;z<ADVENTURE_END_Z;z+=.25){
  const p=routeAtZ(z),magic=enchantedForestBlend(p.x,p.z),storm=forestWeather(p.x,p.z)*(1-magic);
  assert.ok(mountainWalkingLight(storm,magic)>=87.99,"walking light fades at "+z);
}
console.log("Entrance board clearance and continuous forest flashlight passed");

assert.ok(ADVENTURE_END_Z>SPIRIT_POOL_Z+10);
for(const z of [ENCHANTED_GROVE_Z,GOBLIN_HIDEOUT_Z,WITCH_DEN_Z,SPIRIT_POOL_Z]){
  const p=routeAtZ(z);
  assert.equal(isStreetBlocked(p.x,p.z),forestPropBlocked(p.x,p.z),"landmark collision matches props");
  assert.equal(enchantedForestBlend(p.x,p.z),1,"landmark lighting");
}
assert.ok(forestPropBlocked(witchRitualSite.x,witchRitualSite.z));
assert.ok(forestPropBlocked(spiritPoolSite.x,spiritPoolSite.z));
console.log("Landmarks connected, cauldron and pool solid");

const grove=routeAtZ(ENCHANTED_GROVE_Z);
assert.ok(Math.hypot((witchBodySite.x+witchRitualSite.x)/2-grove.x,(witchBodySite.z+witchRitualSite.z)/2-grove.z)<1e-9,"ritual pair exactly centered");
assert.ok(Math.hypot(witchBodySite.x-grove.x,witchBodySite.z-grove.z)+.48<2.2,"whole witch inside inner ring");
assert.ok(Math.hypot(witchRitualSite.x-grove.x,witchRitualSite.z-grove.z)+.94<2.2,"whole cauldron inside inner ring");
assert.ok(Math.hypot(witchRitualSite.x-witchBodySite.x,witchRitualSite.z-witchBodySite.z)>WITCH_CONTACT_RADIUS+1.28,"cauldron cannot block witch contact");
for(let z=ENCHANTED_GROVE_Z-6;z<=ENCHANTED_GROVE_Z+6;z+=.25){
  const p=routeAtZ(z),x=p.x-p.nx*2.1,pz=p.z-p.nz*2.1;
  assert.ok(onSouthAdventure(x,pz)&&!isStreetBlocked(x,pz),"clear bypass along opposite side of ring");
  assert.equal(witchContact(x,pz,false),false,"walking around is safe");
}

assert.ok(witchContact(witchBodySite.x,witchBodySite.z,false),"unprotected collision casts");
assert.equal(witchContact(witchBodySite.x,witchBodySite.z,true),false,"protected collision safe");
assert.equal(witchContact(witchRitualSite.x,witchRitualSite.z,false),false,"cauldron does not cast");
assert.equal(witchContact(witchBodySite.x+WITCH_CONTACT_RADIUS+.01,witchBodySite.z,false),false,"nearby but not touching");
assert.equal(new Set(Object.values(witchWarnings)).size,3);
assert.equal(new Set([...Object.values(witchWarnings),...Object.values(witchFarewells)]).size,6);
const point=(r:number)=>[ritualCenter.x+Math.sin(ritualCenter.yaw)*r,ritualCenter.z+Math.cos(ritualCenter.yaw)*r] as const;
let encounter=advanceWitchEncounter(emptyWitchEncounter,...point(WITCH_RING_RADIUS+.01),true,0);
assert.equal(encounter.greeting,null,"no greeting outside the candle ring");
encounter=advanceWitchEncounter(encounter,...point(WITCH_RING_RADIUS-.01),true,1);
assert.equal(encounter.greeting,"arrival");
assert.equal(encounter.until,6);
encounter=advanceWitchEncounter(encounter,...point(-(WITCH_RING_RADIUS-.01)),true,2);
assert.equal(encounter.greeting,"arrival","no repeat from walking across the same ring");
encounter=advanceWitchEncounter(encounter,...point(-(WITCH_RING_RADIUS+.7)),true,3);
assert.equal(encounter.inside,false);
assert.equal(encounter.greeting,"arrival","minimum reading time");
encounter=advanceWitchEncounter(encounter,...point(-(WITCH_RING_RADIUS+.7)),true,7);
assert.equal(encounter.greeting,null);
encounter=advanceWitchEncounter(encounter,...point(-(WITCH_RING_RADIUS-.01)),true,8);
assert.equal(encounter.greeting,"departure","returning from deep forest triggers farewell");
assert.equal(advanceWitchEncounter(encounter,...point(20),true,9).greeting,null,"clear warning after teleport");
assert.equal(advanceWitchEncounter(encounter,...point(0),false,9).greeting,null,"clear in vehicle or home");
for(const direction of [-1,1]){
  let e=emptyWitchEncounter;
  for(let distance=8;distance>=2;distance-=.1){
    const p=routeAtZ(ENCHANTED_GROVE_Z+direction*distance);
    e=advanceWitchEncounter(e,p.x,p.z,true,8-distance);
    if(e.greeting){
      assert.ok(Math.hypot(p.x-ritualCenter.x,p.z-ritualCenter.z)<=WITCH_RING_RADIUS);
      assert.equal(e.greeting,direction<0?"arrival":"departure","actual town/deep trail direction");
      break;
    }
  }
  assert.ok(e.greeting,"trail entry reaches the candle ring");
}


for(const [x,z] of [[-125,960],[-180,1050],[-60,1200]]){
  assert.ok(southLandHeight(x,z)>7,"backdrop land above ocean");
  assert.equal(onSouthAdventure(x,z),false,"scenery does not extend player bounds");
}
console.log("Witch position, spell protection and forest horizon passed");

// Both mouths sit well off the main route, with continuous legal movement
// from the junction down the branch to the hollow interior and back.
for(const den of forestDens){
  const mouth=forestDenPoint(den,DEN_MOUTH);
  assert.ok(Math.hypot(mouth.x-den.x,mouth.z-den.z)>=11.9);
  assert.ok(mouth.y<den.y-.8,"approach descends");
  for(let along=0;along<DEN_END-.4;along+=.15){
    for(const side of [0,-1,1]){
      const width=forestDenWidth(along),p=forestDenPoint(den,along,side*(width-.59));
      assert.ok(onSouthAdventure(p.x,p.z),den.id+" branch inaccessible "+along);
      assert.equal(isStreetBlocked(p.x,p.z),false,den.id+" branch blocked "+along);
      assert.ok(Math.abs(southAdventureHeight(p.x,p.z)-p.y)<.15,den.id+" branch elevation "+along);
      assert.ok(southLandHeight(p.x,p.z)<southAdventureHeight(p.x,p.z)+.02,den.id+" terrain intrudes "+along);
      if(along>2.5)assert.ok(forestDenTreeClearance(p.x,p.z),den.id+" branch tree clearance");
    }
  }
  const wall=forestDenPoint(den,16,6),end=forestDenPoint(den,DEN_END+1);
  assert.ok(southLandHeight(wall.x,wall.z)>mouth.y+2.4,"hill surrounds "+den.id);
  assert.equal(onSouthAdventure(wall.x,wall.z),false,"no hillside shortcut");
  assert.equal(onSouthAdventure(end.x,end.z),false,"cave back wall solid");
}
console.log("Hillside den approaches: descent, walkable entrance/interior, back wall, hill and tree clearance passed");

const recording=routeAtZ(FOREST_RECORDING_SPAWN_Z);
assert.ok(onSouthAdventure(recording.x,recording.z)&&!isStreetBlocked(recording.x,recording.z),"recording spawn walkable");
assert.ok(recording.z<enchantedSign.z,"spawn before entrance sign");
assert.equal(enchantedForestBlend(recording.x,recording.z),0,"normal public transition unchanged");
forestRecording.entrance=true;
assert.equal(enchantedForestBlend(recording.x,recording.z),1,"recording spawn after rain transition");
assert.equal(forestWeather(recording.x,recording.z)*(1-enchantedForestBlend(recording.x,recording.z)),0);
forestRecording.entrance=false;
console.log("Recording-only dry entrance spawn passed");
