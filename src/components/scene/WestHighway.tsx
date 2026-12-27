"use client";
import { useEffect,useMemo,useRef,useState } from "react";
import { useFrame } from "@react-three/fiber";
import { BufferGeometry,CanvasTexture,Color,Float32BufferAttribute,SRGBColorSpace } from "three";
import TreeScenery,{type TreePlacement} from "./TreeScenery";
import FlightObstacleGroup from "./FlightObstacleGroup";
import { STREET_WIDTH } from "@/lib/streetDimensions";
import { useGameStore } from "@/state/gameStore";
import { WEST_CHUNK_LENGTH,WEST_TERRAIN_START_X,WEST_HIGHWAY_START_X,WEST_HIGHWAY_LENGTH,WEST_TERRAIN_STEP,WEST_TERRAIN_NORTH,WEST_TERRAIN_SOUTH,WEST_LAST_CHUNK,westTerrainHeight,westTerrainSurface,westRoadPose,westRoadCenter,westLakeAt,westLakeField,westLotsInChunk,westRandom,westHighwayTreeClear,westWingHeight,type WestLot } from "@/lib/westHighway";

const clamp=(v:number)=>Math.max(0,Math.min(1,v));
function span(chunk:number){
  const east=chunk<0?WEST_HIGHWAY_START_X:WEST_TERRAIN_START_X-chunk*WEST_CHUNK_LENGTH;
  const west=chunk<0?WEST_TERRAIN_START_X:east-WEST_CHUNK_LENGTH;
  return {east,west,start:WEST_HIGHWAY_START_X-east,end:Math.min(WEST_HIGHWAY_LENGTH,WEST_HIGHWAY_START_X-west)};
}
function meshGeometry(pos:number[],indices:number[],colors?:number[]){
  const g=new BufferGeometry();g.setAttribute("position",new Float32BufferAttribute(pos,3));
  if(colors)g.setAttribute("color",new Float32BufferAttribute(colors,3));
  g.setIndex(indices);g.computeVertexNormals();g.computeBoundingSphere();return g;
}
function terrain(chunk:number){
  const {east,west}=span(chunk),pos:number[]=[],idx:number[]=[],colors:number[]=[];
  const nx=Math.round((east-west)/WEST_TERRAIN_STEP),nz=Math.round((WEST_TERRAIN_SOUTH-WEST_TERRAIN_NORTH)/WEST_TERRAIN_STEP);
  const grass=new Color("#567c43"),pine=new Color("#34513c"),stone=new Color("#676d69"),light=new Color("#8a8a7c"),sand=new Color("#a29575"),col=new Color();
  for(let j=0;j<=nz;j++)for(let i=0;i<=nx;i++){
    const x=east-i*WEST_TERRAIN_STEP,z=WEST_TERRAIN_NORTH+j*WEST_TERRAIN_STEP,y=westTerrainHeight(x,z);
    const slope=Math.hypot(westTerrainHeight(x+1,z)-westTerrainHeight(x-1,z),westTerrainHeight(x,z+1)-westTerrainHeight(x,z-1))*.5;
    const patch=.5+.5*Math.sin(x*.017+z*.05+Math.cos(z*.024));
    const off=Math.abs(z-westRoadCenter(WEST_HIGHWAY_START_X-x));
    col.copy(grass).lerp(pine,patch*.56*clamp(off/65)).lerp(stone,clamp((slope-.26)*1.3)*clamp(off/52));
    col.lerp(light,clamp((y-58)/65)*.45);
    const {lake,field}=westLakeField(x,z);
    if(field<1.23&&Math.abs(y-lake.level)<2.9)col.lerp(sand,.64);
    col.multiplyScalar(.9+.17*patch);
    pos.push(x,y,z);colors.push(col.r,col.g,col.b);
    if(i&&j){const d=j*(nx+1)+i,a=d-(nx+1)-1,b=a+1,c=d-1;idx.push(a,b,c,b,d,c);}
  }
  return meshGeometry(pos,idx,colors);
}
// Continuous pavement, shoulder and stripe strips use the same terrain
// triangles as the controls. Adjacent chunks share the same endpoints.
function wings(chunk:number){
  const {east,west}=span(chunk);if(west>=-6200)return null;
  const x0=Math.min(east,-6200),length=x0-west,nx=Math.ceil(length/30);
  const p:number[]=[],i:number[]=[],colors:number[]=[];
  const green=new Color("#48654c"),rock=new Color("#69736d"),col=new Color();
  for(const [z0,z1] of [[-1742,WEST_TERRAIN_NORTH],[WEST_TERRAIN_SOUTH,1398]]){
    const nz=Math.ceil((z1-z0)/30),base=p.length/3;
    for(let j=0;j<=nz;j++)for(let k=0;k<=nx;k++){
      const x=x0-length*k/nx,z=z0+(z1-z0)*j/nz,y=westWingHeight(x,z);
      col.copy(green).lerp(rock,clamp((y-38)/92)).multiplyScalar(.91+.14*Math.sin(x*.014+z*.017)**2);
      p.push(x,y,z);colors.push(col.r,col.g,col.b);
      if(j&&k){const d=base+j*(nx+1)+k,a=d-(nx+1)-1,b=a+1,c=d-1;i.push(a,b,c,b,d,c);}
    }
  }
  return meshGeometry(p,i,colors);
}
function stripe(start:number,end:number,width:number,offset:number,lift:number,positions:number[],indices:number[]){
  if(end<=start)return;
  const n=Math.max(1,Math.ceil((end-start)/1.4)),base=positions.length/3;
  for(let i=0;i<=n;i++){
    const d=start+(end-start)*i/n,p=westRoadPose(d);
    for(const side of [-1,1]){
      const w=offset+side*width/2,x=p.x-p.tz*w,z=p.z+p.tx*w;
      positions.push(x,westTerrainSurface(x,z)+lift,z);
    }
    if(i){const a=base+(i-1)*2,b=a+1,c=a+2,e=a+3;indices.push(a,b,c,b,e,c);}
  }
}
function road(chunk:number){
  const {start,end}=span(chunk),geometries:BufferGeometry[]=[];
  const strip=(width:number,offset:number,lift:number)=>{const p:number[]=[],i:number[]=[];stripe(start,end,width,offset,lift,p,i);return meshGeometry(p,i);};
  geometries.push(strip(10.4,0,.025),strip(STREET_WIDTH,0,.055),strip(.075,-STREET_WIDTH/2+.12,.08),strip(.075,STREET_WIDTH/2-.12,.08));
  const p:number[]=[],i:number[]=[];
  for(let d=Math.floor(start/5.6)*5.6;d<end;d+=5.6)stripe(Math.max(start,d),Math.min(end,d+2.8),.105,0,.082,p,i);
  geometries.push(meshGeometry(p,i));return geometries;
}
function driveway(lot:WestLot){
  const p:number[]=[],i:number[]=[],len=Math.hypot(lot.x-lot.roadX,lot.z-lot.roadZ),n=Math.ceil(len);
  for(let k=0;k<=n;k++){
    const d=1.6+(len+2-1.6)*k/n;
    for(const side of [-1,1]){
      const x=lot.roadX+lot.nx*d+lot.tx*side*2.3,z=lot.roadZ+lot.nz*d+lot.tz*side*2.3;
      p.push(x,westTerrainSurface(x,z)+.035,z);
    }
    if(k){const a=(k-1)*2,b=a+1,c=a+2,e=a+3;i.push(a,b,c,b,e,c);}
  }
  // Double sided material below handles either alternating lot side.
  return meshGeometry(p,i);
}
function lotTexture(label:string){
  const c=document.createElement("canvas");c.width=384;c.height=224;
  const g=c.getContext("2d")!;g.fillStyle="#f8dc85";g.fillRect(0,0,384,224);
  g.fillStyle="#173c2e";g.fillRect(7,7,370,210);g.strokeStyle="#f8dc85";g.lineWidth=4;g.strokeRect(15,15,354,194);
  g.textAlign="center";g.fillStyle="#fff7cf";g.font="bold 38px Arial";g.fillText("LOT",192,62);
  g.font="bold 102px Arial";g.fillText(label,192,157);g.font="bold 25px Arial";g.fillText("WEST HIGHWAY",192,195);
  const t=new CanvasTexture(c);t.colorSpace=SRGBColorSpace;return t;
}
function LotMarker({lot}:{lot:WestLot}){
  const map=useMemo(()=>lotTexture(lot.label),[lot.label]),drive=useMemo(()=>driveway(lot),[lot]);
  useEffect(()=>()=>{map.dispose();drive.dispose();},[map,drive]);
  // Place the board beside the driveway, never in the driving line.
  const x=lot.markerX-lot.tx*2.5,z=lot.markerZ-lot.tz*2.5,y=westTerrainSurface(x,z);
  return <>
    <mesh geometry={drive} raycast={()=>null}><meshStandardMaterial color="#a69372" roughness={1} side={2}/></mesh>
    <FlightObstacleGroup><group position={[x,y,z]} rotation={[0,Math.atan2(lot.tx,lot.tz),0]}>
      <mesh position={[0,.85,0]}><boxGeometry args={[.13,1.7,.13]}/><meshStandardMaterial color="#876b46"/></mesh>
      <mesh position={[0,1.46,0]}><boxGeometry args={[1.65,.96,.095]}/><meshStandardMaterial color="#243e2b"/></mesh>
      <mesh position={[0,1.46,.054]}><planeGeometry args={[1.6,.92]}/><meshBasicMaterial map={map} toneMapped={false}/></mesh>
      <mesh position={[0,1.46,-.054]} rotation={[0,Math.PI,0]}><planeGeometry args={[1.6,.92]}/><meshBasicMaterial map={map} toneMapped={false}/></mesh>
    </group></FlightObstacleGroup>
    {[-1,1].flatMap(a=>[-1,1].map(b=>{
      const px=lot.x+a*10,pz=lot.z+b*10;
      return <mesh key={a+":"+b} position={[px,westTerrainSurface(px,pz)+.31,pz]}><boxGeometry args={[.13,.62,.13]}/><meshStandardMaterial color="#e3bd68"/></mesh>;
    }))}
  </>;
}
function treesFor(chunk:number){
  const {east,west}=span(chunk),trees:TreePlacement[]=[];
  let n=(chunk+7)*98087;
  const rand=()=>westRandom(++n);
  function plant(x:number,z:number,far:boolean){
    if(x>=-555&&chunk<0)return;
    if(!westHighwayTreeClear(x,z)||z<WEST_TERRAIN_NORTH+8||z>WEST_TERRAIN_SOUTH-8)return;
    if(x>-648&&z< -42&&z> -178)return; // Airport apron and runway.
    const y=westTerrainSurface(x,z),r=.5+.5*Math.sin(x*.019+z*.039);
    if(far&&y>76&&rand()<.6)return;
    if(far&&rand()>.44+.45*r)return;
    const h=6+rand()*8;
    trees.push({x,z,y:y-.055,height:h,radius:h*(.19+rand()*.04),kind:rand()<.88?"fir":"birch",far,variant:rand()*1000});
  }
  // Dense alternating rows frame both sides, while lake shores and reserved
  // home sites are kept open. Farther stands follow rolling forest patches.
  for(let x=east-5;x>west;x-=10.5)for(const side of [-1,1])for(const off of [13,25,40,57,78]){
    const px=x+(rand()-.5)*4,z=westRoadCenter(WEST_HIGHWAY_START_X-px)+side*(off+(rand()-.5)*6);
    plant(px,z,off>40);
  }
  if(chunk>=0)for(let x=east-11;x>west;x-=24)for(let z=WEST_TERRAIN_NORTH+12;z<WEST_TERRAIN_SOUTH-8;z+=24){
    const px=x+(rand()-.5)*15,pz=z+(rand()-.5)*15;
    if(Math.abs(pz-westRoadCenter(WEST_HIGHWAY_START_X-px))>86)plant(px,pz,true);
  }
  return trees;
}
function Lake({chunk}:{chunk:number}){
  const {start,end}=span(chunk),lake=westLakeAt((start+end)/2);
  if(lake.n<0||lake.d<start||lake.d>=end)return null;
  // Water only shows where the surrounding surveyed basin falls below it.
  return <mesh position={[lake.x,lake.level,lake.z]} rotation={[-Math.PI/2,0,0]} scale={[lake.rx*1.12,lake.rz*1.12,1]} raycast={()=>null}>
    <circleGeometry args={[1,72]}/><meshStandardMaterial color="#276a86" roughness={.34} metalness={.12}/>
  </mesh>;
}
function Segment({chunk,detail}:{chunk:number;detail:boolean}){
  const land=useMemo(()=>chunk>=0?terrain(chunk):null,[chunk]);
  const roads=useMemo(()=>road(chunk),[chunk]);
  const flank=useMemo(()=>wings(chunk),[chunk]);
  const trees=useMemo(()=>detail?treesFor(chunk):[],[chunk,detail]);
  useEffect(()=>()=>{land?.dispose();flank?.dispose();roads.forEach(g=>g.dispose());},[land,roads,flank]);
  const paints=["#a49b81","#545a5a","#fff0d7","#fff0d7","#f3bf47"];
  return <group>
    {land&&<mesh geometry={land} raycast={()=>null}><meshStandardMaterial vertexColors roughness={1}/></mesh>}
    {flank&&<mesh geometry={flank} raycast={()=>null}><meshStandardMaterial vertexColors roughness={1}/></mesh>}
    {roads.map((g,i)=><mesh key={i} geometry={g} raycast={()=>null}><meshStandardMaterial color={paints[i]} roughness={.96} polygonOffset={i>0} polygonOffsetFactor={-i}/></mesh>)}
    <Lake chunk={chunk}/>
    {detail&&<TreeScenery trees={trees} tileSize={160}/>}
    {detail&&westLotsInChunk(chunk).map(lot=><LotMarker key={lot.id} lot={lot}/>)}
    {chunk===WEST_LAST_CHUNK&&<EndMarker/>}
  </group>;
}
function EndMarker(){
  const p=westRoadPose(WEST_HIGHWAY_LENGTH),y=westTerrainSurface(p.x,p.z);
  const t=useMemo(()=>lotTexture("END"),[]);
  useEffect(()=>()=>t.dispose(),[t]);
  return <group position={[p.x,y,p.z]} rotation={[0,Math.atan2(-p.tx,-p.tz),0]}>
    <mesh position={[0,1.15,0]}><boxGeometry args={[4.45,.85,.14]}/><meshStandardMaterial color="#d08b36"/></mesh>
    <mesh position={[0,1.15,.08]}><planeGeometry args={[1.85,.83]}/><meshBasicMaterial map={t}/></mesh>
  </group>;
}
export default function WestHighway(){
  const initial=useGameStore.getState().streetEntry?.[0]??0;
  const [center,setCenter]=useState(()=>Math.floor((WEST_TERRAIN_START_X-initial)/WEST_CHUNK_LENGTH)),ref=useRef(center);
  useFrame(({camera})=>{
    const next=Math.floor((WEST_TERRAIN_START_X-camera.position.x)/WEST_CHUNK_LENGTH);
    if(next!==ref.current){ref.current=next;setCenter(next);}
  });
  const segments:number[]=[];
  // Initial town frame has only the far landscape silhouettes. No entire
  // 790 km terrain or thousands of trees are mounted at once.
  for(let i=Math.max(-1,center-5);i<=Math.min(WEST_LAST_CHUNK,center+5);i++)segments.push(i);
  return <group>{segments.map(chunk=><Segment key={chunk} chunk={chunk} detail={Math.abs(chunk-center)<=2}/>)}</group>;
}
