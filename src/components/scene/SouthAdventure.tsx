"use client";

import { useEffect,useMemo,useRef,useLayoutEffect } from "react";
import { useFrame } from "@react-three/fiber";
import { BufferGeometry,CanvasTexture,Color,DoubleSide,ExtrudeGeometry,Float32BufferAttribute,Group,InstancedMesh,Object3D,ShaderMaterial,Shape,SRGBColorSpace,Vector2 } from "three";
import { Text } from "@react-three/drei";
import TreeScenery,{type TreePlacement, type TreeKind} from "./TreeScenery";
import { getWestRiverCurve,WEST_RIVER_SAMPLE_COUNT } from "@/lib/westWorld";
import { ADVENTURE_END_Z,LAKE_NORTH_Z,SKY_START_Z,SKY_END_Z,nearSkywalk,nearestSouthRoute,routeAtZ,shoreZ,skywalkBenches,southLandHeight,southRoute,type RoutePoint } from "@/lib/southAdventure";

function geometry(pos:number[],indices:number[],colors?:number[]){
  const g=new BufferGeometry();g.setAttribute("position",new Float32BufferAttribute(pos,3));
  if(colors)g.setAttribute("color",new Float32BufferAttribute(colors,3));
  g.setIndex(indices);g.computeVertexNormals();return g;
}
const deck=southRoute.filter(p=>p.z<=SKY_END_Z+.0001);
const footpath=southRoute.filter(p=>p.z>=SKY_END_Z-.0001);

// Deliberately a pedestrian surface, with no traffic lanes or highway paint.
function surface(points:RoutePoint[],concrete:boolean){
  const pos:number[]=[],col:number[]=[],ids:number[]=[];
  const bands=concrete?[-1,-.86,0,.86,1]:[-1,-.84,-.55,0,.55,.84,1];
  const palette=(concrete?["#969b9e","#b9bdbd","#b4b9ba","#b9bdbd","#969b9e"]:["#363d31","#5b5945","#91846d","#9b8b72","#91846d","#5b5945","#363d31"]).map(t=>new Color(t));
  let color=new Color();
  for(let i=0;i<points.length;i++){
    const p=points[i];
    bands.forEach((u,j)=>{
      const sway=concrete?0:.025*Math.sin(i*1.31+j*1.7);
      pos.push(p.x+p.nx*u*(p.width+sway),p.y,p.z+p.nz*u*(p.width+sway));
      color.copy(palette[j]).multiplyScalar(1+(concrete?.024:.055)*Math.sin(i*.83+j*1.38));col.push(color.r,color.g,color.b);
      if(i&&j){const d=i*bands.length+j,c=d-1,b=d-bands.length,a=b-1;ids.push(a,b,c,b,d,c);}
    });
  }
  return geometry(pos,ids,col);
}
function edgeStrip(points:RoutePoint[],side:number,height:number,thickness:number,vertical:number,inner:number){
  const pos:number[]=[],idx:number[]=[];
  for(let i=0;i<points.length;i++){
    const p=points[i],r=(p.width-inner)*side;
    for(const [dx,dy] of [[-thickness/2,-vertical/2],[thickness/2,-vertical/2],[thickness/2,vertical/2],[-thickness/2,vertical/2]]){
      pos.push(p.x+p.nx*(r+dx),p.y+height+dy,p.z+p.nz*(r+dx));
    }
    if(i)for(let j=0;j<4;j++){const a=(i-1)*4+j,b=(i-1)*4+(j+1)%4,c=i*4+j,d=i*4+(j+1)%4;idx.push(a,b,c,b,d,c);}
  }
  return geometry(pos,idx);
}
type Block={x:number;y:number;z:number;w:number;h:number;d:number;yaw?:number};
function Blocks({blocks,color}:{blocks:Block[];color:string}){
  const ref=useRef<InstancedMesh>(null);
  useLayoutEffect(()=>{
    const m=ref.current;if(!m)return;const dummy=new Object3D();
    blocks.forEach((b,i)=>{dummy.position.set(b.x,b.y,b.z);dummy.scale.set(b.w,b.h,b.d);dummy.rotation.set(0,b.yaw??0,0);dummy.updateMatrix();m.setMatrixAt(i,dummy.matrix);});
    m.instanceMatrix.needsUpdate=true;m.computeBoundingSphere();
  },[blocks]);
  return <instancedMesh ref={ref} args={[undefined,undefined,blocks.length]} raycast={()=>null}><boxGeometry/><meshStandardMaterial color={color} roughness={.9}/></instancedMesh>;
}
function bridgeParts(){
  const posts:Block[]=[],piers:Block[]=[],caps:Block[]=[];
  let last=SKY_START_Z;
  for(const p of deck){
    if(p.z<SKY_START_Z+4||p.z-last<1.9)continue;last=p.z;
    for(const side of [-1,1]){
      const r=(p.width-.11)*side;
      posts.push({x:p.x+p.nx*r,y:p.y+.62,z:p.z+p.nz*r,w:.09,d:.09,h:1.24});
    }
  }
  for(let z=190;z<SKY_END_Z-8;z+=29){
    const p=routeAtZ(z),bottom=-.9,top=p.y-.26;
    piers.push({x:p.x,z:p.z,y:(bottom+top)/2,h:top-bottom,w:.92,d:1.18,yaw:Math.atan2(p.nx,p.nz)});
    caps.push({x:p.x,z:p.z,y:p.y-.34,h:.38,w:p.width*1.50,d:.55,yaw:Math.atan2(-p.nz,p.nx)});
  }
  return {posts,piers,caps};
}
function Bench({seat}:{seat:typeof skywalkBenches[number]}){
  return <group position={[seat.x,seat.y,seat.z]} rotation={[0,seat.yaw,0]}>
    {[-.69,.69].map(x=><group key={x}><mesh position={[x,.23,0]}><boxGeometry args={[.1,.46,.43]}/><meshStandardMaterial color="#354247"/></mesh><mesh position={[x,.69,-.22]}><boxGeometry args={[.08,.82,.08]}/><meshStandardMaterial color="#354247"/></mesh></group>)}
    {[-.15,0,.15].map(z=><mesh key={z} position={[0,.49,z]}><boxGeometry args={[1.8,.08,.14]}/><meshStandardMaterial color="#98603c" roughness={.95}/></mesh>)}
    {[.7,.88].map(y=><mesh key={y} position={[0,y,-.20]}><boxGeometry args={[1.8,.13,.065]}/><meshStandardMaterial color="#a86c44" roughness={.95}/></mesh>)}
  </group>;
}
function Wayfinding({z,title,sub}:{z:number;title:string;sub:string}){
  const p=routeAtZ(z),r=p.width+.95,angle=Math.atan2(-p.nz,p.nx);
  return <group position={[p.x-p.nx*r,p.y,p.z-p.nz*r]} rotation={[0,angle,0]}>
    <mesh position={[0,.85,0]}><boxGeometry args={[.12,1.7,.12]}/><meshStandardMaterial color="#67503a"/></mesh>
    <mesh position={[0,1.47,0]}><boxGeometry args={[1.86,.78,.12]}/><meshStandardMaterial color="#25493e"/></mesh>
    <Text color="#ffe3a0" position={[0,1.60,.067]} fontSize={.17} maxWidth={1.77} textAlign="center">{title}</Text>
    <Text color="#eee9d6" position={[0,1.29,.067]} fontSize={.115} maxWidth={1.77} textAlign="center">{sub}</Text>
  </group>;
}

function mountainWarningTexture(){
  const canvas=document.createElement("canvas");canvas.width=1100;canvas.height=760;
  const ctx=canvas.getContext("2d")!;
  ctx.fillStyle="#c99450";ctx.fillRect(0,0,1100,760);
  ctx.fillStyle="#2c2926";ctx.fillRect(28,28,1044,704);
  ctx.fillStyle="#962c26";ctx.fillRect(52,50,996,140);
  ctx.textAlign="center";ctx.textBaseline="middle";
  function line(text:string,y:number,size:number,color:string,bold=false){
    ctx.font=(bold?"bold ":"")+size+"px Arial, sans-serif";
    ctx.fillStyle=color;ctx.fillText(text,550,y,990);
  }
  line("WARNING",121,94,"#fff2d5",true);
  line("You are now entering",248,57,"#fff0d3");
  line("MOUNT EVERSTORM",329,94,"#ffd784",true);
  ctx.fillStyle="#c99450";ctx.fillRect(90,387,920,6);
  line("The storm never ends.",461,68,"#fff0d3",true);
  line("Your adventure might.",547,68,"#fff0d3",true);
  line("Enter at own risk.",665,63,"#ffc77d",true);
  const texture=new CanvasTexture(canvas);
  texture.colorSpace=SRGBColorSpace;texture.anisotropy=4;
  return texture;
}
function MountainWarning(){
  const p=routeAtZ(SKY_END_Z+9),r=p.width+1.56,angle=Math.atan2(-p.nz,p.nx);
  const face=useMemo(mountainWarningTexture,[]);
  useEffect(()=>()=>face.dispose(),[face]);
  return <group position={[p.x-p.nx*r,p.y,p.z-p.nz*r]} rotation={[0,angle,0]}>
    {[-1.06,1.06].map(x=><mesh key={x} position={[x,1.15,0]}><boxGeometry args={[.15,2.60,.15]}/><meshStandardMaterial color="#5b4632" roughness={.96}/></mesh>)}
    <mesh position={[0,1.80,0]}><boxGeometry args={[2.75,1.90,.16]}/><meshStandardMaterial color="#c99450" roughness={.92}/></mesh>
    {/* All lettering, border and panel art share a single face, with
        sufficient depth clearance so the board never competes for pixels. */}
    <mesh position={[0,1.80,.102]}>
      <planeGeometry args={[2.75,1.90]}/>
      <meshStandardMaterial map={face} roughness={.92} polygonOffset polygonOffsetFactor={-1} polygonOffsetUnits={-2}/>
    </mesh>
  </group>;
}

// Temporary trail closure. Keep all its lettering on one texture so the
// sign stays stable in motion, including when viewed through the rain.
function washoutSignTexture(){
  const canvas=document.createElement("canvas");canvas.width=1100;canvas.height=620;
  const ctx=canvas.getContext("2d")!;
  ctx.fillStyle="#e99b36";ctx.fillRect(0,0,1100,620);
  ctx.fillStyle="#2a2622";ctx.fillRect(24,24,1052,572);
  for(let x=-80;x<1100;x+=135){
    ctx.fillStyle="#e99b36";
    ctx.beginPath();ctx.moveTo(x,24);ctx.lineTo(x+75,24);ctx.lineTo(x+120,76);ctx.lineTo(x+45,76);ctx.closePath();ctx.fill();
    ctx.beginPath();ctx.moveTo(x,544);ctx.lineTo(x+75,544);ctx.lineTo(x+120,596);ctx.lineTo(x+45,596);ctx.closePath();ctx.fill();
  }
  ctx.fillStyle="#962c26";ctx.fillRect(48,92,1004,128);
  ctx.textAlign="center";ctx.textBaseline="middle";
  function line(text:string,y:number,size:number,color:string,bold=false){
    ctx.font=(bold?"bold ":"")+size+"px Arial, sans-serif";
    ctx.fillStyle=color;ctx.fillText(text,550,y,978);
  }
  line("WARNING",156,86,"#fff2d5",true);
  line("The storm washed out the pathway.",291,57,"#fff0d3");
  line("And the last player.",367,69,"#ffd784",true);
  line("CHECK BACK SOON.",474,64,"#fff0d3",true);
  const texture=new CanvasTexture(canvas);texture.colorSpace=SRGBColorSpace;texture.anisotropy=4;
  return texture;
}
function WashoutRoadblock(){
  const p=routeAtZ(ADVENTURE_END_Z-.48);
  const face=useMemo(washoutSignTexture,[]);
  useEffect(()=>()=>face.dispose(),[face]);
  return <group position={[p.x,p.y,p.z]} rotation={[0,Math.atan2(-p.nz,p.nx),0]}>
    {[-1.02,1.02].map(x=><group key={x}>
      <mesh position={[x,.66,0]}><boxGeometry args={[.12,1.32,.14]}/><meshStandardMaterial color="#b17435" roughness={.92}/></mesh>
      <mesh position={[x,.10,0]}><boxGeometry args={[.42,.16,.75]}/><meshStandardMaterial color="#51483a" roughness={.98}/></mesh>
    </group>)}
    <mesh position={[0,1.31,0]}><boxGeometry args={[2.55,1.435,.14]}/><meshStandardMaterial color="#e99b36" roughness={.94}/></mesh>
    <mesh position={[0,1.31,.092]}>
      <planeGeometry args={[2.55,1.435]}/>
      <meshStandardMaterial map={face} emissiveMap={face} emissive="#ffffff" emissiveIntensity={.16} roughness={.94} polygonOffset polygonOffsetFactor={-1} polygonOffsetUnits={-2}/>
    </mesh>
  </group>;
}

const WATER_VERTEX=`
varying vec3 world;
void main(){
  world=(modelMatrix*vec4(position,1.)).xyz;
  gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
}`;
const WATER_FRAGMENT=`
uniform float uTime;
uniform vec2 uRiverMouth;
uniform float uRiverEndDistance;
varying vec3 world;
float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+vec2(1.,1.)),f.x),f.y);}
void main(){
  vec2 p=world.xz;float t=uTime;
  vec2 fromMouth=p-uRiverMouth;
  float south=max(0.,fromMouth.y);
  // Positive-Z phase + time moves toward negative Z (north). The broad
  // currents curve gently inward and merge with the unchanged river.
  float inward=(sqrt(fromMouth.x*fromMouth.x+64.)-8.)*.23*smoothstep(0.,55.,south);
  float currentDistance=uRiverEndDistance+fromMouth.y+inward;
  float flow=currentDistance*.23+t*1.25;
  float rippleA=sin(flow+p.x*.55);
  float rippleB=sin(flow*1.7-p.x*.34+t*.32);
  float riverRipple=smoothstep(1.15,1.82,rippleA+rippleB);

  float a=dot(p,vec2(.19,.54))+t*1.6;
  float b=dot(p,vec2(-.33,.41))+t*1.1;
  float c=dot(p,vec2(.87,.14))+t*2.1;
  float crest=sin(a)+.62*sin(b)+.30*sin(c);
  vec2 slope=vec2(.19,.54)*cos(a)*.18+vec2(-.33,.41)*cos(b)*.12+vec2(.87,.14)*cos(c)*.055;
  vec3 N=normalize(vec3(-slope.x,1.,-slope.y)),V=normalize(cameraPosition-world);
  float fresnel=pow(1.-max(0.,dot(N,V)),3.);
  float ripple=noise(p*.19+vec2(t*.045,t*.07));
  vec3 deep=mix(vec3(.045,.17,.21),vec3(.105,.30,.34),ripple*.7+.15);
  vec3 sky=mix(vec3(.34,.47,.54),vec3(.20,.28,.35),smoothstep(-60.,450.,p.y));
  vec3 color=mix(deep,sky,fresnel*.70);
  vec3 light=normalize(vec3(-.74,.31,-.28));
  float shine=pow(max(0.,dot(reflect(-light,N),V)),42.);
  color+=vec3(.39,.34,.25)*shine*.45;
  float distToEye=length(cameraPosition.xz-p);
  float detail=1.-smoothstep(240.,1250.,distToEye);
  float patch=noise(p*vec2(.43,.28)+vec2(t*.15,t*.09));
  float foam=smoothstep(1.23,1.65,crest+patch*.25)*smoothstep(.28,.73,patch);
  // Repeat the river's moving flecks across the ocean, with softer whitecaps.
  color=mix(color,vec3(.34,.58,.62),riverRipple*.24*(.24+.76*detail));
  color=mix(color,vec3(.80,.88,.89),foam*(.28+.54*detail));
  float haze=smoothstep(250.,1850.,distToEye);
  color=mix(color,vec3(.40,.51,.58),haze*.65);

  // The existing river uses this exact palette and phase in display space.
  // Fade to it near the inlet, not over the river or its banks.
  float broad=.5+.5*sin(p.y*.045+t*.12);
  vec3 riverColor=mix(vec3(.075,.22,.29),vec3(.11,.34,.41),.42+broad*.12);
  riverColor=mix(riverColor,vec3(.34,.58,.62),riverRipple*.26);
  vec2 viewDir=normalize(cameraPosition.xz-p+vec2(.00001));
  float alignment=max(0.,dot(viewDir,vec2(.92388,.38268)));
  float facets=sin(p.y*9.+p.x*3.+t*2.);
  float sparkle=smoothstep(.4,1.6,facets+rippleA*.7+rippleB*.45);
  riverColor=mix(riverColor,vec3(.88,.37,.16),.32*pow(alignment,5.));
  riverColor=mix(riverColor,vec3(1.,.81,.39),pow(alignment,43.)*(.18+.82*sparkle));
  float mouthWeight=(1.-smoothstep(10.,90.,abs(fromMouth.x)))*(1.-smoothstep(5.,140.,south));

  gl_FragColor=vec4(color,1.);
  #include <colorspace_fragment>
  gl_FragColor.rgb=mix(gl_FragColor.rgb,riverColor,mouthWeight);
}`;
function Lake(){
  const ref=useRef<ShaderMaterial>(null);
  const uniforms=useMemo(()=>{
    // Calculate the same sampled distance as WestWorld's river, without
    // modifying its material, channel geometry, banks or collision.
    const river=getWestRiverCurve();
    let previous=river.getPoint(0),distanceAlong=0;
    for(let i=1;i<=WEST_RIVER_SAMPLE_COUNT;i++){
      const point=river.getPoint(i/WEST_RIVER_SAMPLE_COUNT);
      distanceAlong+=previous.distanceTo(point);
      previous=point;
    }
    return {uTime:{value:0},uRiverMouth:{value:new Vector2(previous.x,previous.z)},uRiverEndDistance:{value:distanceAlong}};
  },[]);
  useFrame(({clock})=>{if(ref.current)ref.current.uniforms.uTime.value=clock.elapsedTime;});
  // Starts exactly at the southern edge of the town. Keep it below the
  // existing river (y=.02) and above the exposed lakebed (y=-.16).
  const lakeSouth=2800;
  return <mesh position={[0,.008,(LAKE_NORTH_Z+lakeSouth)/2]} rotation={[-Math.PI/2,0,0]} raycast={()=>null}>
    <planeGeometry args={[5600,lakeSouth-LAKE_NORTH_Z]}/>
    <shaderMaterial ref={ref} uniforms={uniforms} vertexShader={WATER_VERTEX} fragmentShader={WATER_FRAGMENT}/>
  </mesh>;
}

function axis(min:number,max:number,denseMin:number,denseMax:number){
  const out=[min];let at=min;
  for(const [stop,step] of [[denseMin,6],[denseMax,1.15],[max,6]]){
    if(at>=stop)continue;const n=Math.ceil((stop-at)/step),start=at;
    for(let i=1;i<=n;i++)out.push(start+(stop-start)*i/n);
    at=stop;
  }
  return out;
}
const terrainX=axis(-645,180,-173,-63),terrainZ=axis(229,850,461,668);
function terrainSurfaceHeight(x:number,z:number){
  function index(a:number[],v:number){let lo=0,hi=a.length-1;while(hi-lo>1){const m=(lo+hi)>>1;if(a[m]<=v)lo=m;else hi=m;}return lo;}
  const i=index(terrainX,x),j=index(terrainZ,z),x0=terrainX[i],x1=terrainX[i+1],z0=terrainZ[j],z1=terrainZ[j+1];
  const u=Math.max(0,Math.min(1,(x-x0)/(x1-x0))),v=Math.max(0,Math.min(1,(z-z0)/(z1-z0)));
  const a=southLandHeight(x0,z0),b=southLandHeight(x1,z0),c=southLandHeight(x0,z1),d=southLandHeight(x1,z1);
  return u+v<=1?a+(b-a)*u+(c-a)*v:d+(c-d)*(1-u)+(b-d)*(1-v);
}
function mountainTerrain(){
  const xx=terrainX,zz=terrainZ;
  const pos:number[]=[],ids:number[]=[],colors:number[]=[];
  const leaf=new Color("#334b3b"),rock=new Color("#68767a"),snow=new Color("#e1e7e8"),sand=new Color("#6e6857"),col=new Color();
  for(let j=0;j<zz.length;j++)for(let i=0;i<xx.length;i++){
    const x=xx[i],z=zz[j],y=southLandHeight(x,z);
    const slope=Math.hypot(southLandHeight(x+1,z)-southLandHeight(x-1,z),southLandHeight(x,z+1)-southLandHeight(x,z-1))*.5;
    const snowline=102+18*Math.sin(x*.036+z*.021);
    col.copy(leaf).lerp(rock,Math.min(1,Math.max(0,y/125+slope*.24-.12)));
    if(y<2.2)col.lerp(sand,Math.max(0,1-y/2.2));
    col.lerp(snow,Math.max(0,Math.min(1,(y-snowline)/26))*(1-Math.min(.45,slope*.08)));
    col.multiplyScalar(.90+.10*Math.sin(x*.12+z*.19)*Math.cos(z*.11));
    pos.push(x,y,z);colors.push(col.r,col.g,col.b);
    if(i&&j){const d=j*xx.length+i,c=d-1,b=d-xx.length,a=b-1;ids.push(a,c,b,b,c,d);}
  }
  return geometry(pos,ids,colors);
}
function mountainTrees(){
  let seed=82917;const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  const trees:TreePlacement[]=[];
  const put=(x:number,z:number,kind:TreeKind,h:number,r:number,far=false)=>{
    const y=terrainSurfaceHeight(x,z);
    if(y<1.4||y>95||z<shoreZ(x)+6)return;
    if(nearSkywalk(x,z,kind==="fir"?r+1.05:1.6))return;
    if(trees.some(t=>Math.abs(t.x-x)<3&&Math.abs(t.z-z)<3&&Math.hypot(t.x-x,t.z-z)<3))return;
    trees.push({x,y,z,kind,height:h,radius:r,far,variant:rand()*1000});
  };
  // Lower valley: dense trees flanking the trail with taller leaf canopies
  // arching overhead. All trunks and low boughs stay beyond the walk.
  for(let z=493;z<ADVENTURE_END_Z+14;z+=4.3){
    const p=routeAtZ(z);
    for(const side of [-1,1]){
      const d=3.9+rand()*1.5,kind:TreeKind=rand()<.75?"fir":"oak";
      put(p.x+p.nx*d*side,p.z+p.nz*d*side,kind,9+rand()*5,kind==="fir"?1.8+rand()*.5:2.3+rand()*.5);
    }
  }
  for(let z=485;z<=725;z+=6.3)for(let x=-235;x<=20;x+=6.7){
    const px=x+(rand()-.5)*3.7,pz=z+(rand()-.5)*3.8;
    if(rand()<.20)continue;
    const far=!nearestSouthRoute(px,pz,19),kind:TreeKind=rand()<.88?"fir":"birch";
    put(px,pz,kind,8+rand()*7,1.8+rand()*1.1,far);
  }
  return trees;
}
function DistantShips(){
  const ref=useRef<Group>(null);
  const hull=useMemo(()=>{
    const shape=new Shape();shape.moveTo(-21,-3);shape.lineTo(13,-3);shape.lineTo(22,0);shape.lineTo(13,3);shape.lineTo(-21,3);shape.lineTo(-22,0);shape.closePath();
    const g=new ExtrudeGeometry(shape,{depth:1.6,bevelEnabled:true,bevelThickness:.14,bevelSize:.14,bevelSegments:1,steps:1});g.rotateX(-Math.PI/2);return g;
  },[]);
  const sail=useMemo(()=>{const g=new BufferGeometry();g.setAttribute("position",new Float32BufferAttribute([0,0,0,3.2,0,0,0,6.2,0],3));g.computeVertexNormals();return g;},[]);
  useEffect(()=>()=>{hull.dispose();sail.dispose();},[hull,sail]);
  useFrame(({clock})=>{if(ref.current)ref.current.position.z=Math.sin(clock.elapsedTime*.035)*5;});
  return <group ref={ref}>
    {[{x:337,z:382,yaw:.6,scale:1},{x:610,z:590,yaw:-.4,scale:1.28}].map(({x,z,yaw,scale},i)=><group key={i} position={[x,.35,z]} rotation={[0,yaw,0]} scale={scale}>
      <mesh geometry={hull}><meshStandardMaterial color={i?"#263942":"#854d42"}/></mesh>
      <mesh position={[0,1.78,0]}><boxGeometry args={[32,.42,5.8]}/><meshStandardMaterial color="#626b69"/></mesh>
      <mesh position={[-15,3.4,0]}><boxGeometry args={[6,3.8,5.2]}/><meshStandardMaterial color="#d5dad3"/></mesh>
      <mesh position={[-15,5.37,0]}><boxGeometry args={[6.2,.36,5.3]}/><meshStandardMaterial color="#31464d"/></mesh>
      <mesh position={[-18,6.7,0]}><cylinderGeometry args={[.38,.5,2.6,8]}/><meshStandardMaterial color="#6c5750"/></mesh>
      {[-6,3,12].map(x=><mesh key={x} position={[x,2.3,0]}><boxGeometry args={[7,.8,4.1]}/><meshStandardMaterial color="#8c9390"/></mesh>)}
    </group>)}
    <group position={[250,.15,560]} rotation={[0,.8,0]}>
      <mesh position={[0,.4,0]}><boxGeometry args={[7,.7,2.2]}/><meshStandardMaterial color="#f2e7d0"/></mesh>
      <mesh position={[0,4.2,0]}><cylinderGeometry args={[.055,.08,7.5,6]}/><meshStandardMaterial color="#5a6568"/></mesh>
      <mesh position={[.07,1.2,0]} geometry={sail}><meshStandardMaterial color="#f3f2e9" side={DoubleSide}/></mesh>
    </group>
  </group>;
}
export default function SouthAdventure(){
  const geometries=useMemo(()=>({
    deck:surface(deck,true),underside:surface(deck.map(p=>({...p,y:p.y-.26})),true),path:surface(footpath,false),terrain:mountainTerrain(),
    edges:[-1,1].map(side=>edgeStrip(deck,side,-.13,.15,.26,.03)),
    rails:[-1,1].flatMap(side=>[edgeStrip(deck.filter(p=>p.z>=SKY_START_Z+4),side,1.18,.095,.10,.10),edgeStrip(deck.filter(p=>p.z>=SKY_START_Z+4),side,.58,.065,.065,.10)]),
  }),[]);
  const parts=useMemo(bridgeParts,[]),trees=useMemo(mountainTrees,[]);
  useEffect(()=>()=>{geometries.deck.dispose();geometries.underside.dispose();geometries.path.dispose();geometries.terrain.dispose();[...geometries.edges,...geometries.rails].forEach(g=>g.dispose());},[geometries]);
  const end=routeAtZ(ADVENTURE_END_Z-0.48);
  return <group>
    <Lake/>
    <mesh geometry={geometries.terrain} raycast={()=>null}><meshStandardMaterial vertexColors roughness={1}/></mesh>
    <mesh geometry={geometries.deck} raycast={()=>null}><meshStandardMaterial vertexColors roughness={.94} side={DoubleSide}/></mesh>
    <mesh geometry={geometries.underside} raycast={()=>null}><meshStandardMaterial color="#747b80" roughness={.95} side={DoubleSide}/></mesh>
    <mesh geometry={geometries.path} raycast={()=>null}><meshStandardMaterial vertexColors roughness={.58} side={DoubleSide}/></mesh>
    {geometries.edges.map((g,i)=><mesh key={i} geometry={g} raycast={()=>null}><meshStandardMaterial color="#737a7e" roughness={.9} side={DoubleSide}/></mesh>)}
    {geometries.rails.map((g,i)=><mesh key={i} geometry={g} raycast={()=>null}><meshStandardMaterial color="#45535e" roughness={.75} metalness={.17} side={DoubleSide}/></mesh>)}
    <Blocks blocks={parts.posts} color="#56636c"/>
    <Blocks blocks={parts.piers} color="#797f80"/>
    <Blocks blocks={parts.caps} color="#747a7d"/>
    {skywalkBenches.map((seat,i)=><Bench key={i} seat={seat}/>)}
    <Wayfinding z={SKY_START_Z+5} title="SOUTH LAKE SKYWALK" sub="Five scenic lookouts"/>
    <MountainWarning/>
    <TreeScenery trees={trees}/>
    <DistantShips/>
    {/* A fallen trunk closes the unfinished mountain route without a sharp
        floating trail end. Further exploration can open this later. */}
    <group position={[end.x,end.y+.33,end.z]} rotation={[0,Math.atan2(end.nx,end.nz),Math.PI/2]}>
      <mesh><cylinderGeometry args={[.31,.37,3.8,9]}/><meshStandardMaterial color="#51483a" roughness={1}/></mesh>
    </group>
    <WashoutRoadblock/>
  </group>;
}
