"use client";
import { useEffect,useMemo } from "react";
import { BufferGeometry,Float32BufferAttribute,DataTexture,RGBAFormat,RepeatWrapping,SRGBColorSpace,LinearFilter,LinearMipmapLinearFilter,DoubleSide } from "three";
import { PROMENADE_WIDTH,promenadeSections } from "@/lib/streetLayout";

// An original repeatable cobblestone material. Staggered, rounded stone
// setts with individual earthy grey tones; no heavy separate stone meshes.
function stoneTexture(){
  const size=256,cell=32,data=new Uint8Array(size*size*4);
  const hash=(x:number,y:number)=>{const v=Math.sin(x*127.1+y*311.7+19.37)*43758.5453;return v-Math.floor(v);};
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const row=Math.floor(y/cell),shifted=x+(row%2)*cell/2;
    const column=Math.floor(shifted/cell)%8;
    const u=shifted%cell,v=y%cell;
    const ax=Math.abs(u-cell/2),az=Math.abs(v-cell/2);
    const corner=Math.hypot(Math.max(0,ax-11.6),Math.max(0,az-11.6));
    const inside=corner<3.1&&ax<14.7&&az<14.7;
    const noise=(hash(x,y)-.5)*10;
    const tone=inside?124+hash(column,row)*47+noise+(u<4||v<4?9:0)-(u>28||v>28?12:0):73+noise;
    const k=(y*size+x)*4;
    data[k]=Math.round(tone+9);data[k+1]=Math.round(tone+6);data[k+2]=Math.round(tone);data[k+3]=255;
  }
  const map=new DataTexture(data,size,size,RGBAFormat);
  map.wrapS=map.wrapT=RepeatWrapping;map.colorSpace=SRGBColorSpace;
  map.magFilter=LinearFilter;map.minFilter=LinearMipmapLinearFilter;map.generateMipmaps=true;map.anisotropy=8;map.needsUpdate=true;
  return map;
}
function makeGeometry(){
  const p:number[]=[],uv:number[]=[],h=PROMENADE_WIDTH/2;
  const vertex=(x:number,z:number)=>{p.push(x,.105,z);uv.push(x/2.4,z/2.4);};
  for(const {from,to} of promenadeSections){
    if(to<=from)continue;
    vertex(-h,from);vertex(-h,to);vertex(h,from);
    vertex(h,from);vertex(-h,to);vertex(h,to);
  }
  const g=new BufferGeometry();
  g.setAttribute("position",new Float32BufferAttribute(p,3));g.setAttribute("uv",new Float32BufferAttribute(uv,2));g.computeVertexNormals();return g;
}
export default function TownPromenade(){
  const geometry=useMemo(makeGeometry,[]),map=useMemo(stoneTexture,[]);
  useEffect(()=>()=>{geometry.dispose();map.dispose()},[geometry,map]);
  return <group>
    {promenadeSections.map(({from,to})=>to>from&&<mesh key={from} position={[0,.051,(from+to)/2]}><boxGeometry args={[PROMENADE_WIDTH,.102,to-from]}/><meshStandardMaterial color="#79756d" roughness={1}/></mesh>)}
    <mesh geometry={geometry}><meshStandardMaterial map={map} roughness={.97} side={DoubleSide}/></mesh>
  </group>;
}
