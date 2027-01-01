"use client";
import { memo,useEffect,useMemo,useRef,useState } from "react";
import { Text } from "@react-three/drei";
import { registerFlightBoxes } from "@/lib/flightSceneObstacles";
import { mainlandBlend,mainlandWoodland } from "@/lib/mainlandTerrain";
import { useFrame } from "@react-three/fiber";
import { BufferGeometry,Color,Float32BufferAttribute,InstancedMesh,Object3D,ShaderMaterial,DoubleSide } from "three";
import TreeScenery,{type TreePlacement} from "./TreeScenery";
import { useGameStore } from "@/state/gameStore";
import { GOLD_START_X,GOLD_NORTH,GOLD_SOUTH,GOLD_CHUNK,GOLD_COUNT,GOLD_STEP,GOLD_BRIDGE_HALF,goldSpan,goldDen,nearGoldDen,goldPath,goldRiver,goldFeature,goldRandom,goldRawHeight,goldGridHeight,warmGoldTerrain,goldSurface,goldWalkHeight,goldRunoffSides,goldRunoffPoint,goldRunoffVisualPoint,goldRunoffMouth,GOLD_SNOW_OUTLET_T,goldSnowCoverage } from "@/lib/westGoldTrail";
import { goldTrailNeedsDetail,goldTrailFullRadius,goldTrailWantedChunks,stepGoldTrailChunks } from "@/lib/goldTrailRenderPolicy";
import { GOLD_GRAVEL_COLOR,goldMainTrailMesh,goldJunctionMesh } from "@/lib/goldTrailGeometry";
type V=[number,number,number];
type Item={p:V,s:V,yaw?:number};
function geom(p:number[],i:number[],c?:number[],uv?:number[]){
  const g=new BufferGeometry();g.setAttribute("position",new Float32BufferAttribute(p,3));g.setIndex(i);
  if(c)g.setAttribute("color",new Float32BufferAttribute(c,3));
  if(uv)g.setAttribute("uv",new Float32BufferAttribute(uv,2));
  g.computeVertexNormals();g.computeBoundingSphere();return g;
}
// Mesh and ground collision use exactly the same sampled triangles.
function land(chunk:number,distant=false){
  const {east,west}=goldSpan(chunk),nx=Math.ceil((east-west)/(distant?8:GOLD_STEP)),nz=(GOLD_SOUTH-GOLD_NORTH)/GOLD_STEP,p:number[]=[],i:number[]=[],c:number[]=[];
  const fullNx=Math.ceil((east-west)/GOLD_STEP),gridRatio=fullNx/nx,aligned=Number.isInteger(gridRatio);
  const grass=new Color("#527448"),pine=new Color("#354e37"),rock=new Color("#706d60"),gravel=new Color("#8b7d5d"),snow=new Color("#e8eff4"),col=new Color(),edgeColor=new Color(),oldGrass=new Color("#78934c"),shaded=new Color("#50734d"),forest=new Color("#34543a"),oldDistant=new Color("#59786c"),original=new Color("#314a35");
  for(let j=0;j<=nz;j++)for(let k=0;k<=nx;k++){
    const x=east-(east-west)*k/nx,z=GOLD_NORTH+j*GOLD_STEP,y=aligned?goldGridHeight(chunk,k*gridRatio,j):goldRawHeight(x,z),r=goldRiver(x),a=Math.abs(z-r.z);
    const patch=.5+.5*Math.sin(x*.019+z*.036),cliff=Math.max(0,Math.min(1,(y-r.y-65)/115));
    col.copy(grass).lerp(pine,patch*.62).lerp(rock,cliff*.83).lerp(gravel,Math.max(0,1-Math.abs(a-r.width)/13)*.8);
    col.lerp(snow,goldSnowCoverage(x,z,y));
    const edge=Math.min(z-GOLD_NORTH,GOLD_SOUTH-z,GOLD_START_X-x);
    if(edge<110&&x>=-6200){
      const oldPatch=.5+.5*Math.sin(x*.019+z*.013+Math.sin(z*.018));
      edgeColor.copy(oldGrass).lerp(shaded,oldPatch*.55).lerp(forest,mainlandWoodland(x,z)*.93).lerp(oldDistant,Math.min(.73,Math.max(0,Math.hypot(x,z)-750)/2400)).lerp(original,1-mainlandBlend(x,z));
      col.lerp(edgeColor,Math.max(0,1-edge/110));
    }
    p.push(x,y,z);c.push(col.r,col.g,col.b);
    if(k&&j){const d=j*(nx+1)+k,a=d-nx-2,b=a+1,h=d-1;i.push(a,b,h,b,d,h);}
  }
  return geom(p,i,c);
}
function strips(chunk:number){
  const {east,west}=goldSpan(chunk),path:number[]=[],pi:number[]=[],pc:number[]=[],water:number[]=[],wi:number[]=[],uv:number[]=[],stream:number[]=[],si:number[]=[],su:number[]=[],st:number[]=[];
  const dirt=new Color(GOLD_GRAVEL_COLOR),wood=new Color("#82613e"),col=new Color();
  const den=goldDen(chunk),junction=den?goldJunctionMesh(den):null;
  const main=goldMainTrailMesh(chunk,junction);
  for(const v of main.vertices){path.push(v.x,v.y,v.z);col.copy(v.bridge?wood:dirt).multiplyScalar(v.shade);pc.push(col.r,col.g,col.b);}
  pi.push(...main.indices);
  if(junction){
    const base=path.length/3;
    for(const v of junction.vertices){path.push(v.x,v.y,v.z);col.copy(dirt).multiplyScalar(v.shade);pc.push(col.r,col.g,col.b);}
    for(const id of junction.indices)pi.push(base+id);
  }
  const start=east,wn=Math.max(0,Math.ceil((start-west)/3));
  for(let k=0;k<=wn&&start>west;k++){
    const x=start-(start-west)*k/Math.max(1,wn),r=goldRiver(x);
    for(const side of [-1,1]){water.push(x,r.y+.03,r.z+side*r.width);uv.push((GOLD_START_X-x)/20,(side+1)/2);}
    if(k){const a=(k-1)*2;wi.push(a,a+1,a+2,a+1,a+3,a+2);}
  }
  // From the same descending survey used by the terrain channel cut. UV
  // increases toward the mouth, so the shader's positive flow goes downhill.
  for(const side of goldRunoffSides(chunk)){
    const base=stream.length/3;
    for(let k=0;k<=112;k++){
      const q=goldRunoffVisualPoint(chunk,side,k/112);
      for(const v of [-1,1]){
        stream.push(q.x+q.width*v,q.y,q.z);
        su.push(q.flowU,(v+1)/2);st.push(k/112);
      }
      if(k){const a=base+(k-1)*2;si.push(a,a+2,a+1,a+1,a+2,a+3);}
    }
  }
  const runoff=geom(stream,si,undefined,su);
  runoff.setAttribute("runoffT",new Float32BufferAttribute(st,1));
  return [geom(path,pi,pc),geom(water,wi,undefined,uv),runoff];

}
const vertexShader=`varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}`;
const fragmentShader=`varying vec2 vUv;uniform float time;uniform float rapids;
void main(){float x=vUv.x-time*1.8;float z=vUv.y;
float a=sin(x*13.+sin(z*28.)*2.4),b=sin(x*6.7-z*21.+sin(x*2.1));
float streak=smoothstep(.58,.94,a*.64+b*.36);
float edge=1.-smoothstep(.015,.13,min(z,1.-z));
float foam=max(edge*.65,streak*(.2+.8*rapids));
vec3 c=mix(vec3(.09,.30,.36),vec3(.17,.49,.49),.5+.5*sin(x*2.4+z*9.));
c=mix(c,vec3(.88,.96,.92),foam);gl_FragColor=vec4(c,1.);}
`;
const runoffVertex=vertexShader.replace("varying vec2 vUv;","attribute float runoffT;varying float vRunoffT;varying vec2 vUv;").replace("vUv=uv;","vUv=uv;vRunoffT=runoffT;");
const runoffFragment=fragmentShader.replace("varying vec2 vUv;","varying float vRunoffT;varying vec2 vUv;").replace("gl_FragColor=vec4(c,1.);","float merge=smoothstep(0.,.042,vRunoffT);float feather=mix(smoothstep(0.,.22,min(z,1.-z)),1.,smoothstep(.015,.085,vRunoffT));gl_FragColor=vec4(c,merge*feather);");
function Water({geometry,rapids,runoff=false}:{geometry:BufferGeometry;rapids:number;runoff?:boolean}){
  const mat=useMemo(()=>new ShaderMaterial({vertexShader:runoff?runoffVertex:vertexShader,fragmentShader:runoff?runoffFragment:fragmentShader,transparent:runoff,depthWrite:!runoff,side:DoubleSide,uniforms:{time:{value:0},rapids:{value:rapids}}}),[rapids,runoff]);
  useFrame(({clock})=>{mat.uniforms.time.value=clock.elapsedTime;});
  useEffect(()=>()=>mat.dispose(),[mat]);
  return <mesh geometry={geometry} material={mat} renderOrder={runoff?2:0} raycast={()=>null}/>;
}
// Each confluence has its own softly feathered surface patch. Sample the
// river at every vertex so the animated eddies never spill onto the banks.
function confluenceGeometry(chunk:number){
  const p:number[]=[],i:number[]=[],uv:number[]=[];
  for(const side of goldRunoffSides(chunk)){
    const mouth=goldRunoffMouth(chunk,side),base=p.length/3,nx=16,nz=12;
    for(let j=0;j<=nz;j++)for(let k=0;k<=nx;k++){
      const x=mouth.x-15+22*k/nx,r=goldRiver(x);
      const zMin=Math.max(r.z-r.width+.12,mouth.z-9),zMax=Math.min(r.z+r.width-.12,mouth.z+9);
      const z=zMin+(zMax-zMin)*j/nz;
      p.push(x,r.y+.095,z);uv.push((x-mouth.x)/10,(z-mouth.z)*side/7);
      if(k&&j){const d=base+j*(nx+1)+k,a=d-nx-2,b=a+1,c=d-1;i.push(a,c,b,b,c,d);}
    }
  }
  return geom(p,i,undefined,uv);
}
const confluenceFragment=`varying vec2 vUv;uniform float time;
void main(){
  vec2 p=vUv;
  float noise=sin(p.x*23.+p.y*15.)*.06+sin(p.y*33.-p.x*12.)*.04;
  // Negative x is downstream on the main river. Radiate from the mouth,
  // then stretch and drift the eddies west as the current carries them away.
  vec2 q=vec2((p.x+.17)*.80,p.y*1.14);
  float d=length(q);
  float fade=1.-smoothstep(.46,1.03,d);
  float rings=smoothstep(.73,.98,sin(d*29.-time*3.7+noise*8.));
  float broken=.45+.55*smoothstep(-.35,.65,sin(p.x*19.+p.y*13.+time*.7));
  float churn=(1.-smoothstep(.02,.43,length(vec2(p.x*1.6,p.y*1.7))))*(.45+.55*sin(p.x*36.+p.y*25.-time*5.)*.5+.27);
  float foam=clamp((rings*broken*.65+churn*.86)*fade,0.,.86);
  gl_FragColor=vec4(mix(vec3(.50,.80,.82),vec3(.95,1.,.98),churn),foam);
}`;
function Confluences({geometry}:{geometry:BufferGeometry}){
  const mat=useMemo(()=>new ShaderMaterial({vertexShader,fragmentShader:confluenceFragment,transparent:true,depthWrite:false,side:DoubleSide,uniforms:{time:{value:0}}}),[]);
  useFrame(({clock})=>{mat.uniforms.time.value=clock.elapsedTime;});
  useEffect(()=>()=>mat.dispose(),[mat]);
  return <mesh geometry={geometry} material={mat} renderOrder={3} raycast={()=>null}/>;
}
// Small irregular snow shelves with an actual open arch, not a rectangular
// blue ribbon pasted onto snow. The stream continues behind the dark lip.
function snowOutlets(chunk:number){
  const snowP:number[]=[],snowI:number[]=[],snowC:number[]=[],darkP:number[]=[],darkI:number[]=[];
  const white=new Color("#edf4fa"),ice=new Color("#8faeba"),shade=new Color("#b8ced9"),color=new Color();
  const N=14;
  for(const side of goldRunoffSides(chunk)){
    const front=goldRunoffVisualPoint(chunk,side,GOLD_SNOW_OUTLET_T),source=goldRunoffVisualPoint(chunk,side,1);
    const dx=source.x-front.x,dz=source.z-front.z,len=Math.hypot(dx,dz),ux=dx/len,uz=dz/len;
    const crossX=uz,crossZ=-ux,seed=chunk*17+side*3;
    const ring=(depth:number,outer:boolean,back=false):V[]=>{
      const t=Math.min(1,GOLD_SNOW_OUTLET_T+(1-GOLD_SNOW_OUTLET_T)*depth/len);
      const q=goldRunoffVisualPoint(chunk,side,t),cx=front.x+ux*depth,cz=front.z+uz*depth;
      const y=q.y;
      return Array.from({length:N+1},(_,j)=>{
        const a=Math.PI*j/N,noise=1+.10*Math.sin(j*2.3+seed)+.035*Math.cos(j*4.7+seed);
        const width=outer?(back?2.2:2.8):.77;
        const cross=Math.cos(a)*width*(outer?noise:1);
        const x=cx+crossX*cross,z=cz+crossZ*cross;
        // Side skirts end on the existing sampled snowy slope.
        const ground=goldSurface(x,z);
        const v=outer?Math.max(ground-.12,y-1.6+(back?2.55:3.65)*Math.sin(a)*noise):y-.32+1.23*Math.sin(a);
        return [x,v,z];
      });
    };
    const addSnow=(points:V[],tint:number)=>{
      const base=snowP.length/3;
      points.forEach((v,j)=>{snowP.push(...v);color.copy(white).lerp(tint===0?ice:shade,tint===0?.22+.18*Math.sin(j*Math.PI/N):.07+.09*Math.sin(j*2.1+seed));snowC.push(color.r,color.g,color.b);});
      return base;
    };
    const stitch=(idx:number[],a:number,b:number)=>{for(let j=0;j<N;j++){idx.push(a+j,b+j,a+j+1,a+j+1,b+j,b+j+1);}};
    const inner=ring(0,false),outer=ring(0,true),middle=ring(len*.53,true),back=ring(len+1.25,true,true);
    const ai=addSnow(inner,0),ao=addSnow(outer,0),am=addSnow(middle,1),ab=addSnow(back,1);
    stitch(snowI,ai,ao);stitch(snowI,ao,am);stitch(snowI,am,ab);
    // Seal the uphill shell into the snowbank without closing the downhill opening.
    const cap=addSnow([[front.x+ux*(len+1.25),goldSurface(front.x+ux*(len+1.25),front.z+uz*(len+1.25))-.09,front.z+uz*(len+1.25)]],1);
    for(let j=0;j<N;j++)snowI.push(ab+j,cap,ab+j+1);
    const innerBack=ring(len+.22,false),da=darkP.length/3;
    inner.forEach(v=>darkP.push(...v));const db=darkP.length/3;innerBack.forEach(v=>darkP.push(...v));
    stitch(darkI,da,db);
    const center=darkP.length/3;darkP.push(front.x+ux*(len+.22),source.y-.25,front.z+uz*(len+.22));
    for(let j=0;j<N;j++)darkI.push(db+j,center,db+j+1);
  }
  return [geom(snowP,snowI,snowC),geom(darkP,darkI)];
}
function Batch({items,rock=false,color}:{items:Item[];rock?:boolean;color:string}){
  const ref=useRef<InstancedMesh>(null);
  useEffect(()=>{const mesh=ref.current;if(!mesh)return;const o=new Object3D();items.forEach((v,i)=>{o.position.set(...v.p);o.scale.set(...v.s);o.rotation.set(0,v.yaw??0,0);o.updateMatrix();mesh.setMatrixAt(i,o.matrix);});mesh.instanceMatrix.needsUpdate=true;mesh.computeBoundingSphere();},[items]);
  useEffect(()=>rock?registerFlightBoxes(items.map(v=>({x:v.p[0],z:v.p[2],yaw:v.yaw,hx:v.s[0]*.7,hz:v.s[2]*.7,low:v.p[1]-v.s[1]*.65,high:v.p[1]+v.s[1]*.8}))):undefined,[items,rock]);
  if(!items.length)return null;
  return <instancedMesh ref={ref} args={[undefined,undefined,items.length]} raycast={()=>null}>{rock?<icosahedronGeometry args={[1,1]}/>:<boxGeometry/>}<meshStandardMaterial color={color} roughness={1} flatShading={rock}/></instancedMesh>;
}
function detail(chunk:number){
  const {east,west}=goldSpan(chunk),trees:TreePlacement[]=[],rocks:Item[]=[],rails:Item[]=[],boards:Item[]=[],f=goldFeature(chunk);
  let seed=chunk*8371+41;const rand=()=>goldRandom(++seed);
  for(let x=east-6;x>west;x-=13){
    const r=goldRiver(x),p=goldPath(x);
    for(let z=r.z-160;z<r.z+185;z+=14){
      const px=x+(rand()-.5)*8,pz=z+(rand()-.5)*9,rr=goldRiver(px),pp=goldPath(px);
      if(nearGoldDen(px,pz,4)||Math.abs(pz-rr.z)<rr.width+6||Math.abs(pz-pp.z)<pp.width+5||Math.abs(px-f.x)<10&&f.falls||rand()<.22)continue;
      const ground=goldSurface(px,pz);
      if(goldSnowCoverage(px,pz,ground)>.34)continue;
      const h=5+rand()*13;
      trees.push({x:px,z:pz,y:ground-.12,kind:rand()<.15?"birch":"fir",height:h,radius:h*.21,variant:rand()*1000,far:true});
    }
    if(x<GOLD_START_X-10&&f.rapids){
      const z=r.z+(rand()-.5)*r.width*1.5,scale=1.8+rand()*3.6;
      rocks.push({p:[x,r.y-.35,z],s:[scale*1.4,scale*.75,scale],yaw:rand()*6.28});
    }
    if(rand()>.38){const z=r.z-r.width-3-rand()*13,y=goldSurface(x,z),s=2+rand()*4;
      const extent=s*1.65;
      if(Math.abs(z-p.z)>p.width+extent+1&&!nearGoldDen(x,z,extent+1))rocks.push({p:[x,y+s*.3,z],s:[s*1.3,s*.75,s],yaw:rand()*6.28});}
  }
  if(f.x>west+18&&f.bridge){
    for(let x=f.x-GOLD_BRIDGE_HALF+.2;x<=f.x+GOLD_BRIDGE_HALF-.2;x+=.42){const p=goldPath(x),y=goldWalkHeight(x,p.z);
      boards.push({p:[x,y+.13,p.z],s:[.40,.15,p.width*2+.5]});
    }
    for(const side of [-1,1])for(let x=f.x-GOLD_BRIDGE_HALF;x<=f.x+GOLD_BRIDGE_HALF;x+=2){
      const p=goldPath(x),y=goldWalkHeight(x,p.z),z=p.z+side*(p.width+.12);
      rails.push({p:[x,y+.58,z],s:[.15,1.15,.15]});
      if(x<f.x+GOLD_BRIDGE_HALF-1){const next=goldPath(x+2);const dz=next.z+side*(next.width+.12)-z;rails.push({p:[x+1,y+1,z+dz/2],s:[Math.hypot(2,dz),.12,.13],yaw:-Math.atan2(dz,2)});}
    }
  }
  if(f.lookout&&f.x>west+18){
    for(let x=f.x-16;x<f.x+16;x+=2){const p=goldPath(x),z=p.z+p.width,y=goldSurface(x,z);
      rails.push({p:[x,y+.62,z],s:[.14,1.25,.14]});
      const np=goldPath(x+2),dz=np.z+np.width-z;
      rails.push({p:[x+1,y+1.08,z+dz/2],s:[Math.hypot(2,dz),.12,.14],yaw:-Math.atan2(dz,2)});
    }
    const p=goldPath(f.x),z=p.z+p.width-.65,y=goldSurface(f.x,z);
    boards.push({p:[f.x,y+.49,z],s:[2.2,.18,.42]},{p:[f.x-.8,y+.22,z],s:[.16,.44,.42]},{p:[f.x+.8,y+.22,z],s:[.16,.44,.42]});
  }
  return {trees,rocks,rails,boards};
}
const landmarkNames=["Prospector's Bend","Copperstone Rapids","Cedar Gulch","Eagle's Rest","Nugget Creek","Timber Ridge","Silver Bluff","Pinewater Crossing","Old Miner's Reach","Boulder Gate"];
function Landmark({chunk}:{chunk:number}){
  const {east,west}=goldSpan(chunk),f=goldFeature(chunk),end=chunk===GOLD_COUNT-1;
  const x=end?west+4:f.x+13,p=goldPath(x),z=p.z+p.width+1.2,y=goldSurface(x,z);
  const name=end?"GOLD RUSH TRAIL — WEST END":landmarkNames[Math.floor(chunk/8)%landmarkNames.length];
  if(x<west||x>east)return null;
  return <group position={[x,y,z]} rotation={[0,Math.PI/2,0]}>
    {[-1,1].map(v=><mesh key={v} position={[v*1.1,.95,0]}><boxGeometry args={[.18,1.9,.18]}/><meshStandardMaterial color="#61442e"/></mesh>)}
    <mesh position={[0,1.83,0]}><boxGeometry args={[2.7,1.12,.18]}/><meshStandardMaterial color="#4a3325"/></mesh>
    {[-1,1].map(v=><group key={v} rotation={[0,v===1?0:Math.PI,0]}>
      <Text position={[0,2.01,.105]} fontSize={.17} maxWidth={2.5} color="#ffdb94" textAlign="center">{name}</Text>
      <Text position={[0,1.63,.11]} fontSize={.12} maxWidth={2.48} color="#eee4cd" textAlign="center">{end?"You made it. Enjoy the view.":"GOLD RUSH TRAIL • "+Math.round((GOLD_START_X-x)/232.294473)+" km"}</Text>
    </group>)}
  </group>;
}
const Segment=memo(function Segment({chunk,near}:{chunk:number;near:boolean}){
  const terrain=useMemo(()=>land(chunk),[chunk]),g=useMemo(()=>strips(chunk),[chunk]),ripples=useMemo(()=>confluenceGeometry(chunk),[chunk]),outlets=useMemo(()=>snowOutlets(chunk),[chunk]),d=useMemo(()=>near?detail(chunk):{trees:[],rocks:[],rails:[],boards:[]},[chunk,near]);
  useEffect(()=>()=>{terrain.dispose();g.forEach(v=>v.dispose());ripples.dispose();outlets.forEach(v=>v.dispose());},[terrain,g,ripples,outlets]);
  const f=goldFeature(chunk);
  return <group><mesh geometry={terrain} raycast={()=>null}><meshStandardMaterial vertexColors roughness={1}/></mesh>
    <mesh geometry={g[0]} raycast={()=>null}><meshStandardMaterial vertexColors side={DoubleSide} roughness={1} polygonOffset polygonOffsetFactor={-2} polygonOffsetUnits={-2}/></mesh>
    <Water geometry={g[1]} rapids={f.rapids?.90:.17}/><Water geometry={g[2]} rapids={1} runoff/>
    <Confluences geometry={ripples}/>
    <mesh geometry={outlets[0]} raycast={()=>null}><meshStandardMaterial vertexColors side={DoubleSide} roughness={.91}/></mesh>
    <mesh geometry={outlets[1]} raycast={()=>null}><meshBasicMaterial color="#14252b" side={DoubleSide}/></mesh>
    {near&&<><TreeScenery trees={d.trees} tileSize={160}/><Batch items={d.rocks} color="#77756a" rock/><Batch items={d.rails} color="#69492f"/><Batch items={d.boards} color="#967046"/>{(chunk%8===0||chunk===GOLD_COUNT-1)&&<Landmark chunk={chunk}/>}</>}
  </group>;
});
const DistantSegment=memo(function DistantSegment({chunk}:{chunk:number}){
  const terrain=useMemo(()=>land(chunk,true),[chunk]);
  const river=useMemo(()=>{
    const {east,west}=goldSpan(chunk),p:number[]=[],i:number[]=[],uv:number[]=[];
    const n=Math.ceil((east-west)/4);
    for(let k=0;k<=n;k++){
      const x=east-(east-west)*k/n,r=goldRiver(x);
      for(const side of [-1,1]){p.push(x,r.y+.03,r.z+side*r.width);uv.push((GOLD_START_X-x)/20,(side+1)/2);}
      if(k){const a=(k-1)*2;i.push(a,a+1,a+2,a+1,a+3,a+2);}
    }
    return geom(p,i,undefined,uv);
  },[chunk]);
  useEffect(()=>()=>{terrain.dispose();river.dispose();},[terrain,river]);
  return <group><mesh geometry={terrain} raycast={()=>null}><meshStandardMaterial vertexColors roughness={1}/></mesh><Water geometry={river} rapids={.3}/></group>;
});
export default function WestGoldTrail(){
  const entry=useGameStore.getState().streetEntry;
  const [plan,setPlan]=useState(()=>{
    const center=Math.floor((GOLD_START_X-(entry?.[0]??0))/GOLD_CHUNK),near=goldTrailNeedsDetail(entry?.[2]??0,false);
    return {center,near,flight:false,full:goldTrailWantedChunks(center,goldTrailFullRadius(near,false),GOLD_COUNT)};
  }),ref=useRef(plan);
  const lastX=useRef<number|null>(null),warmTarget=useRef(-1),warmDone=useRef(false);
  useFrame(({camera})=>{
    const {x,z}=camera.position,flight=useGameStore.getState().mode==="flight";
    const center=Math.floor((GOLD_START_X-x)/GOLD_CHUNK),near=goldTrailNeedsDetail(z,ref.current.near);
    const wanted=goldTrailWantedChunks(center,goldTrailFullRadius(near,flight),GOLD_COUNT);
    const full=stepGoldTrailChunks(ref.current.full,wanted,center,flight);
    if(center!==ref.current.center||near!==ref.current.near||flight!==ref.current.flight||full!==ref.current.full){
      ref.current={center,near,flight,full};setPlan(ref.current);
    }
    // Precompute only the approaching full-detail section. Do not warm the
    // entire 771 km route, and never spend a large synchronous slice here.
    const previous=lastX.current;lastX.current=x;
    if(!flight||!near||previous===null||Math.abs(x-previous)<.02)return;
    const next=center+(x<previous?1:-1)*(goldTrailFullRadius(near,flight)+1);
    if(next!==warmTarget.current){warmTarget.current=next;warmDone.current=false;}
    if(!warmDone.current)warmDone.current=warmGoldTerrain(next);
  });
  const {center,near,full:chunks}=plan;
  const far:number[]=[];
  // Retain the original distant silhouettes and river even when the high
  // detail walking/vegetation meshes are unnecessary at this latitude.
  const farLimit=Math.ceil((GOLD_START_X+6200)/GOLD_CHUNK);
  for(let i=Math.max(0,center-9);i<=Math.min(GOLD_COUNT-1,Math.max(center+9,center<farLimit+6?farLimit-1:0));i++)if(!chunks.includes(i))far.push(i);
  return <group>{chunks.map(i=><Segment key={i} chunk={i} near={near&&Math.abs(i-center)<=2}/>)}{far.map(i=><DistantSegment key={"far-"+i} chunk={i}/>)}</group>;
}
