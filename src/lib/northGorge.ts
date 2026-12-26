// The north gorge uses a shared world-space survey for its terrain, water,
// lookout, pedestrian height and aircraft clearance. No changes to DaySky.
export const GORGE_HEAD={x:-626,z:-657};
export const GORGE_LOOKOUT={x:-604,z:-679,radius:4.5,height:28};
export const GORGE_BOUNDS={minX:-680,maxX:-548,minZ:-706,maxZ:-608};
export const GORGE_CLIMB=[
  {x:-585,z:-656,y:3},
  {x:-576,z:-665,y:10},
  {x:-578,z:-677,y:16},
  {x:-590,z:-685,y:23},
  {x:GORGE_LOOKOUT.x,z:GORGE_LOOKOUT.z,y:GORGE_LOOKOUT.height},
];
const grade=[{x:-568,z:-637,y:0},{x:-591.80784,z:-650.40891,y:0},...GORGE_CLIMB];
const clamp=(v:number)=>Math.max(0,Math.min(1,v));
const ease=(v:number)=>{const t=clamp(v);return t*t*(3-2*t);};
const mix=(a:number,b:number,t:number)=>a+(b-a)*t;
const dirX=-.8574929257,dirZ=-.5144957554;
export function gorgeChannel(s:number,side=0){
  return {x:GORGE_HEAD.x+dirX*s-dirZ*side,z:GORGE_HEAD.z+dirZ*s+dirX*side};
}
export function gorgeCoordinates(x:number,z:number){
  const dx=x-GORGE_HEAD.x,dz=z-GORGE_HEAD.z;
  return {s:dx*dirX+dz*dirZ,side:-dx*dirZ+dz*dirX};
}
export function gorgeWaterHeight(s:number){
  if(s<=0)return .026;
  if(s<=5)return mix(.026,1.2,ease(s/5));
  if(s<=8)return mix(1.2,2,ease((s-5)/3));
  if(s<=14)return mix(2,26,ease((s-8)/6));
  if(s<=21)return mix(26,28,ease((s-14)/7));
  return 28+Math.min(1.5,(s-21)*.08);
}
export function gorgeWaterHalfWidth(s:number){
  return mix(5.45,2.35,ease(s/15))+.23*Math.sin(s*.88)*ease(s/4);
}
export function nearGorgeChannel(x:number,z:number,padding=0){
  const {s,side}=gorgeCoordinates(x,z);
  return s>=-2-padding&&s<=36+padding&&Math.abs(side)<=gorgeWaterHalfWidth(s)+padding;
}
export function inGorgeBounds(x:number,z:number){
  return x>GORGE_BOUNDS.minX&&x<GORGE_BOUNDS.maxX&&z>GORGE_BOUNDS.minZ&&z<GORGE_BOUNDS.maxZ;
}
export function nearGorgeLookout(x:number,z:number,padding=0){
  return Math.hypot(x-GORGE_LOOKOUT.x,z-GORGE_LOOKOUT.z)<=GORGE_LOOKOUT.radius+padding;
}
function bell(x:number,z:number,cx:number,cz:number,rx:number,rz:number,height:number){
  const t=Math.max(0,1-((x-cx)/rx)**2-((z-cz)/rz)**2);
  return height*t*t;
}
function rawHeight(x:number,z:number){
  if(!inGorgeBounds(x,z))return 0;
  // Layer broad ridges with fractured rock ribs on both sides of the ravine.
  let y=Math.max(
    bell(x,z,-649,-651,28,28,35),
    bell(x,z,-655,-681,25,25,36),
    bell(x,z,-596,-681,45,31,31),
    bell(x,z,-581,-662,27,23,13)
  );
  y*=.94+.048*Math.sin(x*.49+z*.28)+.032*Math.cos(z*.72-x*.23);
  const {s,side}=gorgeCoordinates(x,z);
  if(s>=-22&&s<=43){
    const width=gorgeWaterHalfWidth(s),blend=ease((Math.abs(side)-width-.6)/7.5);
    const channelY=Math.max(0,gorgeWaterHeight(Math.min(s,36))-(s>6&&s<16?1.35:.40));
    const influence=ease((s+22)/12)*ease((43-s)/7);
    y=mix(y,mix(channelY,y,blend),influence);
  }
  // Make the gravel climb a real graded cut into the mountain instead of
  // floating over it. The apron at the previous trail's end remains flat.
  let best=Infinity,level=0;
  for(let i=1;i<grade.length;i++){
    const a=grade[i-1],b=grade[i],dx=b.x-a.x,dz=b.z-a.z;
    const t=clamp(((x-a.x)*dx+(z-a.z)*dz)/(dx*dx+dz*dz));
    const d=Math.hypot(x-a.x-dx*t,z-a.z-dz*t);
    if(d<best){best=d;level=mix(a.y,b.y,t);}
  }
  y=mix(level,y,ease((best-2.7)/8.5));
  const lookoutDist=Math.hypot(x-GORGE_LOOKOUT.x,z-GORGE_LOOKOUT.z);
  y=mix(GORGE_LOOKOUT.height,y,ease((lookoutDist-5.1)/5.5));
  const edge=Math.min(x-GORGE_BOUNDS.minX,GORGE_BOUNDS.maxX-x,z-GORGE_BOUNDS.minZ,GORGE_BOUNDS.maxZ-z);
  return Math.max(0,y*ease(edge/7));
}
// One-metre mesh grid, same triangle interpolation used by the player.
// Avoid an invisible step or floating gravel on sharply sloped sections.
const width=GORGE_BOUNDS.maxX-GORGE_BOUNDS.minX+1;
const depth=GORGE_BOUNDS.maxZ-GORGE_BOUNDS.minZ+1;
const heights=Array.from({length:width*depth},(_,i)=>rawHeight(GORGE_BOUNDS.minX+i%width,GORGE_BOUNDS.minZ+Math.floor(i/width)));
export function gorgeHeight(x:number,z:number){
  if(!inGorgeBounds(x,z))return 0;
  const fx=x-GORGE_BOUNDS.minX,fz=z-GORGE_BOUNDS.minZ,i=Math.floor(fx),j=Math.floor(fz),u=fx-i,v=fz-j;
  const a=heights[j*width+i],b=heights[j*width+i+1],c=heights[(j+1)*width+i],d=heights[(j+1)*width+i+1];
  return u+v<=1?a+(b-a)*u+(c-a)*v:d+(c-d)*(1-u)+(b-d)*(1-v);
}
