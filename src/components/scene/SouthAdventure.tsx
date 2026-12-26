"use client";

import { useEffect,useMemo,useRef,useLayoutEffect } from "react";
import { useWorldFrame } from "@/lib/useWorldFrame";
import { BufferGeometry,CanvasTexture,Color,DoubleSide,ExtrudeGeometry,Float32BufferAttribute,Group,InstancedMesh,Object3D,DataTexture,LinearFilter,LinearMipmapLinearFilter,RepeatWrapping,Shape,SRGBColorSpace } from "three";
import { Text } from "@react-three/drei";
import { registerFlightBoxes } from "@/lib/flightSceneObstacles";
import TreeScenery,{type TreePlacement, type TreeKind} from "./TreeScenery";
import { clipRaisedTriangles } from "@/lib/coastalMesh";
import { riverLakeSections } from "@/lib/westWorld";
import { OCEAN_LEVEL,oceanRects,westInletShore,scenicSailboats,scenicMotorboats } from "@/lib/ocean";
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

// A solid, ordinary Three.js water surface, not dependent on a custom GLSL
// program. The seamless texture echoes the west river's two-sine ripple
// pattern and drifts continuously toward the north bank.
const LAKE_LEVEL=OCEAN_LEVEL;
const LAKE_SOUTH=2800;
const LAKE_WIDTH=5600;
const WATER_TILE=140;
function waterTexture(){
  const size=512,data=new Uint8Array(size*size*4),tau=Math.PI*2;
  const smooth=(a:number,b:number,v:number)=>{
    const t=Math.max(0,Math.min(1,(v-a)/(b-a)));return t*t*(3-2*t);
  };
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const u=tau*x/size,v=tau*y/size;
    const broad=.5+.5*Math.sin(2*v+u)*Math.cos(3*u-v);
    const rippleA=Math.sin(-5*v+12*u);
    const rippleB=Math.sin(-9*v-8*u+.8);
    const ripple=smooth(1.15,1.82,rippleA+rippleB)*.28;
    const crest=Math.sin(-12*v+4*u)+.62*Math.sin(-9*v-7*u)+.30*Math.sin(-3*v+19*u);
    const patch=.5+.5*Math.sin(3*u+4*v)*Math.cos(5*u-2*v);
    const foam=smooth(1.23,1.84,crest)*smooth(.26,.68,patch)*.76;
    const base=[22+10*broad,65+16*broad,83+21*broad];
    const highlights=[87,148,158],white=[211,230,232],i=(y*size+x)*4;
    for(let c=0;c<3;c++){
      const color=base[c]+(highlights[c]-base[c])*ripple;
      data[i+c]=Math.round(color+(white[c]-color)*foam);
    }
    data[i+3]=255;
  }
  const texture=new DataTexture(data,size,size);
  texture.colorSpace=SRGBColorSpace;
  texture.wrapS=texture.wrapT=RepeatWrapping;
  texture.magFilter=LinearFilter;texture.minFilter=LinearMipmapLinearFilter;
  texture.generateMipmaps=true;texture.anisotropy=8;
  texture.repeat.set(LAKE_WIDTH/WATER_TILE,(LAKE_SOUTH-LAKE_NORTH_Z)/WATER_TILE);
  texture.needsUpdate=true;
  return texture;
}
function oceanGeometry(){
  // Keep the approved southern sea and eastern coastal arm continuous.
  // The north and west now belong to the mainland.
  // Rectangles share boundaries and world-space UVs; no diagonal ocean edge.
  const positions:number[]=[],uv:number[]=[],indices:number[]=[];
  const rect=(x0:number,x1:number,z0:number,z1:number)=>{
    const n=positions.length/3;
    for(const [x,z] of [[x0,z0],[x1,z0],[x0,z1],[x1,z1]]){
      positions.push(x,LAKE_LEVEL,z);
      uv.push((x+LAKE_WIDTH/2)/LAKE_WIDTH,(LAKE_SOUTH-z)/(LAKE_SOUTH-LAKE_NORTH_Z));
    }
    indices.push(n,n+2,n+1,n+1,n+2,n+3);
  };
  oceanRects.forEach(([x0,x1,z0,z1])=>rect(x0,x1,z0,z1));
  // Keep the west inlet open to sea while the green headland wraps around
  // its outer shore. Match the exact sampled shoreline used by navigation.
  const coastStart=positions.length/3;
  for(let i=0;i<westInletShore.length;i++){
    const [z,x]=westInletShore[i];
    for(const px of [x,6200]){
      positions.push(px,LAKE_LEVEL,z);
      uv.push((px+LAKE_WIDTH/2)/LAKE_WIDTH,(LAKE_SOUTH-z)/(LAKE_SOUTH-LAKE_NORTH_Z));
    }
    if(i){const a=coastStart+2*(i-1),b=a+1,c=a+2,d=a+3;indices.push(a,c,b,b,c,d);}
  }
  // Add the gently flared river mouth using the lake's existing world UVs.
  // Its last cross section joins the shoreline at exactly z=198.
  const start=positions.length/3;
  for(let i=0;i<riverLakeSections.length;i++){
    const section=riverLakeSections[i];
    for(const p of [section.left,section.right]){
      positions.push(p.x,LAKE_LEVEL,p.z);
      uv.push((p.x+LAKE_WIDTH/2)/LAKE_WIDTH,(LAKE_SOUTH-p.z)/(LAKE_SOUTH-LAKE_NORTH_Z));
    }
    if(i){const a=start+2*(i-1),b=a+1,c=a+2,d=a+3;indices.push(a,c,b,b,c,d);}
  }
  const g=new BufferGeometry();
  g.setAttribute("position",new Float32BufferAttribute(positions,3));
  g.setAttribute("uv",new Float32BufferAttribute(uv,2));
  g.setIndex(indices);g.computeVertexNormals();return g;
}
function Lake(){
  const texture=useMemo(waterTexture,[]),ocean=useMemo(oceanGeometry,[]);
  useEffect(()=>()=>{texture.dispose();ocean.dispose();},[texture,ocean]);
  useWorldFrame(({clock})=>{
    texture.offset.y=-(clock.elapsedTime*2.8/WATER_TILE)%1;
  });
  return <mesh geometry={ocean} frustumCulled={false} raycast={()=>null}>
    <meshBasicMaterial color="#ffffff" map={texture} toneMapped={false} side={DoubleSide} polygonOffset polygonOffsetUnits={-1}/>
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
    if(i&&j){
      const d=j*xx.length+i,c=d-1,b=d-xx.length,a=b-1;
      // Do not draw flat submerged triangles: this prevents the exposed
      // brown lakebed from competing with the water at distant viewpoints.
      if(Math.max(pos[a*3+1],pos[c*3+1],pos[b*3+1])>LAKE_LEVEL+.04)ids.push(a,c,b);
      if(Math.max(pos[b*3+1],pos[c*3+1],pos[d*3+1])>LAKE_LEVEL+.04)ids.push(b,c,d);
    }
  }
  return geometry(pos,clipRaisedTriangles(pos,colors,ids,LAKE_LEVEL+.04),colors);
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
// Non-rental pleasure craft anchored in the lake. They have the same small
// scale as the marina's boats, not large cargo-ship geometry.
function LakeSpeedboats(){
  const refs=useRef<(Group|null)[]>([]);
  const hull=useMemo(()=>{
    const shape=new Shape();
    shape.moveTo(-3.35,-1.05);shape.lineTo(-3.35,1.05);
    shape.quadraticCurveTo(-1.2,1.27,1.3,1.05);
    shape.quadraticCurveTo(3.0,.63,3.65,0);
    shape.quadraticCurveTo(3.0,-.63,1.3,-1.05);
    shape.quadraticCurveTo(-1.2,-1.27,-3.35,-1.05);shape.closePath();
    const g=new ExtrudeGeometry(shape,{depth:.71,bevelEnabled:true,bevelThickness:.08,bevelSize:.08,bevelSegments:1,curveSegments:9});
    g.rotateX(-Math.PI/2);return g;
  },[]);
  useEffect(()=>()=>hull.dispose(),[hull]);
  useWorldFrame(({clock})=>{
    const t=clock.elapsedTime;
    scenicMotorboats.forEach((boat,i)=>{
      const g=refs.current[i];if(!g)return;
      // No horizontal movement into a passing player's boat.
      g.position.y=LAKE_LEVEL+Math.sin(t*.79+i)*.075;
      g.rotation.set(Math.sin(t*.63+i)*.018,boat.yaw,Math.cos(t*.55+i)*.018);
    });
  });
  return <group>{scenicMotorboats.map((boat,i)=><group key={i} ref={g=>{refs.current[i]=g;}} position={[boat.x,LAKE_LEVEL,boat.z]} rotation={[0,boat.yaw,0]} scale={boat.scale}>
    <mesh geometry={hull} position={[0,-.37,0]}><meshStandardMaterial attach="material-0" color="#eee7d8" roughness={.48}/><meshStandardMaterial attach="material-1" color={boat.hull} roughness={.38} metalness={.13}/></mesh>
    <mesh position={[1.57,.46,0]}><boxGeometry args={[1.88,.15,1.46]}/><meshStandardMaterial color="#f5f0e7" roughness={.48}/></mesh>
    <mesh position={[.49,.77,0]} rotation={[0,0,-.27]}><boxGeometry args={[.085,.53,1.79]}/><meshStandardMaterial color="#466a7b" roughness={.22} metalness={.16}/></mesh>
    <mesh position={[.42,1.02,0]} rotation={[0,0,-.27]}><boxGeometry args={[.11,.06,1.88]}/><meshStandardMaterial color="#c0c9c7" metalness={.55} roughness={.35}/></mesh>
    {[-.53,.53].map(z=><group key={z}>
      <mesh position={[-.42,.55,z]}><boxGeometry args={[.72,.22,.71]}/><meshStandardMaterial color="#c4b49c"/></mesh>
      <mesh position={[-.81,.76,z]}><boxGeometry args={[.16,.57,.70]}/><meshStandardMaterial color="#c4b49c"/></mesh>
    </group>)}
    <mesh position={[-2.18,.56,0]}><boxGeometry args={[.68,.26,1.74]}/><meshStandardMaterial color="#c6b59c"/></mesh>
    <mesh position={[-3.53,.31,0]}><boxGeometry args={[.51,.88,.64]}/><meshStandardMaterial color="#303a40" roughness={.4}/></mesh>
  </group>)}</group>;
}
// Anchored sailboats remain on both sides of the Skywalk.
const sailboats=scenicSailboats;
function LakeSailboats(){
  const refs=useRef<(Group|null)[]>([]);
  const models=useMemo(()=>{
    const hullShape=new Shape();
    hullShape.moveTo(-3.9,-.72);hullShape.lineTo(-3.9,.72);
    hullShape.quadraticCurveTo(-1.8,1.08,1.35,.83);
    hullShape.quadraticCurveTo(3.2,.45,4.2,0);
    hullShape.quadraticCurveTo(3.2,-.45,1.35,-.83);
    hullShape.quadraticCurveTo(-1.8,-1.08,-3.9,-.72);hullShape.closePath();
    const hull=new ExtrudeGeometry(hullShape,{depth:.78,bevelEnabled:true,bevelThickness:.10,bevelSize:.10,bevelSegments:1,steps:1,curveSegments:8});
    hull.rotateX(-Math.PI/2);
    // A curved, full mainsail and smaller triangular jib on the bow.
    const main=geometry([-.4,.95,0,-.4,6.55,0,-3.35,1.15,0,-1.6,2.85,.36],[0,2,3,0,3,1,1,3,2]);
    const jib=geometry([-.1,5.72,0,.05,1.18,0,3.25,.7,0,1.22,2.05,.21],[0,1,3,1,2,3,2,0,3]);
    return {hull,main,jib};
  },[]);
  useEffect(()=>()=>Object.values(models).forEach(g=>g.dispose()),[models]);
  useWorldFrame(({clock})=>{
    const t=clock.elapsedTime;
    sailboats.forEach((boat,i)=>{
      const group=refs.current[i];if(!group)return;
      group.position.y=LAKE_LEVEL+Math.sin(t*.65+i)*.085;
      group.rotation.set(Math.sin(t*.61+i)*.018,boat.yaw,Math.cos(t*.56+i)*.018);
    });
  });
  return <group>
    {sailboats.map((boat,i)=><group key={i} ref={g=>{refs.current[i]=g;}} position={[boat.x,LAKE_LEVEL,boat.z]} rotation={[0,boat.yaw,0]} scale={boat.scale}>
      <mesh geometry={models.hull} position={[0,-.43,0]}><meshStandardMaterial attach="material-0" color="#e7e0ce" roughness={.8}/><meshStandardMaterial attach="material-1" color={boat.hull} roughness={.47}/></mesh>
      <mesh position={[-1.52,.58,0]}><boxGeometry args={[1.46,.32,1.20]}/><meshStandardMaterial color="#ad9a7a"/></mesh>
      <mesh position={[-.40,3.6,0]}><cylinderGeometry args={[.055,.078,6.45,8]}/><meshStandardMaterial color="#727a80" metalness={.25}/></mesh>
      <mesh position={[-1.85,1.03,0]}><boxGeometry args={[3.15,.075,.075]}/><meshStandardMaterial color="#656f74"/></mesh>
      <mesh geometry={models.main}><meshStandardMaterial color={boat.sail} side={DoubleSide} roughness={.9}/></mesh>
      <mesh geometry={models.jib}><meshStandardMaterial color="#f7f4e9" side={DoubleSide} roughness={.9}/></mesh>
    </group>)}
  </group>;
}
export default function SouthAdventure(){
  const geometries=useMemo(()=>({
    deck:surface(deck,true),underside:surface(deck.map(p=>({...p,y:p.y-.26})),true),path:surface(footpath,false),terrain:mountainTerrain(),
    edges:[-1,1].map(side=>edgeStrip(deck,side,-.13,.15,.26,.03)),
    rails:[-1,1].flatMap(side=>[edgeStrip(deck.filter(p=>p.z>=SKY_START_Z+4),side,1.18,.095,.10,.10),edgeStrip(deck.filter(p=>p.z>=SKY_START_Z+4),side,.58,.065,.065,.10)]),
  }),[]);
  const parts=useMemo(bridgeParts,[]),trees=useMemo(mountainTrees,[]);
  useLayoutEffect(()=>registerFlightBoxes([...parts.piers,...parts.caps,...parts.posts].map(b=>({x:b.x,z:b.z,low:b.y-b.h/2,high:b.y+b.h/2,hx:b.w/2,hz:b.d/2,yaw:b.yaw??0}))),[parts]);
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
    <LakeSpeedboats/>
    <LakeSailboats/>
    {/* A fallen trunk closes the unfinished mountain route without a sharp
        floating trail end. Further exploration can open this later. */}
    <group position={[end.x,end.y+.33,end.z]} rotation={[0,Math.atan2(end.nx,end.nz),Math.PI/2]}>
      <mesh><cylinderGeometry args={[.31,.37,3.8,9]}/><meshStandardMaterial color="#51483a" roughness={1}/></mesh>
    </group>
    <WashoutRoadblock/>
  </group>;
}

