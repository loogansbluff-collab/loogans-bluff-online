import { GOLD_START_X,goldPath,goldDenTrailField,goldSurface,goldRandom,type GoldDen } from "./westGoldTrail";

export const GOLD_GRAVEL_COLOR="#b39f77";
export const GOLD_GRAVEL_LIFT=.13;
const clamp=(x:number,a:number,b:number)=>Math.max(a,Math.min(b,x));
export function goldGravelShade(x:number){
  const t=(GOLD_START_X-x)/1.6,i=Math.floor(t),f=t-i;
  return .94+.1*(goldRandom(i)*(1-f)+goldRandom(i+1)*f);
}
export function goldJunctionBounds(den:GoldDen){
  return {west:Math.min(...den.samples.map(p=>p.x))-12,east:Math.max(...den.samples.map(p=>p.x))+12};
}
type V={x:number;z:number;sdf:number};
type GroundVertex={x:number;y:number;z:number;shade:number};
export type JunctionMesh={vertices:GroundVertex[];indices:number[];west:number;east:number};
export function goldTrailEdgeHeight(x:number,z:number){
  const p=goldPath(x),a=p.z-p.width,b=p.z+p.width;
  const t=clamp((z-a)/(b-a),0,1);
  return goldSurface(x,a)*(1-t)+goldSurface(x,b)*t+GOLD_GRAVEL_LIFT;
}
// Only a small portion of each den chunk is remeshed. All triangles are a
// clipped 2D union, so no two surfaces cross or fight for the same pixel.
export function goldJunctionMesh(den:GoldDen):JunctionMesh{
  const {west,east}=goldJunctionBounds(den),step=.42;
  const nx=Math.ceil((east-west)/step);
  let low=Infinity,high=-Infinity;
  for(let i=0;i<=nx;i++){
    const x=west+(east-west)*i/nx,p=goldPath(x);
    low=Math.min(low,p.z-p.width);high=Math.max(high,p.z+p.width);
  }
  for(const p of den.samples){low=Math.min(low,p.z-2.5);high=Math.max(high,p.z+2.5);}
  const bottom=Math.floor((low-2)/step)*step,top=Math.ceil((high+2)/step)*step,nz=Math.round((top-bottom)/step);
  const points:V[]=[];
  for(let i=0;i<=nx;i++)for(let j=0;j<=nz;j++){
    const x=west+(east-west)*i/nx,z=bottom+(top-bottom)*j/nz;
    // At the two cut rows, make the exact main-trail profile the boundary.
    const p=goldPath(x),sdf=i===0||i===nx?Math.abs(z-p.z)-p.width:goldDenTrailField(den,x,z);
    points.push({x,z,sdf});
  }
  const vertices:GroundVertex[]=[],indices:number[]=[],ids=new Map<string,number>();
  function vertex(p:V){
    const key=p.x.toFixed(7)+","+p.z.toFixed(7);
    const old=ids.get(key);if(old!==undefined)return old;
    const edge=Math.abs(p.x-west)<1e-6||Math.abs(p.x-east)<1e-6;
    const y=edge?goldTrailEdgeHeight(p.x,p.z):goldSurface(p.x,p.z)+GOLD_GRAVEL_LIFT;
    const n=vertices.length;vertices.push({x:p.x,y,z:p.z,shade:goldGravelShade(p.x)});ids.set(key,n);return n;
  }
  function triangle(a:V,b:V,c:V){
    const input=[a,b,c],out:V[]=[];
    for(let i=0;i<3;i++){
      const p=input[i],q=input[(i+1)%3];
      if(p.sdf<=0)out.push(p);
      if((p.sdf<=0)!==(q.sdf<=0)){
        const t=p.sdf/(p.sdf-q.sdf);
        out.push({x:p.x+(q.x-p.x)*t,z:p.z+(q.z-p.z)*t,sdf:0});
      }
    }
    if(out.length<3)return;
    const aId=vertex(out[0]);
    for(let i=1;i+1<out.length;i++){
      const bId=vertex(out[i]),cId=vertex(out[i+1]);
      const a=vertices[aId],b=vertices[bId],c=vertices[cId];
      const area=(b.z-a.z)*(c.x-a.x)-(b.x-a.x)*(c.z-a.z);
      if(aId!==bId&&aId!==cId&&bId!==cId&&area>1e-10)indices.push(aId,bId,cId);
    }
  }
  for(let i=0;i<nx;i++)for(let j=0;j<nz;j++){
    const a=points[i*(nz+1)+j],b=points[i*(nz+1)+j+1],c=points[(i+1)*(nz+1)+j+1],d=points[(i+1)*(nz+1)+j];
    if(Math.min(a.sdf,b.sdf,c.sdf,d.sdf)>0)continue;
    triangle(a,b,c);triangle(a,c,d);
  }
  return {vertices,indices,west,east};
}
