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
for(const x of slots){node("aisle"+x,x,-91.5);node("bay"+x,x,-97);}
let last="entry";
for(const n of slots.map(x=>"aisle"+x)){link(last,n);last=n;}
slots.forEach(x=>link("bay"+x,"aisle"+x));
export const CART_PATH_RADIUS=1.8;
export const golfCarts=slots.map((x,i)=>({id:"GOLF-"+(i+1),x,z:-97,color:i%2?"#e5d4aa":"#9c3227",start:{x,z:-97,yaw:Math.PI}}));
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
export function onGolfCartPath(x:number,z:number){
  const nearby=bins.get(Math.floor(x/cell)+":"+Math.floor(z/cell))??[];
  return nearby.some(s=>{
    const t=Math.max(0,Math.min(1,((x-s.a.x)*s.dx+(z-s.a.z)*s.dz)/s.l2));
    return (x-s.a.x-s.dx*t)**2+(z-s.a.z-s.dz*t)**2<=CART_PATH_RADIUS**2;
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
export function cartClear(p:CartPosition,id:string){
  const c=Math.cos(p.yaw),s=Math.sin(p.yaw);
  // All four wheels, the centre, and the front/rear axle midpoints must stay on the path.
  for(const x of [-.83,0,.83])for(const z of [-1.15,0,1.15])
    if(!onGolfCartPath(p.x+x*c+z*s,p.z-x*s+z*c))return false;
  return golfCarts.every(other=>other.id===id||!overlap(p,cartPosition(other.id)));
}
