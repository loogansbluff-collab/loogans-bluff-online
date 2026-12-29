import { CatmullRomCurve3, Vector3 } from "three";
import { trailPaths } from "./riverTrail";

const south=trailPaths[2];
const end=south[south.length-1];
const before=south[south.length-5];
export const SKY_START_Z=end.z;
export const LAKE_NORTH_Z=198;
export const SKY_END_Z=482;
export const STORM_START_Z=487;
export const MOUNTAIN_TRAIL_END_Z=654;
export const ENCHANTED_START_Z=MOUNTAIN_TRAIL_END_Z;
export const ENCHANTED_GROVE_Z=777;
export const GOBLIN_HIDEOUT_Z=833;
export const WITCH_DEN_Z=882;
export const SPIRIT_POOL_Z=915;
export const ADVENTURE_END_Z=932;

// A single continuous, gently rolling pedestrian route. The existing gravel
// surface meets the grey deck exactly, without moving its original endpoint.
const knots=[
  [end.x,.042,end.z],
  [end.x+(end.x-before.x)*1.2,.20,172],
  [-70,4.5,190],[-78,12,214],[-72,21,246],[-55,29,277],
  [-33,33,309],[-45,35,342],[-61,33,373],[-85,28,404],
  [-100,20,438],[-111,12,466],[-115,8.5,SKY_END_Z],
  [-119,7,497],[-135,6.1,516],[-130,5.2,536],
  [-111,4.4,555],[-103,3.2,579],[-118,3.8,603],
  [-133,5.2,625],[-125,4.7,MOUNTAIN_TRAIL_END_Z],
].map(([x,y,z])=>new Vector3(x,y,z));
const curve=new CatmullRomCurve3(knots,false,"centripetal");
curve.arcLengthDivisions=1400;
const count=Math.ceil(curve.getLength()/.65);
const clamp=(t:number)=>Math.max(0,Math.min(1,t));
export const smoothStep=(t:number)=>{const a=clamp(t);return a*a*(3-2*a);};
export const LOOKOUTS=[214,258,309,355,404] as const;

export function pathHalfWidth(z:number){
  if(z>=ENCHANTED_START_Z){
    const entrance=smoothStep((z-ENCHANTED_START_Z)/8);
    const grove=3.6*smoothStep(1-Math.abs(z-ENCHANTED_GROVE_Z)/13);
    const pool=2.7*smoothStep(1-Math.abs(z-SPIRIT_POOL_Z)/13);
    return 1.35+1.15*entrance+Math.max(grove,pool);
  }
  if(z>=SKY_END_Z+8)return 1.35;
  const base=1.2+.7*smoothStep((z-SKY_START_Z)/12)-.55*smoothStep((z-SKY_END_Z+8)/16);
  const extra=Math.max(...LOOKOUTS.map(at=>2.35*smoothStep(1-Math.abs(z-at)/10)));
  return base+extra;
}
export type RoutePoint={x:number;y:number;z:number;nx:number;nz:number;width:number};
const raw=Array.from({length:count+1},(_,i)=>curve.getPointAt(i/count));
// Append a separate curve so the already tested skywalk and rainy mountain
// retain their original survey. The new forest path meets the old closure.
const enchantedCurve=new CatmullRomCurve3([
  [-125,4.7,ENCHANTED_START_Z],[-121.4,4.8,664],[-115,5.6,677],
  [-124,6.4,690],[-137,7.1,705],[-141,8.2,719],[-128,8.9,734],
  [-115,9.6,748],[-111,10.2,762],[-121,10.5,ENCHANTED_GROVE_Z],[-125,10.5,794],
].map(([x,y,z])=>new Vector3(x,y,z)),false,"centripetal");
enchantedCurve.arcLengthDivisions=600;
const forestCount=Math.ceil(enchantedCurve.getLength()/.5);
for(let i=1;i<=forestCount;i++)raw.push(enchantedCurve.getPointAt(i/forestCount));
// Keep the existing route and extend from the former endpoint.
const deepCurve=new CatmullRomCurve3([
  [-125,10.5,794],[-130,10.7,808],[-122,11.5,821],[-117,12.1,GOBLIN_HIDEOUT_Z],
  [-117,12.4,845],[-128,12.8,860],[-135,13.3,WITCH_DEN_Z],[-132,13.8,901],
  [-123,14.3,SPIRIT_POOL_Z],[-125,14.4,ADVENTURE_END_Z],
].map(([x,y,z])=>new Vector3(x,y,z)),false,"centripetal");
deepCurve.arcLengthDivisions=600;
const deepCount=Math.ceil(deepCurve.getLength()/.5);
for(let i=1;i<=deepCount;i++)raw.push(deepCurve.getPointAt(i/deepCount));
// Insert exact architectural boundaries in the rendered strip.
for(const z of [SKY_END_Z,SKY_END_Z+8,...LOOKOUTS]){
  const i=raw.findIndex(p=>p.z>=z);
  if(i>0&&Math.abs(raw[i].z-z)>.0001){const a=raw[i-1],b=raw[i];raw.splice(i,0,a.clone().lerp(b,(z-a.z)/(b.z-a.z)));}
}
export const southRoute:RoutePoint[]=raw.map((p,i)=>{
  const a=raw[Math.max(0,i-1)],b=raw[Math.min(raw.length-1,i+1)],dx=b.x-a.x,dz=b.z-a.z,len=Math.hypot(dx,dz);
  return {x:p.x,y:p.y,z:p.z,nx:-dz/len,nz:dx/len,width:pathHalfWidth(p.z)};
});

export function routeAtZ(z:number):RoutePoint{
  let lo=0,hi=southRoute.length-1;
  if(z<=southRoute[0].z)return southRoute[0];
  if(z>=southRoute[hi].z)return southRoute[hi];
  while(hi-lo>1){const m=(lo+hi)>>1;if(southRoute[m].z<=z)lo=m;else hi=m;}
  const a=southRoute[lo],b=southRoute[hi],t=(z-a.z)/(b.z-a.z),nx=a.nx+(b.nx-a.nx)*t,nz=a.nz+(b.nz-a.nz)*t,len=Math.hypot(nx,nz);
  return {x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t,z,nx:nx/len,nz:nz/len,width:pathHalfWidth(z)};
}

// Keep the two-sided entrance board on a surveyed, tree-free shoulder.
export const ENCHANTED_SIGN_Z=ENCHANTED_START_Z-2.5;
const signRoute=routeAtZ(ENCHANTED_SIGN_Z);
export const enchantedSign={
  x:signRoute.x+signRoute.nx*(signRoute.width+2.15),
  z:signRoute.z+signRoute.nz*(signRoute.width+2.15),
  y:signRoute.y,
  yaw:Math.atan2(-signRoute.nz,signRoute.nx),
};
export function enchantedSignClearance(x:number,z:number,padding=0){
  return Math.hypot(x-enchantedSign.x,z-enchantedSign.z)<3.3+padding;
}

export function forestLandmarkClearance(x:number,z:number,padding=0){
  return [ENCHANTED_GROVE_Z,GOBLIN_HIDEOUT_Z,WITCH_DEN_Z,SPIRIT_POOL_Z].some((at,i)=>{
    const p=routeAtZ(at);return Math.hypot(x-p.x,z-p.z)<[8,9.6,9,8][i]+padding;
  });
}
export function forestSite(z:number,side=0){
  const p=routeAtZ(z);return {x:p.x+p.nx*side,y:p.y,z:p.z+p.nz*side,yaw:Math.atan2(-p.nz,p.nx)};
}
// Both objects form a compact, centered ritual inside the 2.2m inner ring.
export const ritualCenter=forestSite(ENCHANTED_GROVE_Z);
export const WITCH_RING_RADIUS=4.2;
function ritualOffset(x:number,z:number){
  const {yaw}=ritualCenter;
  return {...ritualCenter,x:ritualCenter.x+Math.cos(yaw)*x+Math.sin(yaw)*z,z:ritualCenter.z-Math.sin(yaw)*x+Math.cos(yaw)*z};
}
export const WITCH_LOCAL_X=-2.0,WITCH_LOCAL_Z=1.30;
export const witchBodySite=ritualOffset(WITCH_LOCAL_X/2,WITCH_LOCAL_Z/2);
export const witchRitualSite=ritualOffset(-WITCH_LOCAL_X/2,-WITCH_LOCAL_Z/2);
export const WITCH_CONTACT_RADIUS=.85;

export const witchWarnings={
  larry:"Larry, bump into me and I will cast thee home!",
  barry:"Barry, if thou bumpeth into me, I shall cast thee yonder to town!",
  garry:"Garry, I know you're daft enough to bump into me, so go on and try it!",
} as const;
export const witchFarewells={
  larry:"Larry, leaving so soon? I haven't cast my spell on you yet!",
  barry:"Barry, what's the matter, big boy? Scared of the dark?",
  garry:"Garry, looks like you pooped your pants! Running home to Mummy again?",
} as const;
export type WitchGreeting="arrival"|"departure";
export type WitchEncounter={inside:boolean;greeting:WitchGreeting|null;until:number};
export const emptyWitchEncounter:WitchEncounter={inside:false,greeting:null,until:0};
// The ring, rather than distance to either model, is the trigger. Latch the
// visit and require a short step outside it to rearm, avoiding edge chatter.
export function advanceWitchEncounter(previous:WitchEncounter,x:number,z:number,active:boolean,now:number):WitchEncounter{
  const dx=x-ritualCenter.x,dz=z-ritualCenter.z,d=Math.hypot(dx,dz);
  if(!active||d>10)return emptyWitchEncounter;
  if(!previous.inside&&d<=WITCH_RING_RADIUS){
    const towardTown=dx*Math.sin(ritualCenter.yaw)+dz*Math.cos(ritualCenter.yaw);
    return {inside:true,greeting:towardTown>=0?"arrival":"departure",until:now+5};
  }
  const inside=previous.inside&&d<=WITCH_RING_RADIUS+.4;
  const greeting=inside||now<previous.until?previous.greeting:null;
  return {inside,greeting,until:previous.until};
}
export function witchContact(x:number,z:number,protectedBySpell:boolean){
  return !protectedBySpell&&Math.hypot(x-witchBodySite.x,z-witchBodySite.z)<=WITCH_CONTACT_RADIUS;
}
// Reusable hillside-den survey. Each cave has a separate descending branch,
 // not a building or obstacle in the main trail.
export type ForestDenSite={id:"goblin"|"witch";at:number;x:number;y:number;z:number;dx:number;dz:number;tx:number;tz:number;yaw:number};
function makeForestDen(id:ForestDenSite["id"],at:number,side:1|-1):ForestDenSite{
  const p=routeAtZ(at),dx=p.nx*side,dz=p.nz*side;
  return {id,at,x:p.x,y:p.y,z:p.z,dx,dz,tx:-dz,tz:dx,yaw:Math.atan2(-dx,-dz)};
}
export const forestDens=[makeForestDen("goblin",GOBLIN_HIDEOUT_Z,-1),makeForestDen("witch",WITCH_DEN_Z,1)] as const;
export const DEN_MOUTH=12,DEN_END=20.2;
export function forestDenWidth(along:number){return 1.55+1.0*smoothStep((along-9.5)/3.5);}
export function forestDenFloor(den:ForestDenSite,along:number){return den.y-.85*smoothStep((along-2.7)/9.3);}
export function forestDenPoint(den:ForestDenSite,along:number,cross=0){
  return {x:den.x+den.dx*along+den.tx*cross,z:den.z+den.dz*along+den.tz*cross,y:forestDenFloor(den,along)};
}
export function forestDenCoordinates(den:ForestDenSite,x:number,z:number){
  const dx=x-den.x,dz=z-den.z;return {along:dx*den.dx+dz*den.dz,cross:dx*den.tx+dz*den.tz};
}
export const forestDenPaths=forestDens.map(den=>Array.from({length:38},(_,i)=>{
  const along=2.05+(DEN_END-2.05)*i/37,point=forestDenPoint(den,along);
  return {...point,y:point.y+.018,nx:-den.dz,nz:den.dx,width:forestDenWidth(along)};
}));
export function forestDenHit(x:number,z:number,padding=0){
  for(const den of forestDens){
    if(Math.abs(x-den.x)>26||Math.abs(z-den.z)>26)continue;
    const {along,cross}=forestDenCoordinates(den,x,z);
    if(along>=1.65&&along<=DEN_END-.25&&Math.abs(cross)<=forestDenWidth(along)+padding)return {den,along,cross,y:forestDenFloor(den,along)};
  }
  return null;
}
export function forestDenTreeClearance(x:number,z:number,padding=0){
  return forestDens.some(den=>{
    if(Math.abs(x-den.x)>33+padding||Math.abs(z-den.z)>33+padding)return false;
    const {along,cross}=forestDenCoordinates(den,x,z);
    return along>1-padding&&along<26+padding&&Math.abs(cross)<(along<8?3:9)+padding;
  });
}
function forestDenTerrain(x:number,z:number,base:number){
  for(const den of forestDens){
    if(Math.abs(x-den.x)>35||Math.abs(z-den.z)>35)continue;
    const {along,cross}=forestDenCoordinates(den,x,z);
    if(along<1.5||along>29||Math.abs(cross)>13)continue;
    const floor=forestDenFloor(den,along);
    // The hill rises around and behind a carved passage. The separate cave
    // roof meshes cover the passage (a heightfield alone cannot form a hollow).
    const mound=smoothStep((along-6)/7)*smoothStep((29-along)/5)*smoothStep((13-Math.abs(cross))/6);
    const raised=base+Math.max(0,floor+6.8-base)*mound;
    const clear=1-smoothStep((Math.abs(cross)-forestDenWidth(along)-1.35)/2.6);
    const passage=clear*smoothStep((along-1.5)/1.0)*smoothStep((22.1-along)/1.8);
    return raised+(floor-.12-raised)*passage;
  }
  return base;
}
export const spiritPoolSite=forestSite(SPIRIT_POOL_Z,2.65);
export function forestPropBlocked(x:number,z:number){
  return [{...witchRitualSite,r:1.28},{...witchBodySite,r:WITCH_CONTACT_RADIUS},{...spiritPoolSite,r:1.45}].some(p=>Math.hypot(x-p.x,z-p.z)<p.r);
}
export type RouteHit=RoutePoint & {distance:number;cross:number};
export function nearestSouthRoute(x:number,z:number,search=13):RouteHit|null {
  if(z<SKY_START_Z-search||z>ADVENTURE_END_Z+search||x<-170-search||x>-17+search)return null;
  // Binary search the monotonic Z samples; only examine nearby segments.
  let lo=0,hi=southRoute.length-1;
  while(hi-lo>1){const m=(lo+hi)>>1;if(southRoute[m].z<z-search)lo=m;else hi=m;}
  let best:RouteHit|null=null;
  for(let i=Math.max(1,lo);i<southRoute.length;i++){
    const a=southRoute[i-1],b=southRoute[i];
    if(a.z>z+search)break;
    if(b.z<z-search)continue;
    const dx=b.x-a.x,dz=b.z-a.z,len=dx*dx+dz*dz;
    const t=clamp(((x-a.x)*dx+(z-a.z)*dz)/len),px=a.x+dx*t,pz=a.z+dz*t;
    const ddx=x-px,ddz=z-pz,d=Math.hypot(ddx,ddz);
    if(d>search||(best&&d>=best.distance))continue;
    const nx=-dz/Math.sqrt(len),nz=dx/Math.sqrt(len);
    best={x:px,z:pz,y:a.y+(b.y-a.y)*t,nx,nz,width:pathHalfWidth(pz),distance:d,cross:ddx*nx+ddz*nz};
  }
  return best;
}
export function nearSkywalk(x:number,z:number,padding:number){
  const hit=nearestSouthRoute(x,z,padding+5);
  return !!hit&&hit.distance<hit.width+padding;
}
export function onSouthAdventure(x:number,z:number){
  if(z<SKY_START_Z-.5||z>ADVENTURE_END_Z-.8)return false;
  if(forestDenHit(x,z,-.42))return true;
  const hit=nearestSouthRoute(x,z,6);
  return !!hit&&hit.distance<=hit.width-.42;
}
export function southAdventureHeight(x:number,z:number){
  const hit=nearestSouthRoute(x,z,6);
  if(hit&&hit.distance<=hit.width+.1&&z>=SKY_START_Z-.45)return hit.y;
  return forestDenHit(x,z,.12)?.y??0;
}
export const skywalkBenches=LOOKOUTS.map((z,i)=>{
  const p=routeAtZ(z),side=i%2===0?1:-1;
  const x=p.x+p.nx*side*(p.width-.70),bz=p.z+p.nz*side*(p.width-.70);
  return {x,z:bz,y:p.y,yaw:Math.atan2(p.nx*side,p.nz*side)};
});
export function skywalkBenchBlocked(x:number,z:number){
  for(const b of skywalkBenches){
    const dx=x-b.x,dz=z-b.z;
    if(Math.abs(dx)>3||Math.abs(dz)>3)continue;
    const c=Math.cos(b.yaw),s=Math.sin(b.yaw);
    if(Math.abs(c*dx-s*dz)<1.26&&Math.abs(s*dx+c*dz)<.52)return true;
  }
  return false;
}
// Visual transition, not a spell gate. Spell protection is reserved for a
// future gameplay system; the new forest is freely explorable in beta.
// Recording-only preview moves the forest weather transition a few metres
// earlier so the shot begins on the dry approach. Default is unchanged.
export const forestRecording={entrance:false};
export const FOREST_RECORDING_SPAWN_Z=ENCHANTED_START_Z-9;
export function enchantedForestBlend(x:number,z:number){
  const transition=forestRecording.entrance?smoothStep((z-(ENCHANTED_START_Z-18))/5):smoothStep((z-(ENCHANTED_START_Z-3))/13);
  return transition*
    (1-smoothStep((Math.abs(x+125)-35)/22))*
    (1-smoothStep((z-ADVENTURE_END_Z-5)/24));
}
export function mountainWalkingLight(storm:number,magic:number){
  // Keep the beam continuous across the storm-to-magic transition.
  return 88*storm+112*magic;
}
export function forestWeather(x:number,z:number){
  return smoothStep((z-STORM_START_Z)/34)*(1-smoothStep((Math.abs(x+121)-38)/30));
}

// Irregular shore, broad foothills and snow-covered western ridges. The
// walking corridor is carved to its surveyed height; its sides stay solid.
type Peak=[number,number,number,number,number];
const peaks:Peak[]=[
  [-448,374,205,158,120],[-568,413,235,118,132],[-347,458,164,115,114],
  [-390,526,139,161,126],[-286,594,110,112,145],[-510,594,190,147,156],
  [-201,670,109,109,113],[-76,731,105,126,109],[46,660,73,105,122],
  [-169,558,33,48,55],[-55,577,38,55,78],[-165,622,52,52,61],
];
export function shoreZ(x:number){return 469+9*Math.sin(x*.027)+4*Math.cos(x*.061)+Math.max(0,x-12)*.27-185*smoothStep((-x-235)/220);}
export function southLandHeight(x:number,z:number){
  const shore=shoreZ(x);
  const boundary=smoothStep((z-shore)/24)*smoothStep((180-x)/28)*smoothStep((x+645)/22);
  let hills=0;
  for(const [px,pz,h,rx,rz] of peaks){
    const dx=(x-px)/rx,dz=(z-pz)/rz,a=Math.atan2(dz,dx);
    const field=Math.max(0,1-(dx*dx+dz*dz)*(1+.10*Math.sin(a*5+px)+.055*Math.sin(a*11+pz)));
    hills=Math.max(hills,h*Math.pow(field,1.4));
  }
  const rough=.94+.05*Math.sin(x*.12+z*.07)+.035*Math.sin(x*.31-z*.22)+.025*Math.sin(z*.66+x*.27);
  // Forested southern horizon beyond the sealed gate. No changes to the
  // walkable route or the coastal water elsewhere in the world.
  const distantForest=smoothStep((z-ADVENTURE_END_Z)/30)*
    smoothStep((x+440)/80)*smoothStep((160-x)/70);
  const rolling=13+6*Math.sin(x*.018+z*.014)+4*Math.cos(x*.033-z*.018)+2.5*Math.sin(z*.065);
  const base=(2.8+hills*rough)*boundary-.16+distantForest*Math.max(7,rolling);
  if(z<SKY_END_Z-16)return base;
  const hit=nearestSouthRoute(x,z,26);
  if(!hit||hit.z<SKY_END_Z-15)return forestDenTerrain(x,z,base);
  const normalWidth=hit.z>=ENCHANTED_START_Z?Math.max(3.2,hit.width+1.8):3.2;
  // A short level shoulder is wide enough for the entire sign plus its posts.
  // Widen only on the sign's side, not the opposite mountain slope.
  const shoulder=hit.cross>0?smoothStep(1-Math.max(0,Math.abs(hit.z-ENCHANTED_SIGN_Z)-4)/5):0;
  const flatWidth=normalWidth+Math.max(0,6.6-normalWidth)*shoulder;
  const weight=(1-smoothStep((hit.distance-flatWidth)/14))*smoothStep((hit.z-(SKY_END_Z-12))/12);
  return forestDenTerrain(x,z,base+(hit.y-.12-base)*weight);
}
