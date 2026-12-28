// The north gorge is downstream of the town. Its river stays level to the
// lip, plunges BELOW town elevation, then winds through the lower valley.
import { GORGE_BOUNDS,mainlandSurfaceHeight,mainlandX,mainlandZ } from "./mainlandTerrain";
export { GORGE_BOUNDS } from "./mainlandTerrain";
export const GORGE_HEAD={x:-626,z:-657};
export const GORGE_LOOKOUT={x:-636,z:-689,radius:4.5,height:28};
export const GORGE_FALL_START=31;
export const GORGE_FALL_END=37;
export const GORGE_RIVER_END=565;
const OLD_GORGE_END=525;
export const GORGE_MOUTH_Z=-920;
export const GORGE_MOUTH_WIDTH=14;
export const GORGE_CLIMB=[
  {x:-585,z:-656,y:3},
  {x:-576,z:-665,y:9},
  {x:-578,z:-677,y:15},
  {x:-590,z:-685,y:20},
  {x:-604,z:-691,y:25},
  {x:-620,z:-694,y:28},
  {x:GORGE_LOOKOUT.x,z:GORGE_LOOKOUT.z,y:GORGE_LOOKOUT.height},
];
const grade=[{x:-568,z:-637,y:0},{x:-591.80784,z:-650.40891,y:0},...GORGE_CLIMB];
const clamp=(v:number)=>Math.max(0,Math.min(1,v));
const ease=(v:number)=>{const t=clamp(v);return t*t*(3-2*t);};
const mix=(a:number,b:number,t:number)=>a+(b-a)*t;
const dirX=-.8574929257,dirZ=-.5144957554;
function bend(s:number){
  const t=Math.max(0,s-45);
  return ease(t/32)*(18*Math.sin(t*.033)+23*Math.sin(t*.012)+9*Math.sin(t*.058));
}
export function gorgeChannel(s:number,side=0):{x:number;z:number}{
  if(s>OLD_GORGE_END){
    const a=gorgeChannel(OLD_GORGE_END),t=clamp((s-OLD_GORGE_END)/(GORGE_RIVER_END-OLD_GORGE_END));
    const angle=ease(t);
    return {x:mix(a.x,GORGE_BOUNDS.minX,t)-dirZ*side*(1-angle),z:mix(a.z,GORGE_MOUTH_Z,t)+mix(dirX,-1,angle)*side};
  }
  const lateral=bend(s)+side;
  return {x:GORGE_HEAD.x+dirX*s-dirZ*lateral,z:GORGE_HEAD.z+dirZ*s+dirX*lateral};
}
// Right-side crest survey. The first few bends form a broad, gently graded
// saddle between the lookout approach and the natural rim of the lower valley.
export const GORGE_RIDGE_JOIN={x:-620,z:-694,y:28};
const ridgeKnots=[GORGE_RIDGE_JOIN,...([
  [18,47,27],
  [32,62,24],
  [52,73,24],
  [74,77,26],
  [96,76,31],
  [120,75,36],
  [145,77,40],
  [170,74,42],
  [195,76,45],
  [220,76,46],
  [246,77,45],
  [270,74,44],
  [296,76,46],
  [321,77,51],
  [347,76,54],
  [373,74,53],
  [398,76,52],
  [425,78,50],
  [450,74,48],
  [475,74,45],
  [500,72,44],
  [510,70,44],
] as const).map(([s,side,y])=>({...gorgeChannel(s,side),y}))];
function catmull(a:number,b:number,c:number,d:number,t:number){
  return (2*b+(-a+c)*t+(2*a-5*b+4*c-d)*t*t+(-a+3*b-3*c+d)*t*t*t)/2;
}
const ridgeCount=(ridgeKnots.length-1)*16;
export const GORGE_RIDGE_POINTS=Array.from({length:ridgeCount+1},(_,i)=>{
  const j=Math.min(ridgeKnots.length-2,Math.floor(i/16)),t=i/16-j,b=ridgeKnots[j],c=ridgeKnots[j+1];
  const a=j?ridgeKnots[j-1]:{x:2*b.x-c.x,z:2*b.z-c.z,y:2*b.y-c.y};
  const d=j+2<ridgeKnots.length?ridgeKnots[j+2]:{x:2*c.x-b.x,z:2*c.z-b.z,y:2*c.y-b.y};
  return {x:catmull(a.x,b.x,c.x,d.x,t),z:catmull(a.z,b.z,c.z,d.z,t),y:catmull(a.y,b.y,c.y,d.y,t)};
});
// Index only the segments that can affect a terrain cell. The 500m route
// doesn't introduce a full-length scan for each vertex of the valley mesh.
type RidgePoint=typeof GORGE_RIDGE_POINTS[number];
const ridgeCells=new Map<string,Array<{a:RidgePoint;b:RidgePoint;reach:number}>>();
const ridgeCellSize=20;
for(let i=1;i<GORGE_RIDGE_POINTS.length;i++){
  const a=GORGE_RIDGE_POINTS[i-1],b=GORGE_RIDGE_POINTS[i];
  const reach=12+17*(1-ease((i-32)/48));
  const seg={a,b,reach};
  for(let ix=Math.floor((Math.min(a.x,b.x)-reach)/ridgeCellSize);ix<=Math.floor((Math.max(a.x,b.x)+reach)/ridgeCellSize);ix++){
    for(let iz=Math.floor((Math.min(a.z,b.z)-reach)/ridgeCellSize);iz<=Math.floor((Math.max(a.z,b.z)+reach)/ridgeCellSize);iz++){
      const key=ix+","+iz,bucket=ridgeCells.get(key)??[];bucket.push(seg);ridgeCells.set(key,bucket);
    }
  }
}
function ridgeGrade(x:number,z:number,y:number){
  let best=Infinity,level=y,reach=0;
  const key=Math.floor(x/ridgeCellSize)+","+Math.floor(z/ridgeCellSize);
  for(const seg of ridgeCells.get(key)??[]){
    const {a,b}=seg,dx=b.x-a.x,dz=b.z-a.z,len=dx*dx+dz*dz;
    if(!len)continue;
    const t=clamp(((x-a.x)*dx+(z-a.z)*dz)/len),d=Math.hypot(x-a.x-dx*t,z-a.z-dz*t);
    if(d<best){best=d;level=mix(a.y,b.y,t);reach=seg.reach;}
  }
  return best<reach?mix(level,y,ease((best-3.2)/(reach-3.2))):y;
}
export function gorgeCoordinates(x:number,z:number){
  const end=gorgeChannel(OLD_GORGE_END);
  if(x<end.x){
    const t=clamp((end.x-x)/(end.x-GORGE_BOUNDS.minX)),s=mix(OLD_GORGE_END,GORGE_RIVER_END,t);
    return {s,side:gorgeChannel(s).z-z};
  }
  const dx=x-GORGE_HEAD.x,dz=z-GORGE_HEAD.z,s=dx*dirX+dz*dirZ;
  return {s,side:-dx*dirZ+dz*dirX-bend(s)};
}
export function gorgeWaterHeight(s:number){
  if(s<=GORGE_FALL_START)return .026;
  if(s<=GORGE_FALL_END)return mix(.026,-27,ease((s-GORGE_FALL_START)/(GORGE_FALL_END-GORGE_FALL_START)));
  return -27-(s-GORGE_FALL_END)*.023;
}
export function gorgeWaterHalfWidth(s:number):number{
  if(s>OLD_GORGE_END)return mix(gorgeWaterHalfWidth(OLD_GORGE_END),GORGE_MOUTH_WIDTH,ease((s-OLD_GORGE_END)/(GORGE_RIVER_END-OLD_GORGE_END)));
  if(s<31)return mix(5.45,3.2,ease(s/30));
  return mix(3.2,5.8,ease((s-34)/18))+.7*ease((s-55)/90)*Math.sin(s*.11);
}
export function nearGorgeChannel(x:number,z:number,padding=0){
  const {s,side}=gorgeCoordinates(x,z);
  return s>=-2-padding&&s<=GORGE_RIVER_END+padding&&Math.abs(side)<=gorgeWaterHalfWidth(s)+padding;
}
export function inGorgeBounds(x:number,z:number){
  return x>GORGE_BOUNDS.minX&&x<GORGE_BOUNDS.maxX&&z>GORGE_BOUNDS.minZ&&z<GORGE_BOUNDS.maxZ;
}
export function nearGorgeLookout(x:number,z:number,padding=0){
  return Math.hypot(x-GORGE_LOOKOUT.x,z-GORGE_LOOKOUT.z)<=GORGE_LOOKOUT.radius+padding;
}
// Keep the lookout's view over the brink and the plunge pool clear.
export function gorgeViewClear(x:number,z:number,padding=0){
  const a=GORGE_LOOKOUT;
  for(const s of [GORGE_FALL_END,65]){
    const b=gorgeChannel(s),dx=b.x-a.x,dz=b.z-a.z,len=dx*dx+dz*dz;
    const t=((x-a.x)*dx+(z-a.z)*dz)/len;
    if(t>=-.1&&t<=1.1&&Math.hypot(x-a.x-dx*t,z-a.z-dz*t)<5+padding)return true;
  }
  return false;
}
function bell(x:number,z:number,cx:number,cz:number,rx:number,rz:number,height:number){
  const t=Math.max(0,1-((x-cx)/rx)**2-((z-cz)/rz)**2);
  return height*t*t;
}
function rawHeight(x:number,z:number){
  const base=mainlandSurfaceHeight(x,z);
  if(x<GORGE_BOUNDS.minX||x>GORGE_BOUNDS.maxX||z<GORGE_BOUNDS.minZ||z>GORGE_BOUNDS.maxZ)return base;
  const {s,side}=gorgeCoordinates(x,z);
  // Keep the older river reach at town level. The higher right bank carries
  // the trail, with rocky ribs opposite and forested hills beyond the falls.
  let local=Math.max(
    bell(x,z,-620,-690,48,34,30),
    bell(x,z,-581,-667,27,23,14),
    bell(x,z,-650,-647,33,21,21),
    bell(x,z,-683,-705,38,30,19)
  );
  local*=.94+.039*Math.sin(x*.48+z*.29)+.022*Math.cos(z*.71-x*.23);
  let y=Math.max(base,local);
  if(s>=-27&&s<=565){
    const width=gorgeWaterHalfWidth(s);
    const lower=ease((s-30)/32);
    const valleyWidth=mix(13,70,lower);
    const flank=ease((Math.abs(side)-width-.85)/valleyWidth);
    // Extra bed clearance at the steep lip prevents coarse triangles hiding
    // the moving sheet of water. The surrounding land is actually excavated.
    const bed=gorgeWaterHeight(s)-(s>29&&s<40?2.45:.58);
    const valleyFloor=bed+lower*(6+2.4*Math.sin(s*.05))*ease((Math.abs(side)-width-1)/17);
    const shoulders=mix(valleyFloor,y,flank);
    const channelInfluence=ease((s+27)/13)*ease((565-s)/39);
    y=mix(y,shoulders,channelInfluence);
  }
  y=ridgeGrade(x,z,y);
  // The approach is a graded trail cut; keep the summit level for the railing.
  let best=Infinity,level=0;
  for(let i=1;i<grade.length;i++){
    const a=grade[i-1],b=grade[i],dx=b.x-a.x,dz=b.z-a.z;
    const t=clamp(((x-a.x)*dx+(z-a.z)*dz)/(dx*dx+dz*dz));
    const d=Math.hypot(x-a.x-dx*t,z-a.z-dz*t);
    if(d<best){best=d;level=mix(a.y,b.y,t);}
  }
  y=mix(level,y,ease((best-2.9)/7.5));
  const lookoutDist=Math.hypot(x-GORGE_LOOKOUT.x,z-GORGE_LOOKOUT.z);
  y=mix(GORGE_LOOKOUT.height,y,ease((lookoutDist-5.1)/5.5));
  // Cut a steep viewing face directly beyond the west/south railing.
  // Without this, the rounded ridge itself hides the waterfall below.
  const pool=gorgeChannel(GORGE_FALL_END+2),vx=pool.x-GORGE_LOOKOUT.x,vz=pool.z-GORGE_LOOKOUT.z,vl=Math.hypot(vx,vz);
  const px=x-GORGE_LOOKOUT.x,pz=z-GORGE_LOOKOUT.z;
  const along=(px*vx+pz*vz)/vl,lateral=Math.abs(px*vz-pz*vx)/vl;
  if(along>4.65&&along<65){
    const cut=Math.max(-34,GORGE_LOOKOUT.height-(along-4.65)*3.65);
    const influence=(1-ease((lateral-5-along*.15)/8))*ease((65-along)/13);
    y=mix(y,Math.min(y,cut),influence);
  }
  const edge=Math.min(x-GORGE_BOUNDS.minX,GORGE_BOUNDS.maxX-x,z-GORGE_BOUNDS.minZ,GORGE_BOUNDS.maxZ-z);
  y=mix(base,y,ease(edge/16));
  // Cut the outlet all the way through the western boundary. The next
  // terrain tile samples this exact height profile, including the riverbed.
  const end=gorgeChannel(OLD_GORGE_END);
  if(x<end.x+10){
    const t=clamp((end.x-x)/(end.x-GORGE_BOUNDS.minX)),ss=mix(OLD_GORGE_END,GORGE_RIVER_END,t);
    const channel=gorgeChannel(ss),width=gorgeWaterHalfWidth(ss),dist=Math.abs(z-channel.z);
    const bed=gorgeWaterHeight(ss)-4.2;
    const cut=(1-ease((dist-width-3)/13))*ease((end.x+10-x)/12);
    y=mix(y,Math.min(y,bed),cut);
    // Continuous bench for the old ridge trail at the surveyed seam.
    const bench=(1-ease((Math.abs(z+950)-4)/10))*ease((end.x+10-x)/32);
    y=mix(y,35,bench);
  }
  // The original ridge extension is a graded crest, not an abrupt drop
  // onto mainland hills. Follow the existing trail's four survey points.
  const ridgeEnd=GORGE_RIDGE_POINTS[GORGE_RIDGE_POINTS.length-1];
  const extension=[ridgeEnd,{x:ridgeEnd.x-24,z:ridgeEnd.z+5,y:42},{x:-1090,z:-952,y:38},{x:-1120,z:-950,y:35}];
  if(x<=ridgeEnd.x+10&&z<-937&&z>-997){
    let closest=Infinity,level=y;
    for(let j=1;j<extension.length;j++){
      const a=extension[j-1],b=extension[j],dx=b.x-a.x,dz=b.z-a.z,t=clamp(((x-a.x)*dx+(z-a.z)*dz)/(dx*dx+dz*dz));
      const dist=Math.hypot(x-a.x-t*dx,z-a.z-t*dz);
      if(dist<closest){closest=dist;level=mix(a.y,b.y,t);}
    }
    y=mix(y,level,1-ease((closest-5)/11));
  }
  return y;
}
// High resolution around the waterfall and walking route; the farther
// valley uses larger cells. Existing mainland mesh border vertices are retained.
function axis(cuts:number[],old:number[]){
  const out=[cuts[0]];
  for(let i=1;i<cuts.length;i++){
    const a=cuts[i-1],b=cuts[i],step=i===1?3:1;
    const n=Math.ceil((b-a)/step);
    for(let j=1;j<=n;j++)out.push(a+(b-a)*j/n);
  }
  return [...new Set([...out,...old.filter(v=>v>=cuts[0]&&v<=cuts[cuts.length-1])])].sort((a,b)=>a-b);
}
export const gorgeX=axis([GORGE_BOUNDS.minX,-724,-648,GORGE_BOUNDS.maxX],mainlandX);
export const gorgeZ=axis([GORGE_BOUNDS.minZ,-742,-680,GORGE_BOUNDS.maxZ],mainlandZ);
const width=gorgeX.length,depth=gorgeZ.length;
const heights=Array.from({length:width*depth},(_,i)=>rawHeight(gorgeX[i%width],gorgeZ[Math.floor(i/width)]));
function interval(axis:number[],v:number){
  let lo=0,hi=axis.length-1;
  while(hi-lo>1){const mid=(hi+lo)>>1;if(axis[mid]<=v)lo=mid;else hi=mid;}
  return lo;
}
export function gorgeHeight(x:number,z:number){
  if(x<GORGE_BOUNDS.minX||x>GORGE_BOUNDS.maxX||z<GORGE_BOUNDS.minZ||z>GORGE_BOUNDS.maxZ)return 0;
  const i=interval(gorgeX,x),j=interval(gorgeZ,z),u=clamp((x-gorgeX[i])/(gorgeX[i+1]-gorgeX[i])),v=clamp((z-gorgeZ[j])/(gorgeZ[j+1]-gorgeZ[j]));
  const a=heights[j*width+i],b=heights[j*width+i+1],c=heights[(j+1)*width+i],d=heights[(j+1)*width+i+1];
  return u+v<=1?a+(b-a)*u+(c-a)*v:d+(c-d)*(1-u)+(b-d)*(1-v);
}

