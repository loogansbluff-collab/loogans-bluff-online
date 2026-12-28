import { strict as assert } from "node:assert";
import { mooseAntler,mooseAntlerOutline,mooseBody,mooseHead,mooseFrontLeg,mooseRearLeg,mooseGait } from "../src/lib/mooseGeometry";
const box=mooseAntler.boundingBox!;
assert.ok(box.max.x>.9&&box.max.y>.5&&box.max.z-box.min.z>.3);
assert.ok(mooseAntlerOutline.length>=25);
const tips=mooseAntlerOutline.filter(([x,y],i,points)=>i>0&&i<points.length-1&&y>points[i-1][1]&&y>points[i+1][1]&&x>.25);
assert.ok(tips.length>=5);
for(const group of [mooseBody,mooseHead,mooseFrontLeg.top,mooseFrontLeg.bottom,mooseRearLeg.top,mooseRearLeg.bottom]){
 for(const part of group){assert.ok(part.geometry.attributes.position.count>0);assert.ok(Array.from(part.geometry.attributes.position.array).every(Number.isFinite));}
}
const tail=mooseBody.find(p=>p.color==="#3d2d22")!.geometry.boundingBox!;
assert.ok(tail.max.z-tail.min.z<.23);
for(let i=0;i<4;i++){assert.deepEqual(mooseGait(1,0,i),{hip:0,knee:0});for(let t=0;t<20;t+=.1){const p=mooseGait(t,1.6,i);assert.ok(Math.abs(p.hip)<=.34&&p.knee>=0&&p.knee<=.4);}}
console.log("Moose geometry: curved branching palms, finite meshes, stub tail and articulated gait passed.");
