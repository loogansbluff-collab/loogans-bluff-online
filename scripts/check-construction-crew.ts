import { strict as assert } from "node:assert";
import { constructionCrew,constructionPose,constructionConversation } from "../src/lib/constructionCrew";
const activities={hammer:["hammer","walk"],boards:["lift","carry","drop","walk"],mixer:["mix","walk"]};
assert.equal(new Set(constructionCrew.flatMap(m=>[...m.jokes])).size,9);
for(const member of constructionCrew){
 const seen=new Set<string>();
 for(let t=0;t<45;t+=.05){
  const pose=constructionPose(member.job,t);seen.add(pose.activity);
  assert.ok([pose.x,pose.z,pose.yaw,pose.motion,pose.board].every(Number.isFinite));
  assert.ok(pose.board>=-1&&pose.board<=1);
  assert.ok(pose.x>=-3&&pose.x<=7&&pose.z>=0&&pose.z<=4);
 }
 for(const action of activities[member.job])assert.ok(seen.has(action),member.job+" missing "+action);
}
const positions=[{x:0,z:0},{x:7,z:0},{x:7,z:7}];
assert.equal(constructionConversation(positions,null,1,0),0);
assert.equal(constructionConversation(positions,0,2.8,0),0);
assert.equal(constructionConversation(positions,0,3.6,0),null);
assert.equal(constructionConversation(positions,null,7,1),1);
assert.equal(constructionConversation(positions,1,7,7),2);
console.log("Construction crew: 3 job loops, 9 unique jokes, approach and leave radii passed.");
