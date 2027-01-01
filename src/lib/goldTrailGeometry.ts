import { GOLD_START_X,GOLD_NORTH,GOLD_STEP,goldSpan,goldSection,goldFeature,GOLD_BRIDGE_HALF,goldWalkHeight,goldOnBridge,goldPath,goldDenTrailField,goldSurface,goldRandom,type GoldDen } from "./westGoldTrail";

export const GOLD_GRAVEL_COLOR="#b39f77";
export const GOLD_GRAVEL_LIFT=.23;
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
  return goldSurface(x,z)+GOLD_GRAVEL_LIFT;
}
// Only a small portion of each den chunk is remeshed. All triangles are a
// clipped 2D union, so no two surfaces cross or fight for the same pixel.
export function goldJunctionMesh(den:GoldDen):JunctionMesh{
  const {west,east}=goldJunctionBounds(den),step=.42;
  const terrain=goldSpan(goldSection(den.x)),terrainStep=(terrain.east-terrain.west)/Math.ceil((terrain.east-terrain.west)/GOLD_STEP);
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
    const poly:SurfacePoint[]=out.map(p=>[p.x,p.z]);
    const grid=(p:SurfacePoint)=>{
      const u=(terrain.east-p[0])/terrainStep,v=(p[1]-GOLD_NORTH)/GOLD_STEP;
      const i=Math.floor(u),j=Math.floor(v);return {i,j,side:u-i+v-j<=1};
    };
    const cells=poly.map(grid),first=cells[0];
    function emit(piece:SurfacePoint[]){
      if(piece.length<3)return;
      const aId=vertex({x:piece[0][0],z:piece[0][1],sdf:0});
      for(let i=1;i+1<piece.length;i++){
        const bId=vertex({x:piece[i][0],z:piece[i][1],sdf:0}),cId=vertex({x:piece[i+1][0],z:piece[i+1][1],sdf:0});
        const a=vertices[aId],b=vertices[bId],c=vertices[cId];
        const area=(b.z-a.z)*(c.x-a.x)-(b.x-a.x)*(c.z-a.z);
        if(aId!==bId&&aId!==cId&&bId!==cId&&Math.abs(area)>1e-10)indices.push(aId,...(area>0?[bId,cId]:[cId,bId]));
      }
    }
    if(cells.every(c=>c.i===first.i&&c.j===first.j&&c.side===first.side)){emit(poly);return;}
    for(let i=Math.min(...cells.map(c=>c.i));i<=Math.max(...cells.map(c=>c.i));i++)
      for(let j=Math.min(...cells.map(c=>c.j));j<=Math.max(...cells.map(c=>c.j));j++){
        const x=terrain.east-i*terrainStep,z=GOLD_NORTH+j*GOLD_STEP;
        const A:SurfacePoint=[x,z],B:SurfacePoint=[x-terrainStep,z],C:SurfacePoint=[x,z+GOLD_STEP],D:SurfacePoint=[x-terrainStep,z+GOLD_STEP];
        for(const tri of [[A,B,C],[B,D,C]]){
          const orient=Math.sign(cross(tri[0],tri[1],tri[2]));let piece=poly;
          for(let k=0;k<3&&piece.length;k++)piece=clip(piece,tri[k],tri[(k+1)%3],orient);
          emit(piece);
        }
      }
  }
  for(let i=0;i<nx;i++)for(let j=0;j<nz;j++){
    const a=points[i*(nz+1)+j],b=points[i*(nz+1)+j+1],c=points[(i+1)*(nz+1)+j+1],d=points[(i+1)*(nz+1)+j];
    if(Math.min(a.sdf,b.sdf,c.sdf,d.sdf)>0)continue;
    triangle(a,b,c);triangle(a,c,d);
  }
  return {vertices,indices,west,east};
}


type SurfacePoint=[number,number];
type StripVertex=GroundVertex&{bridge:boolean};
type StripMesh={vertices:StripVertex[];indices:number[]};
const cross=(a:SurfacePoint,b:SurfacePoint,p:SurfacePoint)=>(b[0]-a[0])*(p[1]-a[1])-(b[1]-a[1])*(p[0]-a[0]);
function clip(poly:SurfacePoint[],a:SurfacePoint,b:SurfacePoint,orient:number){
 const out:SurfacePoint[]=[];
 for(let i=0;i<poly.length;i++){
  const p=poly[i],q=poly[(i+1)%poly.length],dp=cross(a,b,p)*orient,dq=cross(a,b,q)*orient;
  if(dp>=-1e-8)out.push(p);
  if((dp<-1e-8)!==(dq<-1e-8)){const t=dp/(dp-dq);out.push([p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t]);}
 }
 return out;
}
// Split the gravel along each terrain triangle, not a chord over uneven land.
export function goldMainTrailMesh(chunk:number,junction?:{east:number;west:number}|null):StripMesh{
 const {east,west}=goldSpan(chunk),n=Math.ceil((east-west)/1.6),step=(east-west)/Math.ceil((east-west)/GOLD_STEP);
 const feature=goldFeature(chunk),xs=Array.from({length:n+1},(_,i)=>east-(east-west)*i/n);
 if(junction)xs.push(junction.east,junction.west);
 if(feature.bridge&&feature.x-GOLD_BRIDGE_HALF>west)xs.push(feature.x-GOLD_BRIDGE_HALF,feature.x+GOLD_BRIDGE_HALF);
 xs.sort((a,b)=>b-a);const rows=xs.filter((x,i)=>i===0||Math.abs(x-xs[i-1])>1e-7);
 const vertices:StripVertex[]=[],indices:number[]=[];
 function emit(poly:SurfacePoint[],bridge:boolean){
  if(poly.length<3)return;
  const base=vertices.length;
  for(const [x,z] of poly){
   const join=bridge&&Math.abs(Math.abs(x-feature.x)-GOLD_BRIDGE_HALF)<1e-6;
   const y=(bridge&&!join?goldWalkHeight(x,z):goldSurface(x,z))+GOLD_GRAVEL_LIFT;
   vertices.push({x,z,y,shade:bridge?(Math.floor(x*2)%2===0?.87:1.12):goldGravelShade(x),bridge});
  }
  for(let i=1;i+1<poly.length;i++){const a=cross(poly[0],poly[i],poly[i+1]);if(Math.abs(a)>1e-9)indices.push(base,...(a>0?[base+i+1,base+i]:[base+i,base+i+1]));}
 }
 for(let i=1;i<rows.length;i++){
  const a=rows[i-1],b=rows[i];
  if(junction&&a>junction.west+1e-7&&b<junction.east-1e-7)continue;
  const p=goldPath(a),q=goldPath(b);
  const poly:SurfacePoint[]=[[a,p.z-p.width],[b,q.z-q.width],[b,q.z+q.width],[a,p.z+p.width]];
  if(goldOnBridge((a+b)/2)){emit(poly,true);continue;}
  const i0=Math.max(0,Math.floor((east-a)/step)),i1=Math.min(Math.ceil((east-west)/step)-1,Math.floor((east-b)/step));
  const j0=Math.floor((Math.min(...poly.map(v=>v[1]))-GOLD_NORTH)/GOLD_STEP),j1=Math.floor((Math.max(...poly.map(v=>v[1]))-GOLD_NORTH)/GOLD_STEP);
  for(let k=i0;k<=i1;k++)for(let j=j0;j<=j1;j++){
   const x=east-k*step,z=GOLD_NORTH+j*GOLD_STEP;
   const A:SurfacePoint=[x,z],B:SurfacePoint=[x-step,z],C:SurfacePoint=[x,z+GOLD_STEP],D:SurfacePoint=[x-step,z+GOLD_STEP];
   for(const tri of [[A,B,C],[B,D,C]]){
    const orient=Math.sign(cross(tri[0],tri[1],tri[2]));let piece=poly;
    for(let t=0;t<3&&piece.length;t++)piece=clip(piece,tri[t],tri[(t+1)%3],orient);
    emit(piece,false);
   }
  }
 }
 return {vertices,indices};
}
