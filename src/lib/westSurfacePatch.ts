import { WEST_TERRAIN_START_X,WEST_TERRAIN_NORTH,WEST_TERRAIN_STEP,westTerrainSurface } from "./westHighway";
export type SurfacePoint=[number,number]; // world x,z
const cross=(a:SurfacePoint,b:SurfacePoint,p:SurfacePoint)=>(b[0]-a[0])*(p[1]-a[1])-(b[1]-a[1])*(p[0]-a[0]);
function clip(poly:SurfacePoint[],a:SurfacePoint,b:SurfacePoint,orientation:number){
  const out:SurfacePoint[]=[];
  for(let i=0;i<poly.length;i++){
    const p=poly[i],q=poly[(i+1)%poly.length],dp=cross(a,b,p)*orientation,dq=cross(a,b,q)*orientation;
    if(dp>=-1e-8)out.push(p);
    if((dp < -1e-8)!==(dq < -1e-8)){
      const t=dp/(dp-dq);out.push([p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t]);
    }
  }
  return out;
}
function emit(poly:SurfacePoint[],lift:number,pos:number[],indices:number[]){
  if(poly.length<3)return;
  const base=pos.length/3;
  for(const [x,z] of poly)pos.push(x,westTerrainSurface(x,z)+lift,z);
  for(let k=1;k<poly.length-1;k++){
    const a=cross(poly[0],poly[k],poly[k+1]);
    if(Math.abs(a)<1e-9)continue;
    // XZ clockwise produces an upward normal.
    if(a>0)indices.push(base,base+k+1,base+k);else indices.push(base,base+k,base+k+1);
  }
}
/** Split a convex road/driveway polygon exactly at the underlying terrain
 * triangle boundaries instead of floating a broad chord over a lumpy mesh.
 * Each result triangle is parallel to one terrain triangle at the given lift.
 */
export function appendWestSurfacePolygon(poly:SurfacePoint[],lift:number,pos:number[],indices:number[]){
  if(poly.length<3)return;
  const maxX=Math.max(...poly.map(p=>p[0])),minX=Math.min(...poly.map(p=>p[0]));
  const minZ=Math.min(...poly.map(p=>p[1])),maxZ=Math.max(...poly.map(p=>p[1]));
  const step=WEST_TERRAIN_STEP;
  // Original mainland road stub before the streamed west mesh is flat.
  if(minX>=WEST_TERRAIN_START_X){emit(poly,lift,pos,indices);return;}
  if(maxX>WEST_TERRAIN_START_X){
    const east=clip(poly,[WEST_TERRAIN_START_X,0],[WEST_TERRAIN_START_X,1],-1);emit(east,lift,pos,indices);
    poly=clip(poly,[WEST_TERRAIN_START_X,0],[WEST_TERRAIN_START_X,1],1);
  }
  const i0=Math.max(0,Math.floor((WEST_TERRAIN_START_X-maxX)/step));
  const i1=Math.floor((WEST_TERRAIN_START_X-minX)/step);
  const j0=Math.floor((minZ-WEST_TERRAIN_NORTH)/step),j1=Math.floor((maxZ-WEST_TERRAIN_NORTH)/step);
  for(let i=i0;i<=i1;i++)for(let j=j0;j<=j1;j++){
    const x=WEST_TERRAIN_START_X-i*step,z=WEST_TERRAIN_NORTH+j*step;
    const a:SurfacePoint=[x,z],b:SurfacePoint=[x-step,z],c:SurfacePoint=[x,z+step],d:SurfacePoint=[x-step,z+step];
    for(const tri of [[a,b,c],[b,d,c]]){
      const orient=Math.sign(cross(tri[0],tri[1],tri[2]));
      let piece=poly;for(let k=0;k<3&&piece.length;k++)piece=clip(piece,tri[k],tri[(k+1)%3],orient);
      emit(piece,lift,pos,indices);
    }
  }
}
