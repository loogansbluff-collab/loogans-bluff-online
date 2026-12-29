import assert from "node:assert/strict";
import { Vector3 } from "three";
import { airportTrailSections,AIRPORT_PATH_WIDTH } from "../src/lib/airportFootpath";
import { footpathRibbon } from "../src/lib/footpathRibbon";
import { avatarIdlePose,IDLE_DELAY,IDLE_INTERVAL } from "../src/lib/avatarIdle";
import { makeAvatarArmSolver } from "../src/lib/avatarArmPose";
type Point={x:number;z:number};
const area=(a:Point,b:Point,c:Point)=>(b.x-a.x)*(c.z-a.z)-(b.z-a.z)*(c.x-a.x);
let triangles=0;
for(const path of airportTrailSections){
  const edges=footpathRibbon(path,AIRPORT_PATH_WIDTH/2);
  assert.ok(edges.length>=2);
  for(let i=0;i<edges.length-1;i++){
    const a=edges[i].left,b=edges[i].right,c=edges[i+1].left,d=edges[i+1].right;
    assert.ok(area(a,c,b)<-1e-5,"path ribbon has a folded first triangle");
    assert.ok(area(b,c,d)<-1e-5,"path ribbon has a folded second triangle");
    triangles+=2;
  }
}
assert.equal(avatarIdlePose(0).headYaw,0);
assert.equal(avatarIdlePose(IDLE_DELAY-.01).scratch,0);
const left=avatarIdlePose(IDLE_DELAY+1.3),rightScratch=avatarIdlePose(IDLE_DELAY+IDLE_INTERVAL+1.3),leftScratch=avatarIdlePose(IDLE_DELAY+2*IDLE_INTERVAL+1.3);
assert.ok(left.headYaw>1.5&&left.scratch===0);
assert.ok(rightScratch.headYaw< -1.5&&rightScratch.scratchSide===1&&rightScratch.scratch>.9);
assert.ok(leftScratch.headYaw>1.5&&leftScratch.scratchSide===-1&&leftScratch.scratch>.9);
let poses=0;
const solve=makeAvatarArmSolver();
for(const width of [.20,.23,.25])for(const side of [-1,1])for(let i=0;i<32;i++){
  const shoulder=new Vector3(side*(width+.026),1.33,.01),wiggle=Math.sin(i/32*2*Math.PI)*.018;
  const target=new Vector3(side*(width===.25?.205:.185),1.68+wiggle,-.035+wiggle*.7);
  const pose=solve(shoulder,target,side);
  const elbow=new Vector3(0,-.23,0).applyQuaternion(pose.shoulder).add(shoulder);
  const hand=new Vector3(0,-.20,0).applyQuaternion(pose.elbow).applyQuaternion(pose.shoulder).add(elbow);
  assert.ok(hand.distanceTo(target)<.006,"hand must reach its scratch target");
  assert.ok(side*(elbow.x-shoulder.x)>0,"elbow must bend outward");
  poses++;
}
console.log({triangles,poses,idle:"alternating left/right looks and opposite-hand scratches"});
