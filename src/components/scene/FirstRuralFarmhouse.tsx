"use client";
import { useEffect,useMemo,useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { BufferGeometry,CanvasTexture,DoubleSide,Float32BufferAttribute,Group,SRGBColorSpace,Shape,ExtrudeGeometry,RepeatWrapping,ShapeUtils,Vector2 } from "three";
import { westLotById,westTerrainSurface,firstFarmhouseYaw,type WestLot } from "@/lib/westHighway";
import ResidentialEntranceDoor from "./ResidentialEntranceDoor";
import {residentialPilotEnabled} from "@/data/residentialPreview";
import {useGameStore} from "@/state/gameStore";
import FlightObstacleGroup from "./FlightObstacleGroup";
import { appendWestSurfacePolygon } from "@/lib/westSurfacePatch";

// A single authored, textured exterior. Keep the permanent silhouette and
// physical collision meshes independent from camera-dependent small details.
type V=[number,number,number];
type MapKind="siding"|"roof"|"brick"|"wood"|"gravel";
export function texture(kind:MapKind,baseColor?:string,noiseCount=11000){
  const canvas=document.createElement("canvas");canvas.width=canvas.height=256;
  const c=canvas.getContext("2d")!;
  const colors={siding:"#778087",roof:"#45474a",brick:"#935b49",wood:"#a88961",gravel:"#9e9583"};
  c.fillStyle=baseColor??colors[kind];c.fillRect(0,0,256,256);
  let seed=917;const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
  for(let i=0;i<noiseCount;i++){
    const a=random(),x=random()*256,y=random()*256;
    c.fillStyle=a<.5?"rgba(12,13,10,.075)":"rgba(255,245,226,.09)";
    c.fillRect(x,y,kind==="wood"||kind==="siding"?4+random()*20:1+random()*3,1+random()*1.7);
  }
  if(kind==="siding"||kind==="wood"){
    for(let y=0;y<256;y+=16){
      c.fillStyle="rgba(20,22,20,.39)";c.fillRect(0,y,256,1);
      c.fillStyle="rgba(250,245,229,.23)";c.fillRect(0,y+1,256,1);
    }
  }
  if(kind==="roof"||kind==="brick"){
    const h=kind==="brick"?24:32,w=kind==="brick"?54:64;
    c.strokeStyle=kind==="brick"?"#c1b4a0":"#292d30";c.lineWidth=kind==="brick"?2:1.4;
    for(let y=0,row=0;y<256;y+=h,row++){
      c.beginPath();c.moveTo(0,y);c.lineTo(256,y);c.stroke();
      for(let x=(row%2)*w/2-w;x<256;x+=w){c.beginPath();c.moveTo(x,y);c.lineTo(x,y+h);c.stroke();}
    }
  }
  const t=new CanvasTexture(canvas);t.colorSpace=SRGBColorSpace;t.wrapS=t.wrapT=RepeatWrapping;t.anisotropy=4;return t;
}
export function Box({p,s,color,map,rot,metal=0}:{p:V;s:V;color?:string;map?:CanvasTexture;rot?:V;metal?:number}){
  return <mesh position={p} rotation={rot}><boxGeometry args={s}/><meshStandardMaterial color={color??"#ffffff"} map={map} roughness={.86} metalness={metal}/></mesh>;
}
function Gable({w,depth,rise,y,z,x,map}:{w:number;depth:number;rise:number;y:number;z:number;x:number;map:CanvasTexture}){
  const geometry=useMemo(()=>{
    const s=new Shape();s.moveTo(-w/2,0);s.lineTo(w/2,0);s.lineTo(0,rise);s.closePath();
    return new ExtrudeGeometry(s,{depth,bevelEnabled:false});
  },[w,depth,rise]);
  useEffect(()=>()=>geometry.dispose(),[geometry]);
  return <mesh position={[x,y,z-depth/2]} geometry={geometry}><meshStandardMaterial map={map} roughness={.9}/></mesh>;
}
export function Roof({x,z,w,d,y,rise,siding,roof}:{x:number;z:number;w:number;d:number;y:number;rise:number;siding:CanvasTexture;roof:CanvasTexture}){
  const half=w/2+.35,angle=Math.atan2(rise,w/2),slope=half/Math.cos(angle),mid=y+rise-Math.tan(angle)*half/2;
  return <>
    <Gable x={x} z={z} y={y} w={w} depth={d} rise={rise} map={siding}/>
    {[-1,1].map(side=><group key={side}>
      <Box p={[x+side*half/2,mid,z]} s={[slope,.16,d+.7]} rot={[0,0,-side*angle]} map={roof}/>
      {[-1,1].map(end=><Box key={end} p={[x+side*half/2,mid-.11,z+end*(d/2+.34)]} s={[slope,.20,.11]} rot={[0,0,-side*angle]} color="#d6d0bd"/>)}
      <Box p={[x+side*half,y-.35*Math.tan(angle)-.06,z]} s={[.16,.18,d+.7]} color="#d6d0bd"/>
    </group>)}
    <Box p={[x,y+rise+.08,z]} s={[.21,.12,d+.7]} color="#3c4144"/>
  </>;
}
export function Window({x,y,z,w=1.3,h=1.22,yaw=0}:{x:number;y:number;z:number;w?:number;h?:number;yaw?:number}){
  return <group position={[x,y,z]} rotation={[0,yaw,0]}>
    <Box p={[0,0,.01]} s={[w+.19,h+.19,.12]} color="#d6d0bd"/>
    <Box p={[0,0,.08]} s={[w,h,.04]} color="#52666d" metal={.25}/>
    <Box p={[-w*.22,0,.105]} s={[w*.29,h*.83,.015]} color="#809395" metal={.18}/>
    <Box p={[0,0,.14]} s={[.045,h,.045]} color="#e2ddcd"/>
    <Box p={[0,0,.14]} s={[w,.045,.045]} color="#e2ddcd"/>
    <Box p={[0,-h/2-.08,.15]} s={[w+.24,.10,.25]} color="#e5dfcb"/>
  </group>;
}
const lot=westLotById(1)!;
const yaw=firstFarmhouseYaw(lot),cos=Math.cos(yaw),sin=Math.sin(yaw);
function world(x:number,z:number):[number,number]{return [lot.x+cos*x+sin*z,lot.z-sin*x+cos*z];}
function grade(x:number,z:number){const [a,b]=world(x,z);return westTerrainSurface(a,b);}
// Unlike a fan of arbitrary terrain sample points, split even a concave
// parking apron into triangles and clip each to the actual terrain grid.
export function conformingLotPatch(site:WestLot,base:number,pts:[number,number][],lift=.055){
  const wy=firstFarmhouseYaw(site),c=Math.cos(wy),s=Math.sin(wy),world=(x:number,z:number):[number,number]=>[site.x+c*x+s*z,site.z-s*x+c*z];
  const pos:number[]=[],uv:number[]=[],index:number[]=[];
  const triangles=ShapeUtils.triangulateShape(pts.map(p=>new Vector2(...p)),[]);
  for(const tri of triangles)appendWestSurfacePolygon(tri.map(i=>world(...pts[i])),lift,pos,index);
  for(let i=0;i<pos.length;i+=3){
    const dx=pos[i]-site.x,dz=pos[i+2]-site.z,x=c*dx-s*dz,z=s*dx+c*dz;
    pos[i]=x;pos[i+1]-=base;pos[i+2]=z;uv.push(x*.2,z*.2);
  }
  const g=new BufferGeometry();g.setAttribute("position",new Float32BufferAttribute(pos,3));g.setAttribute("uv",new Float32BufferAttribute(uv,2));g.setIndex(index);g.computeVertexNormals();g.computeBoundingSphere();return g;
}
export default function FirstRuralFarmhouse(){
  const maps=useMemo(()=>({siding:texture("siding"),roof:texture("roof"),brick:texture("brick"),wood:texture("wood"),gravel:texture("gravel")}),[]);
  const base=useMemo(()=>Math.max(...[-6,0,7].flatMap(x=>[-5,0,3].map(z=>grade(x,z))))+.04,[]);
  const apron=useMemo(()=>conformingLotPatch(lot,base,[[-2.3,6.7],[2.3,6.7],[7.6,4.8],[7.6,2.23],[2.55,2.23],[2.55,4.2],[-2.3,5.5]]),[base]);
  const walk=useMemo(()=>conformingLotPatch(lot,base,[[-2.2,6.7],[-.9,6.7],[-.9,3.8],[-2.2,3.8]],.075),[base]);
  const details=useRef<Group>(null);
  const activeDoor=useGameStore(state=>state.inventoryStatus==="ready"&&state.residentialTestEnabled)&&residentialPilotEnabled();
  useEffect(()=>()=>{Object.values(maps).forEach(x=>x.dispose());apron.dispose();walk.dispose();},[maps,apron,walk]);
  useFrame(({camera})=>{
    if(!details.current)return;
    const dist=Math.hypot(camera.position.x-lot.x,camera.position.y-base,camera.position.z-lot.z);
    if(dist<110)details.current.visible=true;else if(dist>135)details.current.visible=false;
  });
  // Front faces the road. Ground layout is shared with the street collision
  // helper; residential pilot doors render only on preview.
  return <group position={[lot.x,base,lot.z]} rotation={[0,yaw,0]}>
    <mesh geometry={apron} raycast={()=>null}><meshStandardMaterial map={maps.gravel} side={DoubleSide} roughness={1}/></mesh>
    <mesh geometry={walk} raycast={()=>null}><meshStandardMaterial color="#b4aa92" side={DoubleSide} roughness={1}/></mesh>
    <FlightObstacleGroup>
      <Box p={[-1.55,-.22,-1.55]} s={[8.8,.66,7.1]} color="#87857c"/>
      <Box p={[-1.55,1.59,-1.55]} s={[8.6,3.18,7]} map={maps.siding}/>
      <Roof x={-1.55} z={-1.55} w={8.6} d={7} y={3.18} rise={2.0} siding={maps.siding} roof={maps.roof}/>
      <Box p={[4.85,-.22,-1.55]} s={[4.3,.66,7.5]} color="#87857c"/>
      <Box p={[4.85,1.35,-1.55]} s={[4.2,2.7,7.4]} map={maps.siding}/>
      <Roof x={4.85} z={-1.55} w={4.2} d={7.4} y={2.7} rise={1.45} siding={maps.siding} roof={maps.roof}/>
      <Box p={[-4.3,4.8,-2.55]} s={[.67,2.15,.68]} map={maps.brick}/>
      <Box p={[-4.3,5.92,-2.55]} s={[.81,.16,.83]} color="#b9afa0"/>
      <Box p={[-1.55,.04,2.83]} s={[6.1,.18,1.7]} map={maps.wood}/>
      <Box p={[-1.55,2.75,2.83]} s={[6.44,.15,2.1]} rot={[.18,0,0]} map={maps.roof}/>
      {[-4.48,-2.77,.0,1.38].map(x=><Box key={x} p={[x,1.35,3.55]} s={[.17,2.5,.17]} map={maps.wood}/>)}
    </FlightObstacleGroup>
    <Window x={-4.1} y={1.65} z={1.98} w={1.45}/>
    <Window x={.18} y={1.65} z={1.98} w={1.45}/>
    <Window x={-5.87} y={1.68} z={-1.7} yaw={-Math.PI/2}/>
    <Window x={6.98} y={1.65} z={-1.55} yaw={Math.PI/2}/>
    <Window x={-3.65} y={1.62} z={-5.07} yaw={Math.PI}/>
    <Window x={.6} y={1.62} z={-5.07} yaw={Math.PI}/>
    <Box p={[-1.55,1.11,2.02]} s={[1.12,2.22,.13]} color="#dfd7c6"/>
    {activeDoor?<ResidentialEntranceDoor lot={1} color="#9b9c89" width={.88}/>:<>
    <Box p={[-1.55,1.12,2.1]} s={[.88,2.05,.10]} color="#9b9c89"/>
    <Box p={[-1.55,1.64,2.16]} s={[.55,.53,.035]} color="#657d81"/>
    </>}
    <Box p={[4.85,1.10,2.19]} s={[3.6,2.17,.13]} color="#e6deca"/>
    <Box p={[4.85,1.09,2.27]} s={[3.28,2.0,.06]} color="#c1c1b8"/>
    <Box p={[-1.55,.09,3.92]} s={[1.34,.18,.45]} map={maps.wood}/>
    <group ref={details} visible={false}>
      {[-5.88,2.77].map(x=><Box key={x} p={[x,1.61,1.98]} s={[.13,3.22,.14]} color="#ded8c8"/>)}
      {[-4.5,-3,-.1,1.36].map(x=><Box key={x} p={[x,2.46,3.55]} s={[.30,.32,.24]} color="#ac8c63"/>)}
      {[-4.38,-3.95,-3.52,-3.09,-.04,.39,.82,1.25].map(x=><Box key={x} p={[x,.53,3.55]} s={[.065,.87,.065]} color="#b29a74"/>)}
      <Box p={[-3.77,.98,3.55]} s={[1.66,.11,.12]} color="#a5885f"/>
      <Box p={[.60,.98,3.55]} s={[1.55,.11,.12]} color="#a5885f"/>
      {[.33,.80,1.27,1.74].map(y=><Box key={y} p={[4.85,y,2.31]} s={[3.28,.027,.022]} color="#9b9b91"/>)}
      {[3.6,4.45,5.3,6.15].map(x=><Box key={x} p={[x,1.83,2.34]} s={[.56,.25,.035]} color="#65747a"/>)}
      {!activeDoor&&<><Box p={[-1.17,1.04,2.23]} s={[.055,.12,.055]} color="#c7aa6a" metal={.6}/>
      {[-1.72,-1.39].map(x=><Box key={x} p={[x,1.64,2.2]} s={[.035,.53,.025]} color="#d9d1bd"/>)}
      <Box p={[-1.55,1.64,2.20]} s={[.55,.035,.025]} color="#d9d1bd"/></>}
      <Box p={[-1.55,2.62,2.18]} s={[.18,.24,.17]} color="#393b37"/>
      <Box p={[4.85,2.5,2.24]} s={[.30,.15,.19]} color="#3f413d"/>
      {[-4.5,-3.8,-3.1,-2.4,-1.7,-1,.0,.7,1.4].map(x=><Box key={x} p={[x,.15,2.84]} s={[.025,.025,1.68]} color="#685543"/>)}
      {[-7.4,-5.95,-4.5,7.8].map(x=><Box key={x} p={[x,grade(x,7.6)-base+.5,7.6]} s={[.16,1,.16]} map={maps.wood}/>)}
      {[.40,.80].map(y=><Box key={y} p={[-5.95,grade(-5.95,7.6)-base+y,7.6]} s={[3.05,.13,.13]} map={maps.wood}/>)}
    </group>
  </group>;
}
