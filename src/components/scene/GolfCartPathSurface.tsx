"use client";
import { useEffect,useMemo } from "react";
import { BufferGeometry,Float32BufferAttribute,DoubleSide } from "three";
import { cartPaths,CART_PATH_RADIUS,cartManeuverPads,cartTurnouts } from "@/lib/golfCartPaths";
import { golfHeight } from "@/lib/golf";

// Actual geometry, instead of blurred marks in the grass colour texture.
// Short ribbons and round joints match the exact driveable capsule union.
function makePath(){
  const pos:number[]=[];
  function v(x:number,z:number){return [x,golfHeight(x,z)+.085,z];}
  function tri(a:number[],b:number[],c:number[]){pos.push(...a,...b,...c);}
  const r=CART_PATH_RADIUS;
  const joints=new Set<string>();
  function disk(x:number,z:number,r=CART_PATH_RADIUS){
    const k=x.toFixed(4)+":"+z.toFixed(4)+":"+r;if(joints.has(k))return;joints.add(k);
    const center=v(x,z),n=16;
    for(let i=0;i<n;i++){
      const a=i*Math.PI*2/n,b=(i+1)*Math.PI*2/n;
      // Two rings keep the discs close to the terrain on slopes.
      const ai=v(x+Math.cos(a)*r*.5,z+Math.sin(a)*r*.5),bi=v(x+Math.cos(b)*r*.5,z+Math.sin(b)*r*.5),
        ao=v(x+Math.cos(a)*r,z+Math.sin(a)*r),bo=v(x+Math.cos(b)*r,z+Math.sin(b)*r);
      tri(center,bi,ai);tri(ai,bi,bo);tri(ai,bo,ao);
    }
  }
  for(const e of cartPaths){
    for(const p of e.points)disk(p.x,p.z);
    for(let i=1;i<e.points.length;i++){
      const a=e.points[i-1],b=e.points[i],dx=b.x-a.x,dz=b.z-a.z,len=Math.hypot(dx,dz);
      if(len<.001)continue;
      const nx=-dz/len,nz=dx/len,n=Math.ceil(len/.7),sides=6;
      for(let j=0;j<n;j++)for(let k=0;k<sides;k++){
        const t=j/n,u=(j+1)/n,l=-r+2*r*k/sides,m=-r+2*r*(k+1)/sides;
        const A=v(a.x+dx*t+nx*l,a.z+dz*t+nz*l),B=v(a.x+dx*u+nx*l,a.z+dz*u+nz*l),
          C=v(a.x+dx*u+nx*m,a.z+dz*u+nz*m),D=v(a.x+dx*t+nx*m,a.z+dz*t+nz*m);
        tri(A,D,B);tri(B,D,C);
      }
    }
  }
  for(const p of cartTurnouts)disk(p.x,p.z,p.r);
  for(const p of cartManeuverPads){
    const nx=Math.ceil((p.maxX-p.minX)/.7),nz=Math.ceil((p.maxZ-p.minZ)/.7);
    for(let i=0;i<nx;i++)for(let j=0;j<nz;j++){
      const x=p.minX+(p.maxX-p.minX)*i/nx,x2=p.minX+(p.maxX-p.minX)*(i+1)/nx,z=p.minZ+(p.maxZ-p.minZ)*j/nz,z2=p.minZ+(p.maxZ-p.minZ)*(j+1)/nz;
      const a=v(x,z),b=v(x2,z),c=v(x2,z2),d=v(x,z2);
      tri(a,d,b);tri(b,d,c);
    }
  }
  const g=new BufferGeometry();g.setAttribute("position",new Float32BufferAttribute(pos,3));g.computeVertexNormals();g.computeBoundingSphere();return g;
}
export default function GolfCartPathSurface(){
  const g=useMemo(makePath,[]);useEffect(()=>()=>g.dispose(),[g]);
  return <mesh geometry={g} raycast={()=>null}><meshStandardMaterial color="#b6a27b" roughness={1} side={DoubleSide}/></mesh>;
}
