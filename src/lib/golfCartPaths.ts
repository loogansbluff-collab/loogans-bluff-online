// Shared crisp path geometry and unrestricted steering within its boundaries.
type Point={x:number;z:number};
type Edge={a:string;b:string;points:Point[];lengths:number[];length:number};
export type CartPosition={x:number;z:number;yaw:number};
const nodes:Record<string,Point>={};
export const cartPaths:Edge[]=[];
function node(id:string,x:number,z:number){nodes[id]={x,z};}
function link(a:string,b:string,mid:Point[]=[]){
  const points=[nodes[a],...mid,nodes[b]],lengths=points.slice(1).map((p,i)=>Math.hypot(p.x-points[i].x,p.z-points[i].z));
  cartPaths.push({a,b,points,lengths,length:lengths.reduce((s,v)=>s+v,0)});
  return cartPaths.length-1;
}
const p=(x:number,z:number):Point=>({x,z});
function quad(a:Point,b:Point,c:Point){return Array.from({length:12},(_,i)=>{const t=(i+1)/12,k=1-t;return p(k*k*a.x+2*k*t*b.x+t*t*c.x,k*k*a.z+2*k*t*b.z+t*t*c.z);});}
for(const o of [0,106]){
  const a="west"+o,b="east"+o;node(a,183+o,-111);node(b,263+o,-111);
  const west:Point[]=[];for(let z=-112;z>=-331;z--)west.push(p(182+o+1.8*Math.sin(z*.112),z));
  const north=[...west,...quad(west[west.length-1],p(183+o,-336),p(193+o,-336)),p(256+o,-336),...quad(p(256+o,-336),p(264+o,-336),p(264+o,-329))];
  for(let z=-328;z<-111;z++)north.push(p(263+o+1.5*Math.sin(z*.14),z));
  link(a,b,north);link(a,b);
}
link("east0","west106");
node("entry",177,-91.5);link("west0","entry",[p(181,-108),p(178,-105),p(177,-102)]);
const slots=[181,185,189,202,206,210];
for(const x of slots){node("aisle"+x,x,-91.5);node("bay"+x,x,-96);}
let last="entry";
for(const n of slots.map(x=>"aisle"+x)){link(last,n);last=n;}
slots.forEach(x=>link("bay"+x,"aisle"+x));
export const CART_PATH_RADIUS=1.8;
// Open parking apron and wider paved turning bays keep the cart controls
// independent of the tight individual parking spurs.
export const cartManeuverPads=[{minX:175.0,maxX:214.0,minZ:-98.0,maxZ:-87.8}];
export const cartTurnouts=[{x:183,z:-111,r:2.8},{x:263,z:-111,r:2.8},{x:289,z:-111,r:2.8},{x:369,z:-111,r:2.8}];
export const GOLF_CLUB_SIGN={x:173.5,z:-109,yaw:-.76};
export function golfClubSignBlocked(x:number,z:number,margin=0){
  const d=x-GOLF_CLUB_SIGN.x,t=z-GOLF_CLUB_SIGN.z;
  return Math.abs(d*.69-t*.724)<.46+margin&&Math.abs(d*.724+t*.69)<2.82+margin;
}
export const golfCarts=slots.map((x,i)=>({id:"GOLF-"+(i+1),x,z:-96,color:i%2?"#e5d4aa":"#9c3227",start:{x,z:-96,yaw:Math.PI}}));
const poses=new Map<string,CartPosition>(golfCarts.map(c=>[c.id,{...c.start}]));
export function cartPosition(id:string){return poses.get(id)!;}
export function setCartPosition(id:string,pos:CartPosition){poses.set(id,pos);}
export function cartPose(pos:CartPosition){return pos;}
type Segment={a:Point;b:Point;dx:number;dz:number;l2:number};
const cell=5,bins=new Map<string,Segment[]>();
for(const edge of cartPaths)for(let i=1;i<edge.points.length;i++){
  const a=edge.points[i-1],b=edge.points[i],dx=b.x-a.x,dz=b.z-a.z,l2=dx*dx+dz*dz;
  if(l2<1e-8)continue;
  const seg={a,b,dx,dz,l2},r=CART_PATH_RADIUS;
  for(let x=Math.floor((Math.min(a.x,b.x)-r)/cell);x<=Math.floor((Math.max(a.x,b.x)+r)/cell);x++)
    for(let z=Math.floor((Math.min(a.z,b.z)-r)/cell);z<=Math.floor((Math.max(a.z,b.z)+r)/cell);z++){
      const key=x+":"+z,bucket=bins.get(key)??[];bucket.push(seg);bins.set(key,bucket);
    }
}
export function onGolfCartPath(x:number,z:number,margin=0){
  if(cartManeuverPads.some(a=>x>=a.minX+margin&&x<=a.maxX-margin&&z>=a.minZ+margin&&z<=a.maxZ-margin))return true;
  if(cartTurnouts.some(a=>Math.hypot(x-a.x,z-a.z)<=a.r-margin))return true;
  const nearby=bins.get(Math.floor(x/cell)+":"+Math.floor(z/cell))??[];
  return nearby.some(s=>{
    const t=Math.max(0,Math.min(1,((x-s.a.x)*s.dx+(z-s.a.z)*s.dz)/s.l2));
    return (x-s.a.x-s.dx*t)**2+(z-s.a.z-s.dz*t)**2<=(CART_PATH_RADIUS-margin)**2;
  });
}
export function cartObstacle(x:number,z:number,ignore?:string){
  return golfCarts.some(c=>{if(c.id===ignore)return false;const q=cartPosition(c.id),dx=x-q.x,dz=z-q.z,cs=Math.cos(q.yaw),sn=Math.sin(q.yaw);return Math.abs(dx*cs-dz*sn)<1.38&&Math.abs(dx*sn+dz*cs)<1.88;});
}
function overlap(p:CartPosition,q:CartPosition){
  const dx=q.x-p.x,dz=q.z-p.z,axes=(a:number)=>[[Math.cos(a),-Math.sin(a)],[Math.sin(a),Math.cos(a)]];
  const a=axes(p.yaw),b=axes(q.yaw);
  // Oriented-box separation keeps carts from going through one another.
  return [...a,...b].every(([x,z])=>Math.abs(dx*x+dz*z)<.98*(Math.abs(x*a[0][0]+z*a[0][1])+Math.abs(x*b[0][0]+z*b[0][1]))+1.36*(Math.abs(x*a[1][0]+z*a[1][1])+Math.abs(x*b[1][0]+z*b[1][1])));
}
// Turning is allowed at a standstill just like a rental car. Only translation
// is restricted by the paved surface, so an edge cannot freeze the steering.
// Keep physical obstacles and other carts solid even while turning.
export function cartCanRotate(p:CartPosition,id:string){
  if(!golfCarts.every(other=>other.id===id||!overlap(p,cartPosition(other.id))))return false;
  const c=Math.cos(p.yaw),s=Math.sin(p.yaw);
  for(const x of [-.94,0,.94])for(const z of [-1.35,0,1.35]){
    const a=p.x+x*c+z*s,b=p.z-x*s+z*c;
    if(golfClubSignBlocked(a,b,.10)||Math.abs(a-195.5)<9.3&&Math.abs(b+103)<5.1)return false;
  }
  return true;
}
export function cartClear(p:CartPosition,id:string){
  // Leave an inset from the path edge for the wheels, but don't demand that
  // every corner stay inside during a turn (which locks a cart sideways).
  return onGolfCartPath(p.x,p.z,.80)&&cartCanRotate(p,id);
}
