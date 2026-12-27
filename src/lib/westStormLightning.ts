// Each rainy 35 km weather band has its own palette and deterministic fork pattern.
const palettes=["#ff9145","#73bdff","#b28aff","#ffe078","#59e7d6","#f59bbd"] as const;
export function stormLightningColor(storm:number){return palettes[((storm%palettes.length)+palettes.length)%palettes.length];}
export type LightningSegment={ax:number;ay:number;bx:number;by:number;width:number};
export function stormBoltSegments(seed:number):LightningSegment[]{
  let state=seed|0;
  const random=()=>((state=(Math.imul(state,1664525)+1013904223)>>>0)/4294967296);
  const segments:LightningSegment[]=[],trunk:{x:number;y:number}[]=[{x:0,y:325}];
  for(let i=1;i<=12;i++){
    const p=trunk[i-1],q={x:p.x+(random()-.5)*68,y:325-i*23};
    segments.push({ax:p.x,ay:p.y,bx:q.x,by:q.y,width:1.65-i*.045});trunk.push(q);
  }
  for(let i=0;i<6;i++){
    const root=trunk[1+i*2],side=i%2===0?-1:1;
    let p=root;
    for(let j=0;j<4;j++){
      const q={x:p.x+side*(15+random()*33)+(random()-.5)*14,y:p.y-13-random()*23};
      segments.push({ax:p.x,ay:p.y,bx:q.x,by:q.y,width:.9-j*.13});
      if(j===1){
        const k={x:q.x-side*(11+random()*25),y:q.y-17-random()*12};
        const l={x:k.x+side*(random()-.3)*23,y:k.y-18};
        segments.push({ax:q.x,ay:q.y,bx:k.x,by:k.y,width:.42},{ax:k.x,ay:k.y,bx:l.x,by:l.y,width:.25});
      }
      p=q;
    }
  }
  return segments;
}
export type StormBurst={storm:number;started:number;next:number;serial:number;lastProgress:number;firstProgress:number;direction:number;lastMovedAt:number};
export const makeStormBurst=():StormBurst=>({storm:-1,started:-Infinity,next:Infinity,serial:0,lastProgress:0,firstProgress:0,direction:0,lastMovedAt:-Infinity});
// Spread the strikes through the geographical rain band rather than using
// a timer alone: enter, middle, and near the far edge in either direction.
// A hovering player still gets the three strikes at the minimum intervals.
export function advanceStormBurst(event:StormBurst,storm:number,progress:number,enteredRain:boolean,eligible:boolean,time:number){
  if(storm!==event.storm){
    Object.assign(event,makeStormBurst(),{storm,lastProgress:progress,lastMovedAt:time});
  }
  if(storm<0||event.serial>=3)return false;
  const movement=progress-event.lastProgress;
  if(Math.abs(movement)>.00005){
    event.lastMovedAt=time;
    if(event.serial===0||event.direction===0)event.direction=Math.sign(movement);
  }
  event.lastProgress=progress;
  if(!eligible){event.next=Infinity;return false;}
  if(!Number.isFinite(event.next)){
    if(!enteredRain)return false;
    event.next=time+(event.serial===0?.45:event.serial===1?3.35:3.65);
  }
  if(time<event.next||(event.serial===0&&!enteredRain))return false;
  if(event.serial>0&&event.direction!==0&&time-event.lastMovedAt<1.5){
    const along=event.direction>0?progress:1-progress;
    const first=event.direction>0?event.firstProgress:1-event.firstProgress;
    const target=event.serial===1?Math.max(.50,(first+.84)*.5):.84;
    if(along<target)return false;
  }
  if(event.serial===0)event.firstProgress=progress;
  event.started=time;event.serial++;
  event.next=event.serial===1?time+3.35:event.serial===2?time+3.65:Infinity;
  return true;
}
export function stormLightningPulse(age:number){
  if(age<0||age>=2.1)return {bolt:0,flash:0,shake:0};
  const rise=Math.min(1,age/.075);
  return {
    bolt:rise*Math.max(0,1-age/.88)**1.3,
    flash:rise*Math.max(0,1-age/2.1)**1.5,
    shake:age<.72?Math.sin(Math.PI*Math.min(1,age/.09)/2)*Math.max(0,1-age/.72)**2:0
  };
}
// One transient visual signal; no changes to aircraft physics, speed, or aim.
export const westLightningVisual={flightAirborne:false,flash:0,shake:0,age:0,color:stormLightningColor(0)};
export function clearWestLightning(){westLightningVisual.flash=0;westLightningVisual.shake=0;westLightningVisual.age=0;}
