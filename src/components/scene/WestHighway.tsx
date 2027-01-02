"use client";
import { useEffect,useMemo,useRef,useState } from "react";
import { useFrame } from "@react-three/fiber";
import { BufferGeometry,CanvasTexture,Color,Float32BufferAttribute,SRGBColorSpace } from "three";
import TreeScenery,{type TreePlacement} from "./TreeScenery";
import FlightObstacleGroup from "./FlightObstacleGroup";
import FirstRuralFarmhouse from "./FirstRuralFarmhouse";
import RuralHomes from "./RuralHomes";
import WestFuelStation from "./WestFuelStation";
import MedicalRefuelStation from "./MedicalRefuelStation";
import {westMedicalRefuelSite} from "@/lib/westHighway";
import {appendWestSurfacePolygon,type SurfacePoint} from "@/lib/westSurfacePatch";
import { WEST_PROPERTY_SIGN as sign, propertySignLayout } from "@/lib/westPropertySign";
import { STREET_WIDTH } from "@/lib/streetDimensions";
import { useGameStore } from "@/state/gameStore";
import { WEST_HIGHWAY_SURFACE_WIDTH,WEST_CHUNK_LENGTH,WEST_TERRAIN_START_X,WEST_HIGHWAY_START_X,WEST_HIGHWAY_LENGTH,WEST_TERRAIN_STEP,WEST_TERRAIN_NORTH,WEST_TERRAIN_SOUTH,WEST_LAST_CHUNK,WEST_ROADBLOCK_D,WEST_ROADBLOCK_CHUNK,WEST_OPEN_LOTS,WEST_FARM_CENTER,westFarmWeight,westTerrainHeight,westTerrainSurface,westRoadPose,westRoadCenter,westLakeAt,westLakeRadius,westLakeField,westLakes,westLotsInChunk,westLotDriveEnd,westLotStakePositions,westRandom,westHighwayTreeClear,westWingHeight,westFuelStationsInChunk,type WestLot } from "@/lib/westHighway";

const clamp=(v:number)=>Math.max(0,Math.min(1,v));
function span(chunk:number){
  const east=chunk<0?WEST_HIGHWAY_START_X:WEST_TERRAIN_START_X-chunk*WEST_CHUNK_LENGTH;
  const west=chunk<0?WEST_TERRAIN_START_X:east-WEST_CHUNK_LENGTH;
  return {east,west,start:WEST_HIGHWAY_START_X-east,end:Math.min(WEST_ROADBLOCK_D,WEST_HIGHWAY_START_X-west)};
}
function meshGeometry(pos:number[],indices:number[],colors?:number[]){
  const g=new BufferGeometry();g.setAttribute("position",new Float32BufferAttribute(pos,3));
  if(colors)g.setAttribute("color",new Float32BufferAttribute(colors,3));
  g.setIndex(indices);g.computeVertexNormals();g.computeBoundingSphere();return g;
}
function terrain(chunk:number){
  const {east,west}=span(chunk),pos:number[]=[],idx:number[]=[],colors:number[]=[];
  const nx=Math.round((east-west)/WEST_TERRAIN_STEP),nz=Math.round((WEST_TERRAIN_SOUTH-WEST_TERRAIN_NORTH)/WEST_TERRAIN_STEP);
  const prairie=new Color("#9b984d"),grass=new Color("#567c43"),pine=new Color("#34513c"),stone=new Color("#676d69"),light=new Color("#8a8a7c"),sand=new Color("#a29575"),col=new Color();
  for(let j=0;j<=nz;j++)for(let i=0;i<=nx;i++){
    const x=east-i*WEST_TERRAIN_STEP,z=WEST_TERRAIN_NORTH+j*WEST_TERRAIN_STEP,y=westTerrainHeight(x,z);
    const slope=Math.hypot(westTerrainHeight(x+1,z)-westTerrainHeight(x-1,z),westTerrainHeight(x,z+1)-westTerrainHeight(x,z-1))*.5;
    const patch=.5+.5*Math.sin(x*.017+z*.05+Math.cos(z*.024));
    const off=Math.abs(z-westRoadCenter(WEST_HIGHWAY_START_X-x));
    col.copy(grass).lerp(pine,patch*.56*clamp(off/65)).lerp(stone,clamp((slope-.26)*1.3)*clamp(off/52));
    col.lerp(light,clamp((y-58)/65)*.45);
    const {lake,field}=westLakeField(x,z);
    if(lake&&field<1.23&&Math.abs(y-lake.level)<2.9)col.lerp(sand,.64);
    col.lerp(prairie,westFarmWeight(WEST_HIGHWAY_START_X-x)*.9);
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
  for(const [z0,z1] of [[WEST_TERRAIN_SOUTH,1398]]){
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
  const n=Math.max(1,Math.ceil((end-start)/1.4));
  const edge=(d:number,side:number):SurfacePoint=>{const p=westRoadPose(d),w=offset+side*width/2;return [p.x-p.tz*w,p.z+p.tx*w];};
  for(let i=0;i<n;i++){
    const a=start+(end-start)*i/n,b=start+(end-start)*(i+1)/n;
    appendWestSurfacePolygon([edge(a,-1),edge(b,-1),edge(b,1),edge(a,1)],lift,positions,indices);
  }
}
function road(chunk:number){
  const {start,end}=span(chunk),geometries:BufferGeometry[]=[];
  const strip=(width:number,offset:number,lift:number)=>{const p:number[]=[],i:number[]=[];stripe(start,end,width,offset,lift,p,i);return meshGeometry(p,i);};
  geometries.push(strip(WEST_HIGHWAY_SURFACE_WIDTH,0,.04),strip(STREET_WIDTH,0,.08),strip(.075,-STREET_WIDTH/2+.12,.115),strip(.075,STREET_WIDTH/2-.12,.115));
  const p:number[]=[],i:number[]=[];
  for(let d=Math.floor(start/5.6)*5.6;d<end;d+=5.6)stripe(Math.max(start,d),Math.min(end,d+2.8),.105,0,.117,p,i);
  geometries.push(meshGeometry(p,i));return geometries;
}
function driveway(lot:WestLot){
  const p:number[]=[],i:number[]=[],end=westLotDriveEnd(lot);
  const point=(d:number,side:number):SurfacePoint=>[lot.roadX+lot.nx*d+lot.tx*side*2.3,lot.roadZ+lot.nz*d+lot.tz*side*2.3];
  appendWestSurfacePolygon([point(1.6,-1),point(end,-1),point(end,1),point(1.6,1)],.055,p,i);
  return meshGeometry(p,i);
}
function lotTexture(name:string){
  const c=document.createElement("canvas");c.width=sign.canvasWidth;c.height=sign.canvasHeight;
  const g=c.getContext("2d")!;g.fillStyle="#f8dc85";g.fillRect(0,0,c.width,c.height);
  g.fillStyle="#173c2e";g.fillRect(8,8,c.width-16,c.height-16);g.strokeStyle="#f8dc85";g.lineWidth=4;g.strokeRect(17,17,c.width-34,c.height-34);
  g.textAlign="center";g.textBaseline="middle";g.fillStyle="#fff7cf";
  const measure=(text:string,size:number)=>{g.font="bold "+size+"px Arial";return g.measureText(text).width;};
  const {size,lines}=propertySignLayout(name,measure);
  g.font="bold "+size+"px Arial";
  const center=133,step=size*1.02;
  lines.forEach((line,i)=>g.fillText(line,c.width/2,center+(i-(lines.length-1)/2)*step,sign.maxTextWidth));
  g.font="bold 25px Arial";g.fillText("WEST HIGHWAY",c.width/2,250);
  const t=new CanvasTexture(c);t.colorSpace=SRGBColorSpace;return t;
}
function LotMarker({lot}:{lot:WestLot}){
  const map=useMemo(()=>lotTexture(lot.name),[lot.name]),drive=useMemo(()=>driveway(lot),[lot]);
  useEffect(()=>()=>{map.dispose();drive.dispose();},[map,drive]);
  // Place the board beside the driveway, never in the driving line.
  const x=lot.markerX-lot.tx*2.5,z=lot.markerZ-lot.tz*2.5,y=westTerrainSurface(x,z);
  return <>
    <mesh geometry={drive} raycast={()=>null}><meshStandardMaterial color="#a69372" roughness={1} side={2} polygonOffset polygonOffsetFactor={-1} polygonOffsetUnits={-1.5}/></mesh>
    <FlightObstacleGroup><group position={[x,y,z]} rotation={[0,Math.atan2(lot.tx,lot.tz),0]}>
      <mesh position={[0,sign.postHeight/2,0]}><boxGeometry args={[sign.postWidth,sign.postHeight,sign.postDepth]}/><meshStandardMaterial color="#876b46"/></mesh>
      <mesh position={[0,sign.centerY,0]}><boxGeometry args={[sign.width,sign.height,sign.depth]}/><meshStandardMaterial color="#243e2b"/></mesh>
      <mesh position={[0,sign.centerY,sign.faceZ]}><planeGeometry args={[sign.faceWidth,sign.faceHeight]}/><meshBasicMaterial map={map} toneMapped={false}/></mesh>
      <mesh position={[0,sign.centerY,-sign.faceZ]} rotation={[0,Math.PI,0]}><planeGeometry args={[sign.faceWidth,sign.faceHeight]}/><meshBasicMaterial map={map} toneMapped={false}/></mesh>
    </group></FlightObstacleGroup>
    {westLotStakePositions(lot).map(({x:px,z:pz},i)=><mesh key={i} position={[px,westTerrainSurface(px,pz)+.31,pz]}><boxGeometry args={[.13,.62,.13]}/><meshStandardMaterial color="#e3bd68"/></mesh>)}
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
  // A few guaranteed trees on the larger dry islands, even where the
  // coarse wilderness grid would otherwise miss the island entirely.
  if(chunk>=0)for(const lake of westLakes){
    if(lake.x+lake.rx<west||lake.x-lake.rx>east)continue;
    for(const island of lake.islands)for(let k=0;k<5;k++){
      const a=k*2.399963,px=island.x+Math.cos(a)*island.rx*.37,pz=island.z+Math.sin(a)*island.rz*.37;
      if(px<=east&&px>west&&westTerrainSurface(px,pz)>lake.level+1)plant(px,pz,false);
    }
  }
  return trees;
}
function Lake({chunk}:{chunk:number}){
  const {start,west}=span(chunk),end=WEST_HIGHWAY_START_X-west,lake=westLakeAt((start+end)/2);
  const active=lake&&lake.d>=start&&lake.d<end?lake:null;
  const geometry=useMemo(()=>{
    if(!active)return null;
    const p=[0,0,0],idx:number[]=[];
    for(let i=0;i<96;i++){
      const a=i*Math.PI*2/96,r=westLakeRadius(active,a)*1.065;
      p.push(Math.cos(a)*active.rx*r,0,Math.sin(a)*active.rz*r);
      idx.push(0,1+(i+1)%96,1+i);
    }
    return meshGeometry(p,idx);
  },[active]);
  useEffect(()=>()=>geometry?.dispose(),[geometry]);
  if(!active||!geometry)return null;
  return <mesh position={[active.x,active.level,active.z]} geometry={geometry} raycast={()=>null}>
    <meshStandardMaterial color={active.color} roughness={.32} metalness={.12} side={2}/>
  </mesh>;
}
function Segment({chunk,detail}:{chunk:number;detail:boolean}){
  const land=useMemo(()=>chunk>=0?terrain(chunk):null,[chunk]);
  const roads=useMemo(()=>span(chunk).start<WEST_ROADBLOCK_D?road(chunk):[],[chunk]);
  const flank=useMemo(()=>wings(chunk),[chunk]);
  const trees=useMemo(()=>detail?treesFor(chunk):[],[chunk,detail]);
  useEffect(()=>()=>{land?.dispose();flank?.dispose();roads.forEach(g=>g.dispose());},[land,roads,flank]);
  const paints=["#a49b81","#545a5a","#fff0d7","#fff0d7","#f3bf47"];
  return <group>
    {land&&<mesh geometry={land} raycast={()=>null}><meshStandardMaterial vertexColors roughness={1}/></mesh>}
    {flank&&<mesh geometry={flank} raycast={()=>null}><meshStandardMaterial vertexColors roughness={1}/></mesh>}
    {roads.map((g,i)=><mesh key={i} geometry={g} raycast={()=>null}><meshStandardMaterial color={paints[i]} roughness={.96} polygonOffset polygonOffsetFactor={-1-i} polygonOffsetUnits={-1-i}/></mesh>)}
    <Lake chunk={chunk}/>
    <RuralHomes chunk={chunk} detail={detail}/>
    {/* Keep landmarks visible throughout the loaded highway, like rural homes. */}
    {westFuelStationsInChunk(chunk).map(station=><WestFuelStation key={station.id} station={station} detail={detail}/>)}
    {chunk===westMedicalRefuelSite.chunk&&<MedicalRefuelStation/>}
    {detail&&<TreeScenery trees={trees} tileSize={160}/>}
    {detail&&westLotsInChunk(chunk).filter(lot=>lot.id<=WEST_OPEN_LOTS).map(lot=><LotMarker key={lot.id} lot={lot}/>)}
    {chunk===WEST_ROADBLOCK_CHUNK&&<EndMarker/>}
    {westFarmWeight((span(chunk).start+WEST_HIGHWAY_START_X-span(chunk).west)/2)>.05&&<FarmScenery chunk={chunk}/>}
  </group>;
}
// Separate fields on either side, with clear lots and access roads retained.
function farmGeometry(chunk:number){
  const {start,west}=span(chunk),end=WEST_HIGHWAY_START_X-west;
  const grass:number[]=[],crop:number[]=[],gi:number[]=[],ci:number[]=[],soil:number[]=[],si:number[]=[];
  let seed=chunk*1717;
  const rand=()=>westRandom(++seed);
  const blade=(p:number[],idx:number[],x:number,z:number,h:number,w:number)=>{
    const y=westTerrainSurface(x,z)+.025,i=p.length/3;
    p.push(x-w,y,z,x+w,y,z,x+.08,y+h,z+.10,x,y,z-w,x,y,z+w,x+.09,y+h,z+.08);
    idx.push(i,i+1,i+2,i+3,i+4,i+5);
  };
  for(let d=start+2;d<end;d+=3.5){
    if(westFarmWeight(d)<.7)continue;
    const x=WEST_HIGHWAY_START_X-d,center=westRoadCenter(d);
    for(let offset=44;offset<133;offset+=3.3){
      const px=x+(rand()-.5)*2,z=center+offset+(rand()-.5)*2;
      blade(grass,gi,px,z,.65+rand()*.85,.16);
    }
    // Parallel rows of plants on the opposite side. Offset leaves house lots free.
    for(let offset=53;offset<134;offset+=3.8){
      const z=center-offset;
      blade(crop,ci,x,z,.70+rand()*.30,.37);
    }
  }
  for(let d=start;d<end;d+=7){
    if(westFarmWeight(d)<.7||westFarmWeight(d+7)<.7)continue;
    for(let off=53;off<134;off+=3.8){
      const i=soil.length/3;
      for(const [along,side] of [[d,-1],[d,1],[Math.min(end,d+7),-1],[Math.min(end,d+7),1]]){
        const x=WEST_HIGHWAY_START_X-along,z=westRoadCenter(along)-off+side*.95;
        soil.push(x,westTerrainSurface(x,z)+.065,z);
      }
      si.push(i,i+1,i+2,i+1,i+3,i+2);
    }
  }
  return [meshGeometry(grass,gi),meshGeometry(crop,ci),meshGeometry(soil,si)];
}
function Cow({x,z,n}:{x:number;z:number;n:number}){
  const y=westTerrainSurface(x,z),yaw=westRandom(n)*Math.PI*2;
  return <group position={[x,y,z]} rotation={[0,yaw,0]}>
    <mesh position={[0,1.1,0]}><boxGeometry args={[.85,.77,1.65]}/><meshStandardMaterial color="#eee7d7"/></mesh>
    <mesh position={[.43,1.16,-.23]}><boxGeometry args={[.025,.65,.65]}/><meshStandardMaterial color="#292525"/></mesh>
    <mesh position={[-.43,1.04,.27]}><boxGeometry args={[.025,.5,.58]}/><meshStandardMaterial color="#292525"/></mesh>
    <mesh position={[0,1.1,-1.04]}><boxGeometry args={[.55,.55,.59]}/><meshStandardMaterial color="#332d2a"/></mesh>
    <mesh position={[0,.97,-1.34]}><boxGeometry args={[.43,.23,.2]}/><meshStandardMaterial color="#b78d82"/></mesh>
    {[-1,1].flatMap(a=>[-1,1].map(b=><mesh key={a+":"+b} position={[a*.30,.39,b*.58]}><boxGeometry args={[.15,.78,.15]}/><meshStandardMaterial color="#41382d"/></mesh>))}
  </group>;
}
function FarmScenery({chunk}:{chunk:number}){
  const geometries=useMemo(()=>farmGeometry(chunk),[chunk]);
  useEffect(()=>()=>geometries.forEach(g=>g.dispose()),[geometries]);
  const farmChunk=Math.floor((WEST_TERRAIN_START_X-(WEST_HIGHWAY_START_X-WEST_FARM_CENTER))/WEST_CHUNK_LENGTH);
  const d=WEST_FARM_CENTER,x=WEST_HIGHWAY_START_X-d,z=westRoadCenter(d)-88,y=westTerrainSurface(x,z);
  return <group>
    {geometries.map((g,i)=><mesh key={i} geometry={g} raycast={()=>null}><meshStandardMaterial color={["#b1a65b","#77912e","#706039"][i]} side={2} roughness={1}/></mesh>)}
    {chunk===farmChunk&&<>
      <FlightObstacleGroup><group position={[x,y,z]}>
        <mesh position={[0,3.2,0]}><boxGeometry args={[12,6.4,18]}/><meshStandardMaterial color="#9d352b"/></mesh>
        <mesh position={[-3.05,8.05,0]} rotation={[0,0,Math.PI/6]}><boxGeometry args={[7.35,.25,18.8]}/><meshStandardMaterial color="#5a5047"/></mesh>
        <mesh position={[3.05,8.05,0]} rotation={[0,0,-Math.PI/6]}><boxGeometry args={[7.35,.25,18.8]}/><meshStandardMaterial color="#5a5047"/></mesh>
        {[-1,1].map(side=><mesh key={side} position={[0,6.4,side*9.01]}>
          <bufferGeometry><bufferAttribute attach="attributes-position" args={[new Float32Array([-6,0,0,6,0,0,0,3.47,0]),3]}/></bufferGeometry>
          <meshStandardMaterial color="#9d352b" side={2}/>
        </mesh>)}
        <mesh position={[0,2.25,9.04]}><boxGeometry args={[5,4.5,.12]}/><meshStandardMaterial color="#57342b"/></mesh>
        {[-1,1].map(v=><mesh key={v} position={[v*4,3.7,9.05]}><boxGeometry args={[1.2,1.25,.08]}/><meshStandardMaterial color="#e5dfc9"/></mesh>)}
        <mesh position={[10,4.4,-4]}><cylinderGeometry args={[2.7,2.7,8.8,16]}/><meshStandardMaterial color="#c1c5c0"/></mesh>
        <mesh position={[10,9.65,-4]}><coneGeometry args={[2.8,1.7,16]}/><meshStandardMaterial color="#807f78"/></mesh>
      </group></FlightObstacleGroup>
      {Array.from({length:18},(_,i)=>{
        const px=x+(westRandom(i+6834)-.5)*130,pz=westRoadCenter(WEST_HIGHWAY_START_X-px)+62+westRandom(i+321)*52;
        return <Cow key={i} x={px} z={pz} n={i+834}/>;
      })}
    </>}
  </group>;
}
function EndMarker(){
  const p=westRoadPose(WEST_ROADBLOCK_D),y=westTerrainSurface(p.x,p.z);
  const t=useMemo(()=>{
    const c=document.createElement("canvas");c.width=1024;c.height=600;
    const g=c.getContext("2d")!;g.fillStyle="#f7ae3b";g.fillRect(0,0,1024,600);
    g.strokeStyle="#27241f";g.lineWidth=20;g.strokeRect(22,22,980,556);
    g.textAlign="center";g.fillStyle="#24221c";g.font="bold 87px Arial";g.fillText("WEST HIGHWAY",512,120);
    g.font="bold 50px Arial";g.fillText("We are still building the road west.",512,240,930);
    g.font="bold 49px Arial";g.fillText("Go have a glass of milk",512,350);g.fillText("and some cookies, and",512,420);g.fillText("check back tomorrow.",512,490);
    const map=new CanvasTexture(c);map.colorSpace=SRGBColorSpace;return map;
  },[]);
  useEffect(()=>()=>t.dispose(),[t]);
  return <FlightObstacleGroup><group position={[p.x,y,p.z]} rotation={[0,Math.atan2(-p.tx,-p.tz),0]}>
    <mesh position={[0,1.2,0]}><boxGeometry args={[10.4,.6,.24]}/><meshStandardMaterial color="#f6aa35"/></mesh>
    {[-4,-2,0,2,4].map(x=><mesh key={x} position={[x,1.2,.13]} rotation={[0,0,-.55]}><boxGeometry args={[.32,.67,.045]}/><meshStandardMaterial color="#f5f1e6"/></mesh>)}
    {[-3.8,3.8].map(x=><mesh key={x} position={[x,.7,0]}><boxGeometry args={[.19,1.4,.30]}/><meshStandardMaterial color="#615a52"/></mesh>)}
    <mesh position={[0,3.1,0]}><boxGeometry args={[7,4.1,.20]}/><meshStandardMaterial color="#5e4f37"/></mesh>
    <mesh position={[0,3.1,.112]}><planeGeometry args={[7,4.1]}/><meshBasicMaterial map={t} toneMapped={false}/></mesh>
    {[-4.8,4.8].map(x=><group key={x} position={[x,0,2]}><mesh position={[0,.4,0]}><coneGeometry args={[.29,.8,12]}/><meshStandardMaterial color="#ed8030"/></mesh><mesh position={[0,.34,0]}><cylinderGeometry args={[.15,.19,.15,12]}/><meshStandardMaterial color="#ffffff"/></mesh></group>)}
  </group></FlightObstacleGroup>;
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
  return <group>{segments.map(chunk=><Segment key={chunk} chunk={chunk} detail={Math.abs(chunk-center)<=2}/>)}<FirstRuralFarmhouse/></group>;
}

