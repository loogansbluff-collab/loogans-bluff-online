"use client";
import FlightObstacleGroup from "./FlightObstacleGroup";

import { useMemo,useRef,useEffect } from "react";
import { useFrame } from "@react-three/fiber";
import { Text,useTexture } from "@react-three/drei";
import { BufferGeometry, Color, DoubleSide, Float32BufferAttribute, Group, Quaternion, Vector3, SRGBColorSpace } from "three";
import { trailPaths, ridgeTrail, ridgeEndBarrier, trailWidth, bridgeJunction, bridgeWalk, benches, warning, entranceSigns, goldRushSign, goldRushSignHeight } from "@/lib/riverTrail";

import { GOLD_START_X } from "@/lib/goldTrailBounds";
import { GOLD_GRAVEL_COLOR,GOLD_GRAVEL_LIFT,goldGravelShade,goldTrailEdgeHeight } from "@/lib/goldTrailGeometry";
import { STREET_WIDTH } from "@/lib/streetDimensions";
import { GORGE_LOOKOUT,gorgeHeight } from "@/lib/northGorge";

type TrailPoint = { x:number; z:number };
function visiblePath(path: TrailPoint[], index: number): TrailPoint[] {
  if (index !== 1 && index !== 2) return path;
  // The asphalt and zebra markings, not gravel, cover the highway.
  const dir=index===1?-1:1, edge=bridgeJunction.z+dir*STREET_WIDTH/2;
  return [{x:bridgeJunction.x,z:edge},...path.filter(p=>dir*(p.z-edge)>.001)];
}
// Build each pair of connected gravel routes as one surface. A softly rounded distance
// union eliminates their internal edges rather than stacking two ribbons.
function joinedGravel(main: TrailPoint[], connector: TrailPoint[], clip: (x:number,z:number)=>number,lookout=false) {
  const radius=trailWidth/2, step=.24, blend=.56, padding=radius+blend+step*2;
  const grid=new Map<string,{x:number;z:number;dist:[number,number,number]}>();
  const key=(x:number,z:number)=>x+","+z;
  [main,connector,...(lookout?[ridgeTrail]:[])].forEach((path,route)=>{
    for(let i=1;i<path.length;i++){
      const a=path[i-1], b=path[i], dx=b.x-a.x, dz=b.z-a.z, len=dx*dx+dz*dz;
      if(!len) continue;
      for(let x=Math.floor((Math.min(a.x,b.x)-padding)/step);x<=Math.ceil((Math.max(a.x,b.x)+padding)/step);x++){
        for(let z=Math.floor((Math.min(a.z,b.z)-padding)/step);z<=Math.ceil((Math.max(a.z,b.z)+padding)/step);z++){
          const px=x*step-a.x, pz=z*step-a.z;
          const t=Math.max(0,Math.min(1,(px*dx+pz*dz)/len));
          const d=Math.hypot(px-t*dx,pz-t*dz);
          if(d>padding) continue;
          const id=key(x,z);
          let entry=grid.get(id);
          if(!entry){entry={x,z,dist:[padding,padding,padding]};grid.set(id,entry);}
          entry.dist[route]=Math.min(entry.dist[route],d);
        }
      }
    }
  });
  // The circular lookout and trail are a SINGLE gravel surface. Reserve
  // samples around the full disk instead of overlaying a separate circle.
  if(lookout){
    const {x,z,radius}=GORGE_LOOKOUT,reach=radius+padding;
    for(let ix=Math.floor((x-reach)/step);ix<=Math.ceil((x+reach)/step);ix++){
      for(let iz=Math.floor((z-reach)/step);iz<=Math.ceil((z+reach)/step);iz++){
        if(Math.hypot(ix*step-x,iz*step-z)>reach)continue;
        const id=key(ix,iz);
        if(!grid.has(id))grid.set(id,{x:ix,z:iz,dist:[padding,padding,padding]});
      }
    }
  }
  type Sample={x:number;z:number;sdf:number;shade:number};
  const samples=new Map<string,Sample>();
  const sample=(x:number,z:number):Sample=>{
    const id=key(x,z), cached=samples.get(id);
    if(cached) return cached;
    const [a,b,c]=grid.get(id)?.dist??[padding,padding,padding];
    const h=Math.max(0,blend-Math.abs(a-b))/blend;
    const worldX=x*step, worldZ=z*step;
    const rough=.025*Math.sin(worldX*1.9+worldZ*.8)+.015*Math.sin(worldZ*3.1-worldX*.7);
    let shade=Math.min(a,b)-h*h*blend*.25-radius+rough;
    if(lookout){const branch=c-radius+rough,k=Math.max(0,blend-Math.abs(shade-branch))/blend;shade=Math.min(shade,branch)-k*k*blend*.25;}
    if(lookout){
      const disc=Math.hypot(worldX-GORGE_LOOKOUT.x,worldZ-GORGE_LOOKOUT.z)-GORGE_LOOKOUT.radius+rough;
      const join=.85,h=Math.max(0,join-Math.abs(shade-disc))/join;
      shade=Math.min(shade,disc)-h*h*join*.25;
    }
    // The western continuation begins at this exact cut, rather than
    // overlapping the original trail's rounded end cap.
    if(lookout&&Math.abs(worldZ+950)<7&&worldX<GOLD_START_X+5){
      const t=Math.max(0,Math.min(1,(GOLD_START_X+5-worldX)/5));
      const blend=t*t*(3-2*t),center=-950-.06*(worldX-GOLD_START_X);
      shade=shade*(1-blend)+(Math.abs(worldZ-center)-radius)*blend;
    }
    // Keep the same flat road and town entrances, with no gravel on asphalt.
    const sdf=Math.max(shade,clip(worldX,worldZ));
    const result={x:worldX,z:worldZ,sdf,shade};
    samples.set(id,result);return result;
  };
  const pos:number[]=[],colors:number[]=[],indices:number[]=[];
  const vertexIds=new Map<string,number>();
  const palette=["#746346","#ab895b","#cfac79","#c6a16e"].map(t=>new Color(t));
  const color=new Color(),goldColor=new Color(GOLD_GRAVEL_COLOR);
  function vertex(p:Sample){
    const id=p.x.toFixed(6)+","+p.z.toFixed(6), existing=vertexIds.get(id);
    if(existing!==undefined)return existing;
    const depth=Math.min(1,Math.max(0,-p.shade/radius));
    if(depth<.16) color.copy(palette[0]).lerp(palette[1],depth/.16);
    else if(depth<.43) color.copy(palette[1]).lerp(palette[2],(depth-.16)/.27);
    else color.copy(palette[2]).lerp(palette[3],(depth-.43)/.57);
    color.multiplyScalar(1+.035*Math.sin(p.x*2.3+p.z*1.7)*Math.cos(p.z*2.1-p.x*.6));
    let y=gorgeHeight(p.x,p.z)+(p.z<-640&&p.x<-550?.095:.04);
    if(lookout&&p.x<GOLD_START_X+19&&Math.abs(p.z+950)<8){
      const t=Math.max(0,Math.min(1,(GOLD_START_X+19-p.x)/19)),blend=t*t*(3-2*t);
      color.lerp(goldColor.clone().multiplyScalar(goldGravelShade(p.x)),blend);
      y+=blend*(GOLD_GRAVEL_LIFT-.095);
      // Match the other mesh's linearly interpolated two edge heights.
      if(Math.abs(p.x-GOLD_START_X)<1e-5){
        y=goldTrailEdgeHeight(GOLD_START_X,p.z);
      }
    }
    const n=pos.length/3;
    pos.push(p.x,y,p.z);colors.push(color.r,color.g,color.b);vertexIds.set(id,n);return n;
  }
  function triangle(a:Sample,b:Sample,c:Sample){
    const input=[a,b,c], output:Sample[]=[];
    for(let i=0;i<3;i++){
      const p=input[i],q=input[(i+1)%3];
      if(p.sdf<=0)output.push(p);
      if((p.sdf<=0)!==(q.sdf<=0)){
        const t=p.sdf/(p.sdf-q.sdf);
        output.push({x:p.x+t*(q.x-p.x),z:p.z+t*(q.z-p.z),sdf:0,shade:p.shade+t*(q.shade-p.shade)});
      }
    }
    if(output.length<3)return;
    const first=vertex(output[0]);
    for(let i=1;i+1<output.length;i++){
      const b=vertex(output[i]),c=vertex(output[i+1]);
      if(first!==b&&first!==c&&b!==c)indices.push(first,b,c);
    }
  }
  for(const {x,z} of grid.values()){
    const a=sample(x,z),b=sample(x,z+1),c=sample(x+1,z+1),d=sample(x+1,z);
    if(Math.min(a.sdf,b.sdf,c.sdf,d.sdf)>0)continue;
    triangle(a,b,c);triangle(a,c,d);
  }
  if(lookout){
    // Snap the clipped end row to the exact continuation cross-section.
    // Marching triangles otherwise shorten a corner by part of a grid cell.
    const seam:number[]=[];
    for(let i=0;i<pos.length;i+=3)if(Math.abs(pos[i]-GOLD_START_X)<1e-5)seam.push(i);
    if(seam.length>1){
      const low=Math.min(...seam.map(i=>pos[i+2])),high=Math.max(...seam.map(i=>pos[i+2]));
      if(high-low>.01){
        const tint=goldColor.clone().multiplyScalar(goldGravelShade(GOLD_START_X));
        for(const i of seam){
          const z=-950-radius+2*radius*(pos[i+2]-low)/(high-low);
          pos[i]=GOLD_START_X;pos[i+1]=goldTrailEdgeHeight(GOLD_START_X,z);pos[i+2]=z;
          colors[i]=tint.r;colors[i+1]=tint.g;colors[i+2]=tint.b;
        }
      }
    }
  }
  const geo=new BufferGeometry();
  geo.setAttribute("position",new Float32BufferAttribute(pos,3));
  geo.setAttribute("color",new Float32BufferAttribute(colors,3));
  geo.setIndex(indices);
  geo.computeVertexNormals();return geo;
}

// Closed, smoothly sloping concrete-to-gravel wedges. Both the walkway and
// kerb taper together instead of leaving a raised, square end beside the trail.
function transition(side:number, curb:boolean) {
  const pos:number[]=[], colors:number[]=[], indices:number[]=[];
  const sand=new Color("#ab895b"), concrete=new Color(curb?"#d3cfc2":"#c2bfb5");
  const tint=new Color();
  const n=14;
  for(let i=0;i<=n;i++){
    const t=i/n, eased=t*t*(3-2*t);
    const x=bridgeWalk.start+t*bridgeWalk.apronLength;
    const edge=STREET_WIDTH/2;
    const low=edge+(curb?0:.13);
    const high=edge+(curb ? .13 : bridgeWalk.reach-.12*(1-eased));
    const y=.04+(curb ? .117-.04 : .11-.04)*eased;
    tint.copy(sand).lerp(concrete,eased);
    for(const [z,height] of [[low,0],[low,y],[high,y],[high,0]]){
      pos.push(x,height,bridgeJunction.z+side*z);
      colors.push(tint.r,tint.g,tint.b);
    }
    if(i){
      for(let j=0;j<4;j++){
        const a=(i-1)*4+j,b=(i-1)*4+(j+1)%4,c=i*4+j,d=i*4+(j+1)%4;
        indices.push(a,b,c,b,d,c);
      }
    }
  }
  indices.push(0,2,1,0,3,2,n*4,n*4+1,n*4+2,n*4,n*4+2,n*4+3);
  const geo=new BufferGeometry();
  geo.setAttribute("position",new Float32BufferAttribute(pos,3));
  geo.setAttribute("color",new Float32BufferAttribute(colors,3));
  geo.setIndex(indices);geo.computeVertexNormals();return geo;
}

type Triple = [number,number,number];
function Timber({at,size,color}:{at:Triple;size:Triple;color:string}) {
  return <mesh position={at}>
    <boxGeometry args={size}/>
    <meshStandardMaterial color={color} roughness={0.88}/>
  </mesh>;
}

// Lightweight, non-graphic cartoon skeleton with one hand hooked over the
// sign's outer wooden corner. The central notice stays completely readable.
function Bone({from,to,r=.026}:{from:Triple;to:Triple;r?:number}){
  const pose=useMemo(()=>{
    const a=new Vector3(...from),b=new Vector3(...to),d=b.clone().sub(a);
    return {mid:a.clone().add(b).multiplyScalar(.5),q:new Quaternion().setFromUnitVectors(new Vector3(0,1,0),d.clone().normalize()),length:d.length()};
  },[from,to]);
  return <mesh position={pose.mid} quaternion={pose.q}>
    <cylinderGeometry args={[r*.86,r,pose.length,8]}/><meshStandardMaterial color="#ddd0ab" roughness={.95}/>
  </mesh>;
}
function Joint({at,r=.04}:{at:Triple;r?:number}){
  return <mesh position={at}><sphereGeometry args={[r,8,6]}/><meshStandardMaterial color="#e2d4b2" roughness={.94}/></mesh>;
}
function PerchedCrow(){
  const head=useRef<Group>(null);
  useFrame(({clock})=>{
    if(!head.current)return;
    // Slow head turns with brief inquisitive tilts. One lightweight animation.
    const t=clock.elapsedTime;
    head.current.rotation.y=.68*Math.sin(t*.77)+.19*Math.sin(t*1.93);
    head.current.rotation.z=.12*Math.sin(t*1.39);
  });
  return <group position={[.025,2.225,.005]} rotation={[0,.3,0]}>
    {[-.04,.04].map(x=><group key={x}>
      <mesh position={[x,.035,.007]}><cylinderGeometry args={[.008,.008,.075,5]}/><meshStandardMaterial color="#5b5448"/></mesh>
      <mesh position={[x,.008,.031]}><boxGeometry args={[.044,.011,.065]}/><meshStandardMaterial color="#5b5448"/></mesh>
    </group>)}
    <mesh position={[0,.145,0]} scale={[.108,.125,.19]} rotation={[.22,0,0]}><sphereGeometry args={[1,10,8]}/><meshStandardMaterial color="#191e21" roughness={.81}/></mesh>
    {[-1,1].map(s=><mesh key={s} position={[s*.082,.155,-.025]} rotation={[.24,0,s*.18]} scale={[.046,.103,.173]}><sphereGeometry args={[1,9,7]}/><meshStandardMaterial color="#242b30" roughness={.94}/></mesh>)}
    <mesh position={[0,.083,-.20]} rotation={[Math.PI/2+.18,0,0]}><coneGeometry args={[.068,.195,6]}/><meshStandardMaterial color="#171b1d"/></mesh>
    <group ref={head} position={[0,.225,.10]}>
      <mesh position={[0,.048,.015]} scale={[.077,.081,.089]}><sphereGeometry args={[1,10,8]}/><meshStandardMaterial color="#14181b" roughness={.76}/></mesh>
      <mesh position={[0,.038,.119]} rotation={[Math.PI/2,0,0]}><coneGeometry args={[.036,.13,5]}/><meshStandardMaterial color="#414143"/></mesh>
      {[-1,1].map(s=><mesh key={s} position={[s*.063,.066,.052]}><sphereGeometry args={[.012,7,6]}/><meshStandardMaterial color="#86765c"/></mesh>)}
    </group>
  </group>;
}
function RidgeSkeleton(){
  const limbs:{from:Triple;to:Triple;r?:number}[]=[
    {from:[-.13,1.75,0],to:[-.37,2.08,.02],r:.035},{from:[-.37,2.08,.02],to:[-.61,2.59,.06],r:.026},
    {from:[-.42,2.09,.045],to:[-.655,2.58,.08],r:.018},
    {from:[.14,1.75,0],to:[.32,1.39,.04],r:.034},{from:[.32,1.39,.04],to:[.25,1.02,.11],r:.025},
    {from:[.36,1.39,.04],to:[.30,1.03,.11],r:.016},
    {from:[-.11,1.12,0],to:[-.14,.66,.045],r:.043},{from:[-.14,.66,.045],to:[-.20,.23,.07],r:.03},
    {from:[-.10,.66,.04],to:[-.15,.24,.09],r:.018},
    {from:[.11,1.12,0],to:[.19,.64,.025],r:.043},{from:[.19,.64,.025],to:[.24,.22,.035],r:.03},
    {from:[.23,.64,.025],to:[.29,.23,.04],r:.018},
    {from:[0,1.17,-.045],to:[0,1.95,-.045],r:.041},
    {from:[-.17,1.76,0],to:[.17,1.76,0],r:.031},
  ];
  return <group position={[2.55,0,.21]} rotation={[0,-.09,-.025]}>
    {/* Eyes, jaw and teeth use simplified cartoon shapes, no gore. */}
    <group position={[0,2.015,0]}>
      <mesh scale={[.181,.205,.156]}><sphereGeometry args={[1,12,10]}/><meshStandardMaterial color="#e3d7b8" roughness={.9}/></mesh>
      <mesh position={[0,-.135,.047]} scale={[.122,.079,.101]}><sphereGeometry args={[1,10,7]}/><meshStandardMaterial color="#e2d4b2" roughness={.93}/></mesh>
      {[-1,1].map(s=><mesh key={s} position={[s*.071,.015,.139]} scale={[.064,.069,.022]}><sphereGeometry args={[1,10,8]}/><meshStandardMaterial color="#3a3730"/></mesh>)}
      <mesh position={[0,-.057,.155]} rotation={[0,0,Math.PI]} scale={[.032,.035,.018]}><coneGeometry args={[1,1,3]}/><meshStandardMaterial color="#3a3730"/></mesh>
      <mesh position={[0,-.105,.144]}><boxGeometry args={[.171,.055,.016]}/><meshStandardMaterial color="#413b31"/></mesh>
      {Array.from({length:5},(_,i)=><mesh key={i} position={[(i-2)*.031,-.096,.158]}><boxGeometry args={[.026,.033,.018]}/><meshStandardMaterial color="#f0e2bf"/></mesh>)}
    </group>
    {limbs.map((b,i)=><Bone key={i} {...b}/>)}
    {([[-.13,1.75,0],[-.37,2.08,.02],[.14,1.75,0],[.32,1.39,.04],[-.14,.66,.045],[.19,.64,.025]] as Triple[]).map((at,i)=><Joint key={i} at={at} r={i<4?.039:.052}/>)}
    {Array.from({length:5},(_,i)=><mesh key={i} position={[0,1.41+i*.066,-.005]} rotation={[Math.PI/2,0,0]} scale={[1.05,.64,1]}>
      <torusGeometry args={[.105+i*.012,.018,5,14,Math.PI*1.84]}/><meshStandardMaterial color="#e2d4b2" roughness={.94}/>
    </mesh>)}
    <mesh position={[0,1.145,-.006]} scale={[.15,.095,.095]}><sphereGeometry args={[1,10,7]}/><meshStandardMaterial color="#d9cba8"/></mesh>
    {/* Torn, patchy shirt remains on the shoulders and one side of the ribs. */}
    <mesh position={[-.12,1.70,.005]} rotation={[0,0,-.2]}><boxGeometry args={[.20,.27,.18]}/><meshStandardMaterial color="#773a31" roughness={1}/></mesh>
    <mesh position={[.11,1.60,-.035]} rotation={[0,0,.13]}><boxGeometry args={[.13,.36,.13]}/><meshStandardMaterial color="#783c34" roughness={1}/></mesh>
    {[-.17,-.08,.06].map((x,i)=><mesh key={i} position={[x,1.54-i*.028,.10]} rotation={[0,0,(i-1)*.19]}><boxGeometry args={[.046,.23-i*.035,.024]}/><meshStandardMaterial color={i===1?"#353332":"#974a3b"} roughness={1}/></mesh>)}
    {[-1,1].map(s=><group key={s} position={[s*.10,1.075,0]}>
      <mesh rotation={[0,0,-s*.12]}><boxGeometry args={[.175,.20,.16]}/><meshStandardMaterial color="#3c5263" roughness={1}/></mesh>
      <mesh position={[s*.07,-.17,.05]} rotation={[0,0,s*.18]}><boxGeometry args={[.065,.21,.05]}/><meshStandardMaterial color="#445e72" roughness={1}/></mesh>
    </group>)}
    {[-1,1].map((s,i)=><group key={s} position={[s*(i?.24:.20),.175,.09]}>
      <mesh position={[0,0,.055]}><boxGeometry args={[.14,.145,.24]}/><meshStandardMaterial color="#594837" roughness={1}/></mesh>
      <mesh position={[0,-.069,.052]}><boxGeometry args={[.15,.036,.25]}/><meshStandardMaterial color="#332e28"/></mesh>
    </group>)}
    {/* Hooked hand grasping the sign's top edge; the other dangles. */}
    <Joint at={[-.63,2.605,.075]} r={.038}/>
    {Array.from({length:4},(_,i)=><Bone key={i} from={[-.675+i*.027,2.61,.082]} to={[-.696+i*.027,2.58,.154]} r={.011}/>)}
    <Joint at={[.27,1.02,.112]} r={.035}/>
    {Array.from({length:4},(_,i)=><Bone key={i} from={[.233+i*.023,1.02,.112]} to={[.228+i*.025,.925,.138]} r={.011}/>)}
    <PerchedCrow/>
  </group>;
}

function RidgeEndBarrier(){
  const {x,z,yaw}=ridgeEndBarrier,y=gorgeHeight(x,z);
  return <group position={[x,y,z]} rotation={[0,yaw,0]}>
    {[-1.85,1.85].map(side=><Timber key={side} at={[side,.99,0]} size={[.20,2.7,.22]} color="#6b4b31"/>)}
    <Timber at={[0,.58,0]} size={[4.02,.19,.19]} color="#92663c"/>
    <Timber at={[0,1.04,0]} size={[4.02,.18,.19]} color="#92663c"/>
    {/* One legible park-style notice mounted on the wooden barricade. */}
    <Timber at={[0,1.84,.075]} size={[3.92,1.65,.18]} color="#b4915c"/>
    <Timber at={[0,1.84,.18]} size={[3.72,1.45,.04]} color="#243c32"/>
    <Text position={[0,2.37,.208]} fontSize={.28} color="#ffd176" textAlign="center" anchorX="center" anchorY="middle">SEE?</Text>
    <Timber at={[0,2.14,.204]} size={[3.48,.018,.012]} color="#c79d64"/>
    <RidgeSkeleton/>
    <Text position={[0,1.63,.209]} fontSize={.155} lineHeight={1.15} color="#fff3d8" maxWidth={3.48} textAlign="center" anchorX="center" anchorY="middle">{"We found the last player here\nat the bottom of this gorge.\nCome back and check in later.\nWe'll be building the trail further\nfor more experienced players like yourself."}</Text>
  </group>;
}


function GoldRushSign(){
  const {x,z,yaw}=goldRushSign;
  const [outbound,returning]=useTexture(["/assets/gold-rush-trail.webp","/assets/gold-rush-trail-return.webp"]);
  const height=goldRushSignHeight,width=height*1409/1116;
  useEffect(()=>{
    for(const texture of [outbound,returning]){
      texture.colorSpace=SRGBColorSpace;
      texture.anisotropy=8;
      texture.needsUpdate=true;
    }
  },[outbound,returning]);
  return <FlightObstacleGroup><group position={[x,gorgeHeight(x,z),z]} rotation={[0,yaw,0]}>
    {/* Physical wood core adds depth from the side; stays within the opaque
        artwork on both faces. The original cutout includes both miners,
        nugget, readable lettering and the animals on the tall posts. */}
    {[-1.62,1.57].map(s=><Timber key={s} at={[s,.90,0]} size={[.28,1.80,.18]} color="#79502c"/>)}
    <Timber at={[0,2.56,0]} size={[4.24,1.16,.18]} color="#694529"/>
    <Timber at={[0,3.33,0]} size={[4.47,.18,.18]} color="#8a5b32"/>
    {[1,-1].map(side=><mesh key={side} position={[0,height/2+.018,side*.105]} rotation={[0,side===1?0:Math.PI,0]}>
      <planeGeometry args={[width,height]}/>
      <meshBasicMaterial map={side===1?outbound:returning} alphaTest={.35} toneMapped={false}/>
    </mesh>)}
  </group></FlightObstacleGroup>;
}

const northClipZ=Math.min(...trailPaths[0].map(p=>p.z),...ridgeTrail.map(p=>p.z))-1.3;
export default function RiverTrail() {
  const paths = useMemo(() => [
    joinedGravel(trailPaths[0],visiblePath(trailPaths[1],1),(x,z)=>Math.max(
      x-trailPaths[0][0].x,
      z-(bridgeJunction.z-STREET_WIDTH/2),
      northClipZ-z,
      GOLD_START_X-x,
      -1120-x,
    ),true),
    joinedGravel(visiblePath(trailPaths[2],2),trailPaths[3],(x,z)=>Math.max(
      bridgeJunction.z+STREET_WIDTH/2-z,
      x-trailPaths[3][0].x,
      z-trailPaths[2][trailPaths[2].length-1].z,
    )),
  ],[]);
  const aprons = useMemo(()=>[-1,1].flatMap(side=>[transition(side,false),transition(side,true)]),[]);
  return <group>
    <GoldRushSign/>
    {paths.map((path,i)=><mesh key={i} geometry={path} position={[0,i*.002,0]}>
      <meshStandardMaterial vertexColors roughness={1} side={DoubleSide} polygonOffset polygonOffsetFactor={-1} polygonOffsetUnits={-1}/>
    </mesh>)}
    {aprons.map((geo,i)=><mesh key={i} geometry={geo}><meshStandardMaterial vertexColors side={DoubleSide} roughness={1}/></mesh>)}
    {benches.map(({x,z,yaw},i) => (
      <group key={i} position={[x,gorgeHeight(x,z),z]} rotation={[0,yaw,0]}>
        {[-.72,.72].map(s => <group key={s}>
          <Timber at={[s,.24,0]} size={[.1,.48,.5]} color="#273d38"/>
          <Timber at={[s,.76,-.26]} size={[.085,.73,.08]} color="#273d38"/>
        </group>)}
        {[-1,0,1].map(j => <group key={j}>
          <Timber at={[0,.49,j*.19]} size={[1.88,.085,.17]} color={j ? "#97532e":"#ad683c"}/>
          <Timber at={[0,.87+j*.19,-.2]} size={[1.88,.16,.06]} color={j ? "#b46c3d":"#a15c34"}/>
        </group>)}
      </group>
    ))}
    {entranceSigns.map(({x,z,yaw},i)=><group key={i} position={[x,0,z]} rotation={[0,yaw,0]}>
      {[-1.13,1.13].map(at=><Timber key={at} at={[at,1.1,0]} size={[.14,2.2,.14]} color="#724629"/>)}
      <Timber at={[0,1.82,.09]} size={[3.12,1.65,.15]} color="#d79b52"/>
      <Timber at={[0,1.82,.166]} size={[2.99,1.52,.035]} color="#173e35"/>
      <Text position={[0,2.26,.2]} fontSize={.205} color="#ffd176" textAlign="center" lineHeight={1.05}>{`SCENIC RIVER WALK\n${i % 2 === 0 ? "NORTH" : "SOUTH"}`}</Text>
      <Timber at={[0,1.99,.19]} size={[2.68,.018,.01]} color="#d79b52"/>
      <Text position={[0,1.61,.2]} fontSize={.145} color="#fff5d8" textAlign="center" lineHeight={1.22}>{"Enjoy the scenery.\nIf you fall in, please float\ndownstream quietly.\nNo screaming allowed."}</Text>
    </group>)}
    <group position={[warning.x,0,warning.z]} rotation={[0,warning.yaw,0]}>
      {[-1.13,1.13].map(x => <Timber key={x} at={[x,1.1,0]} size={[.14,2.2,.14]} color="#724629"/>)}
      <Timber at={[0,1.75,.09]} size={[2.94,1.36,.15]} color="#d79b52"/>
      <Timber at={[0,1.75,.166]} size={[2.82,1.24,.035]} color="#173e35"/>
      <Text position={[0,2.05,.2]} fontSize={.225} color="#ffd176" textAlign="center" lineHeight={1.06}>
        {"DON'T FEED THE\nWILDLIFE"}
      </Text>
      <Timber at={[0,1.753,.19]} size={[2.44,.018,.01]} color="#d79b52"/>
      <Text position={[0,1.47,.2]} fontSize={.155} color="#fff5d8" textAlign="center" lineHeight={1.16}>
        {"They might take a bite\nout of you instead!"}
      </Text>
    </group>
  </group>;
}


