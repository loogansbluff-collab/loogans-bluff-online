import assert from "node:assert/strict";
import { townData } from "../src/data/town";
import { flightAreaBlocked } from "../src/lib/flightSceneObstacles";
import { flightGroundHeight } from "../src/lib/flightObstacles";
import { hospitalCameraBlocked,hospitalCameraProfile } from "../src/lib/hospitalCamera";
import { compactWalkPose,HOSPITAL_WALK_PROFILE,HOSPITAL_ROOF_PROFILE,HOSPITAL_APPROACH_PROFILE,OUTDOOR_WALK_PROFILE } from "../src/lib/thirdPersonCamera";
import { HOSPITAL_X,HOSPITAL_Z,HOSPITAL_ROOF_Y,HOSPITAL_GROUND_ARRIVAL,HOSPITAL_ROOF_ARRIVAL,hospitalGroundSurface,hospitalRoofWalk,hospitalPilotExit } from "../src/lib/hospitalInterior";
const eye=townData.streetSpawn[1];
assert.equal(hospitalCameraProfile(0,eye,46),OUTDOOR_WALK_PROFILE);
assert.equal(hospitalCameraProfile(HOSPITAL_X,eye+.08,HOSPITAL_Z),HOSPITAL_WALK_PROFILE);
assert.equal(hospitalCameraProfile(HOSPITAL_X,eye+HOSPITAL_ROOF_Y,HOSPITAL_Z),HOSPITAL_ROOF_PROFILE);
// The original solid aviation volume still exists, but walking uses detailed walls.
assert.equal(flightAreaBlocked(HOSPITAL_X,HOSPITAL_Z,.24,1.5,2),true);
assert.equal(flightAreaBlocked(HOSPITAL_X,HOSPITAL_Z,.24,1.5,2,true),false);
assert.equal(hospitalCameraBlocked(HOSPITAL_X+15.86,HOSPITAL_Z,.24,1.5,2,HOSPITAL_X,eye,HOSPITAL_Z,true),true);
assert.equal(hospitalCameraBlocked(HOSPITAL_X,HOSPITAL_Z,.24,1.5,2,HOSPITAL_X,eye,HOSPITAL_Z,true),false);
function check(x:number,z:number,y:number,yaw:number){
 const p=hospitalCameraProfile(x,y,z);
 assert.notEqual(p,OUTDOOR_WALK_PROFILE);
 const blocked=(a:number,b:number,d:number)=>{
   const h=y+p.lift*d/p.maxBoom;
   return flightAreaBlocked(a,b,.24,h-.24,h+.24,true)||hospitalCameraBlocked(a,b,.24,h-.24,h+.24,x,y,z,true)||flightGroundHeight(a,b)>h-.24;
 };
 const pose=compactWalkPose(x,z,yaw,0,p,blocked);
 return pose.distance;
}
const points=[
 {name:"entrance",x:HOSPITAL_X,z:HOSPITAL_Z+8.7,y:eye+.08,yaw:0},
 {name:"lobby",x:HOSPITAL_X,z:HOSPITAL_Z+4,y:eye+.08,yaw:0},
 {name:"ground elevator arrival",...HOSPITAL_GROUND_ARRIVAL,y:eye+.08},
 {name:"rooftop elevator arrival",...HOSPITAL_ROOF_ARRIVAL,y:eye+HOSPITAL_ROOF_Y},
 {name:"aircraft exit/boarding area",...hospitalPilotExit(),y:eye+HOSPITAL_ROOF_Y},
];
for(const p of points){const d=check(p.x,p.z,p.y,p.yaw);console.log(p.name,d);assert.ok(d>=1.6,p.name+" must have third-person clearance");}
for(const level of ["ground","roof"] as const){
 let tested=0,short=0,min=Infinity;
 for(let x=-15;x<=15;x+=.75)for(let z=-8.25;z<=9;z+=.75){
  const wx=HOSPITAL_X+x,wz=HOSPITAL_Z+z;
  if(level==="ground"?hospitalGroundSurface(wx,wz)!==true:!hospitalRoofWalk(wx,wz))continue;
  for(let i=0;i<8;i++){
   const d=check(wx,wz,eye+(level==="ground"?.08:HOSPITAL_ROOF_Y),i*Math.PI/4);
   tested++;if(d<1.35)short++; min=Math.min(min,d);
  }
 }
 console.log(level,{tested,short,min});
 assert.ok(short/tested<.03,level+" must retain full-body view at almost every surveyed position");
}


// Emergency and outpatient doors stay locked. A full 360-degree turn near
// each service door, all the way out to the parking lot, must keep the body.
let approachChecks=0;
for(const door of [-10,0,10]){
  for(let z=9.4;z<=18.65;z+=.25)for(let lateral=-1;lateral<=1;lateral+=.5){
    for(let i=0;i<16;i++){
      const x=HOSPITAL_X+door+lateral,wz=HOSPITAL_Z+z;
      const y=eye+(door===10?.35:0);
      const profile=hospitalCameraProfile(x,y,wz);
      assert.ok(profile===HOSPITAL_WALK_PROFILE||profile===HOSPITAL_APPROACH_PROFILE);
      assert.ok(check(x,wz,y,i*Math.PI/8)>=1.6,"service-door turn must remain third person");
      approachChecks++;
    }
  }
}
console.log({approachChecks});
