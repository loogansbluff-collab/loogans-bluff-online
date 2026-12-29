import assert from "node:assert/strict";
import {forestSpeechPosition} from "../src/lib/forestSpeech";
for(const [w,h,bw,bh] of [[1280,720,250,90],[360,640,250,130],[640,360,250,115]]){
  for(const behind of [false,true])for(const nx of [-3,-1,0,1,3])for(const ny of [-3,-1,0,1,3]){
    const p=forestSpeechPosition(nx,ny,behind,w,h,bw,bh);
    assert.ok(p.x-bw/2>=12&&p.x+bw/2<=w-12);
    assert.ok(p.y-bh-9>=12&&p.y<=h-12);
  }
  const p=forestSpeechPosition(0,0,false,w,h,bw,bh);
  assert.equal(p.x,w/2);assert.equal(p.y,h/2);
}
console.log("Speech bubble head anchoring and viewport clamps passed");
