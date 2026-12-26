// Ambient golfers use a small, deterministic schedule instead of physics or AI agents.
// World-clock sampling means their rounds keep progressing outside the camera view.
import { golfBlocked, golfHeight, groves, holes, ponds } from "./golf";

type Point = { x: number; z: number };
type Stance = Point & { yaw: number };
type Path = { points: Point[]; lengths: number[]; length: number };
type Shot = { tee: Point; approach: Point; pin: Point; drive: Stance; putt: Stance; toGreen: Path; toNext: Path };
const distance = (a: Point, b: Point) => Math.hypot(b.x-a.x,b.z-a.z);
const lerp = (a: number,b: number,t: number) => a+(b-a)*t;
const clamp = (t: number) => Math.max(0,Math.min(1,t));
const smooth = (t: number) => {t=clamp(t);return t*t*(3-2*t);};
function stance(ball: Point,target: Point): Stance {
  const yaw=Math.atan2(target.x-ball.x,target.z-ball.z)-Math.PI/2;
  // Ball is in front of the golfer, with the intended shot along local +X.
  return {x:ball.x-.10*Math.cos(yaw)-.57*Math.sin(yaw),z:ball.z+.10*Math.sin(yaw)-.57*Math.cos(yaw),yaw};
}
function clear(p: Point) {
  if(golfBlocked(p.x,p.z))return false;
  if(groves.some(([x,z])=>Math.hypot(p.x-x,p.z-z)<1.35))return false;
  if(ponds.some(([x,z,w,d])=>((p.x-x)/(w+1))**2+((p.z-z)/(d+1))**2<1))return false;
  // Keep off the hole's flag and the tee sign/markers.
  return !holes.some(h=>Math.hypot(p.x-h.x,p.z-h.z)<.48||Math.hypot(p.x-h.tx+2.8,p.z-h.tz)<.65||[-1,1].some(s=>Math.hypot(p.x-h.tx-s*1.7,p.z-h.tz)<.48));
}
function clearSegment(a: Point,b: Point) {
  const n=Math.max(1,Math.ceil(distance(a,b)/.25));
  for(let i=0;i<=n;i++)if(!clear({x:lerp(a.x,b.x,i/n),z:lerp(a.z,b.z,i/n)}))return false;
  return true;
}
function buildPath(a: Point,b: Point,via: Point[]=[]): Path {
  const points=[a,...via,b];
  // Most links are straight fairways. If a rare tee marker or tree blocks a
  // link, choose a short two-leg detour once, not a live pathfinding search.
  const safe: Point[]=[a];
  for(let i=1;i<points.length;i++){
    const p=safe[safe.length-1],q=points[i];
    if(!clearSegment(p,q)){
      const d=distance(p,q),nx=-(q.z-p.z)/d,nz=(q.x-p.x)/d;
      let detour: Point|undefined;
      for(const off of [2,-2,4,-4,7,-7,11,-11,16,-16]){
        const m={x:(p.x+q.x)/2+nx*off,z:(p.z+q.z)/2+nz*off};
        if(clearSegment(p,m)&&clearSegment(m,q)){detour=m;break;}
      }
      if(detour)safe.push(detour);
    }
    safe.push(q);
  }
  const lengths=safe.slice(1).map((p,i)=>distance(safe[i],p));
  return {points:safe,lengths,length:lengths.reduce((a,b)=>a+b,0)};
}
function walk(path: Path,t: number) {
  let d=clamp(t)*path.length,i=0;
  while(i<path.lengths.length-1&&d>path.lengths[i])d-=path.lengths[i++];
  const a=path.points[i],b=path.points[i+1],u=d/path.lengths[i];
  return {x:lerp(a.x,b.x,u),z:lerp(a.z,b.z,u),yaw:Math.atan2(b.x-a.x,b.z-a.z)};
}

// The front nine is a natural circuit close to the clubhouse; the return
// from the ninth uses the clear southern edge instead of cutting through trees.
const spots=holes.slice(0,9).map(h=>{
  const tee={x:h.tx,z:h.tz},pin={x:h.x,z:h.z},d=distance(tee,pin);
  const approach={x:pin.x+(tee.x-pin.x)*2.8/d,z:pin.z+(tee.z-pin.z)*2.8/d};
  return {tee,pin,approach,drive:stance(tee,pin),putt:stance(approach,pin)};
});
const shots: Shot[]=spots.map((s,i)=>({...s,
  toGreen:buildPath(s.drive,s.putt),
  toNext:buildPath(s.putt,spots[(i+1)%spots.length].drive,i===8?[{x:239,z:-113},{x:204,z:-113}]:[])
}));
const epoch=Date.now();
const schedule=Array.from({length:3},(_,id)=>{
  const speed=[1.45,1.56,1.66][id];
  const rounds=shots.map((s,i)=>{
    const wait=1.2+((i*13+id*7)%9)*.19;
    const drive=wait+4.2,walkGreen=s.toGreen.length/speed;
    const putt=4.5+((i+id*3)%5)*.22,walkNext=s.toNext.length/speed;
    return {wait,drive,walkGreen,putt,walkNext,total:drive+walkGreen+putt+walkNext};
  });
  const start=[0,1,8][id],offset=rounds.slice(0,start).reduce((n,r)=>n+r.total,0)+[.2,1.9,3.1][id];
  return {rounds,offset,total:rounds.reduce((n,r)=>n+r.total,0)};
});
type Motion = { x:number; z:number; yaw:number; walking:boolean; stride:number; swing:number; ballX:number;ballY:number;ballZ:number;ballVisible:boolean };
export function golferMotion(id: number,now=Date.now()): Motion {
  const round=schedule[id];
  let t=((now-epoch)/1000+round.offset)%round.total;
  if(t<0)t+=round.total;
  let i=0;
  while(i<shots.length-1&&t>=round.rounds[i].total)t-=round.rounds[i++].total;
  const s=shots[i],r=round.rounds[i];
  let p:Stance=s.drive,walking=false,stride=0,swing=0;
  let bx=s.tee.x,bz=s.tee.z,arc=0,visible=true;
  if(t<r.drive){
    const q=t-r.wait;
    if(q>=0&&q<1.25)swing=-1.45*smooth(q/1.25);
    else if(q>=1.25&&q<1.82)swing=lerp(-1.45,1.65,smooth((q-1.25)/.57));
    else if(q>=1.82)swing=1.65*(1-smooth((q-2.35)/1.4));
    const f=clamp((q-1.535)/1.65);
    bx=lerp(s.tee.x,s.approach.x,f);bz=lerp(s.tee.z,s.approach.z,f);
    arc=Math.sin(Math.PI*f)*5.6;
  }else if((t-=r.drive)<r.walkGreen){
    p=walk(s.toGreen,t/r.walkGreen);walking=true;stride=t*8.3;
    bx=s.approach.x;bz=s.approach.z;
  }else if((t-=r.walkGreen)<r.putt){
    p=s.putt;bx=s.approach.x;bz=s.approach.z;
    const q=t-1.1;
    if(q>=0&&q<.75)swing=-.31*smooth(q/.75);
    else if(q>=.75&&q<1.13)swing=lerp(-.31,.42,smooth((q-.75)/.38));
    else if(q>=1.13)swing=.42*(1-smooth((q-1.42)/.8));
    const f=smooth((q-.94)/1.3);
    bx=lerp(s.approach.x,s.pin.x,f);bz=lerp(s.approach.z,s.pin.z,f);
    visible=f<.997;
  }else{
    t-=r.putt;p=walk(s.toNext,t/r.walkNext);walking=true;stride=t*8.3;
    visible=false;
  }
  return {...p,walking,stride,swing,ballX:bx,ballZ:bz,ballY:golfHeight(bx,bz)+.075+arc,ballVisible:visible};
}
