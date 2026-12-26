// Shared painted paths and cart navigation. Vehicles never leave this graph.
type Point={x:number;z:number};
type Edge={a:string;b:string;points:Point[];lengths:number[];length:number};
export type CartPosition={edge:number;d:number;dir:1|-1};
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
const starts=slots.map(x=>link("bay"+x,"aisle"+x));
export const golfCarts=slots.map((x,i)=>({id:"GOLF-"+(i+1),x,z:-97,color:i%2?"#e5d4aa":"#9c3227",start:{edge:starts[i],d:0,dir:1 as const}}));
const poses=new Map<string,CartPosition>(golfCarts.map(c=>[c.id,{...c.start}]));
export function cartPosition(id:string){return poses.get(id)!;}
export function setCartPosition(id:string,pos:CartPosition){poses.set(id,pos);}
function segment(e:Edge,d:number){
  let i=0;d=Math.max(0,Math.min(e.length,d));
  while(i<e.lengths.length-1&&d>e.lengths[i])d-=e.lengths[i++];
  const a=e.points[i],b=e.points[i+1],u=d/e.lengths[i];return {x:a.x+(b.x-a.x)*u,z:a.z+(b.z-a.z)*u,dx:(b.x-a.x)/e.lengths[i],dz:(b.z-a.z)/e.lengths[i]};
}
export function cartPose(pos:CartPosition){const q=segment(cartPaths[pos.edge],pos.d);return {x:q.x,z:q.z,yaw:Math.atan2(-q.dx*pos.dir,-q.dz*pos.dir)};}
export function cartObstacle(x:number,z:number,ignore?:string){
  return golfCarts.some(c=>{if(c.id===ignore)return false;const q=cartPose(cartPosition(c.id)),dx=x-q.x,dz=z-q.z,cs=Math.cos(q.yaw),sn=Math.sin(q.yaw);return Math.abs(dx*cs-dz*sn)<1.38&&Math.abs(dx*sn+dz*cs)<1.88;});
}
export function cartClear(pos:CartPosition,id:string){
  const p=cartPose(pos);
  return golfCarts.every(c=>{if(c.id===id)return true;const q=cartPose(cartPosition(c.id));return Math.hypot(p.x-q.x,p.z-q.z)>2.65;});
}
// Advance continuously along the path, choosing a real connected edge at a junction.
// Steering is a turn preference, not permission to steer onto grass.
export function advanceCart(start:CartPosition,metres:number,turn:number):CartPosition{
  let pos={...start},left=Math.abs(metres),reverse=metres<0?-1:1;
  for(let count=0;left>1e-6&&count<16;count++){
    const e=cartPaths[pos.edge],travel=pos.dir*reverse,room=travel>0?e.length-pos.d:pos.d;
    if(left<=room){pos.d+=travel*left;return pos;}
    pos.d=travel>0?e.length:0;left-=room;
    const end=travel>0?e.b:e.a,prev=segment(e,pos.d),ix=prev.dx*travel,iz=prev.dz*travel;
    const options=cartPaths.flatMap((r,i)=>{
      if(i===pos.edge||r.a!==end&&r.b!==end)return [];
      const dir=r.a===end?1:-1,q=segment(r,dir>0?0:r.length),ox=q.dx*dir,oz=q.dz*dir;
      const angle=Math.atan2(iz*ox-ix*oz,ix*ox+iz*oz);
      return [{i,dir,angle,target:dir>0?r.b:r.a}];
    });
    if(!options.length)return pos;
    // In parking, neutral steering favors the course entrance over a dead end.
    let choice=options.slice().sort((a,b)=>Math.abs(a.angle)-Math.abs(b.angle))[0];
    if(turn>.25){const left=options.filter(v=>v.angle>.15).sort((a,b)=>b.angle-a.angle)[0];if(left)choice=left;}
    else if(turn<-.25){const right=options.filter(v=>v.angle<-.15).sort((a,b)=>a.angle-b.angle)[0];if(right)choice=right;}
    else if(end==="entry"&&options.some(v=>v.target==="west0"))choice=options.find(v=>v.target==="west0")!;
    else if(end.startsWith("aisle")&&e.a.startsWith("bay"))choice=options.slice().sort((a,b)=>Math.abs(nodes[a.target].x-177)-Math.abs(nodes[b.target].x-177))[0];
    pos={edge:choice.i,d:choice.dir>0?0:cartPaths[choice.i].length,dir:(choice.dir*reverse) as 1|-1};
  }
  return pos;
}
