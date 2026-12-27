"use client";
import { useEffect,useMemo,useRef,useState } from "react";
import { Text } from "@react-three/drei";
import { registerFlightBoxes } from "@/lib/flightSceneObstacles";
import { useFrame } from "@react-three/fiber";
import { BufferGeometry,Color,Float32BufferAttribute,InstancedMesh,Object3D,ShaderMaterial,DoubleSide } from "three";
import TreeScenery,{type TreePlacement} from "./TreeScenery";
import { useGameStore } from "@/state/gameStore";
import { GOLD_START_X,GOLD_NORTH,GOLD_SOUTH,GOLD_CHUNK,GOLD_COUNT,GOLD_STEP,goldSpan,goldPath,goldRiver,goldFeature,goldRandom,goldRawHeight,goldSurface,goldWalkHeight,goldOnBridge } from "@/lib/westGoldTrail";
type V=[number,number,number];
type Item={p:V,s:V,yaw?:number};
function geom(p:number[],i:number[],c?:number[],uv?:number[]){
  const g=new BufferGeometry();g.setAttribute("position",new Float32BufferAttribute(p,3));g.setIndex(i);
  if(c)g.setAttribute("color",new Float32BufferAttribute(c,3));
  if(uv)g.setAttribute("uv",new Float32BufferAttribute(uv,2));
  g.computeVertexNormals();g.computeBoundingSphere();return g;
}
// Mesh and ground collision use exactly the same sampled triangles.
function land(chunk:number){
  const {east,west}=goldSpan(chunk),nx=Math.ceil((east-west)/GOLD_STEP),nz=(GOLD_SOUTH-GOLD_NORTH)/GOLD_STEP,p:number[]=[],i:number[]=[],c:number[]=[];
  const grass=new Color("#527448"),pine=new Color("#354e37"),rock=new Color("#706d60"),gravel=new Color("#8b7d5d"),col=new Color();
  for(let j=0;j<=nz;j++)for(let k=0;k<=nx;k++){
    const x=east-(east-west)*k/nx,z=GOLD_NORTH+j*GOLD_STEP,y=goldRawHeight(x,z),r=goldRiver(x),a=Math.abs(z-r.z);
    const patch=.5+.5*Math.sin(x*.019+z*.036),cliff=Math.max(0,Math.min(1,(y-r.y-16)/45));
    col.copy(grass).lerp(pine,patch*.62).lerp(rock,cliff*.83).lerp(gravel,Math.max(0,1-Math.abs(a-r.width)/13)*.8);
    p.push(x,y,z);c.push(col.r,col.g,col.b);
    if(k&&j){const d=j*(nx+1)+k,a=d-nx-2,b=a+1,h=d-1;i.push(a,b,h,b,d,h);}
  }
  return geom(p,i,c);
}
function strips(chunk:number){
  const {east,west}=goldSpan(chunk),path:number[]=[],pi:number[]=[],pc:number[]=[],water:number[]=[],wi:number[]=[],uv:number[]=[],stream:number[]=[],si:number[]=[],su:number[]=[];
  const n=Math.ceil((east-west)/1.6),dirt=new Color("#b39f77"),wood=new Color("#82613e"),col=new Color();
  for(let k=0;k<=n;k++){
    const x=east-(east-west)*k/n,p=goldPath(x),bridge=goldOnBridge(x);
    for(const side of [-1,1]){
      const z=p.z+p.width*side,y=bridge?goldWalkHeight(x,p.z):goldSurface(x,z);
      path.push(x,y+.13,z);col.copy(bridge?wood:dirt).multiplyScalar(bridge?(Math.floor(x*2)%2===0?.87:1.12):.94+.1*goldRandom(k+chunk*19));pc.push(col.r,col.g,col.b);
    }
    if(k){const a=(k-1)*2;pi.push(a,a+2,a+1,a+1,a+2,a+3);}
  }
  const start=Math.min(east,GOLD_START_X-85),wn=Math.max(0,Math.ceil((start-west)/3));
  for(let k=0;k<=wn&&start>west;k++){
    const x=start-(start-west)*k/Math.max(1,wn),r=goldRiver(x);
    for(const side of [-1,1]){water.push(x,r.y+.03,r.z+side*r.width);uv.push((GOLD_START_X-x)/20,(side+1)/2);}
    if(k){const a=(k-1)*2;wi.push(a,a+1,a+2,a+1,a+3,a+2);}
  }
  const f=goldFeature(chunk),r=goldRiver(f.x),p=goldPath(f.x);
  // Descending feeder creek under the footbridge and a separate cliff cascade.
  if(f.x>west+18&&(f.bridge||f.falls)){
    const sides=[...(f.bridge?[1]:[]),...(f.falls?[-1]:[])];
    for(const side of sides){
      const base=stream.length/3,reach=side===1?p.z-r.z+30:r.width+90;
      for(let k=0;k<=48;k++){
        const d=r.width+(reach-r.width)*k/48,z=r.z+side*d,w=side===1?2.4:3.2+Math.sin(k*.8);
        const x=f.x+Math.sin(k*.2)*2.4*(side===1?0:1);
        for(const v of [-1,1]){
          const px=x+w*v;
          const y=side===1?Math.min(goldSurface(px,z)+.05,goldSurface(f.x,z)+.4):Math.max(r.y+.12,goldSurface(px,z)+.17);
          stream.push(px,y,z);su.push(k*.12,(v+1)/2);
        }
        if(k){const a=base+(k-1)*2;si.push(a,a+2,a+1,a+1,a+2,a+3);}
      }
    }
  }
  return [geom(path,pi,pc),geom(water,wi,undefined,uv),geom(stream,si,undefined,su)];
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
function Water({geometry,rapids}:{geometry:BufferGeometry;rapids:number}){
  const mat=useMemo(()=>new ShaderMaterial({vertexShader,fragmentShader,side:DoubleSide,uniforms:{time:{value:0},rapids:{value:rapids}}}),[rapids]);
  useFrame(({clock})=>{mat.uniforms.time.value=clock.elapsedTime;});
  useEffect(()=>()=>mat.dispose(),[mat]);
  return <mesh geometry={geometry} material={mat} raycast={()=>null}/>;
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
      if(Math.abs(pz-rr.z)<rr.width+6||Math.abs(pz-pp.z)<pp.width+5||Math.abs(px-f.x)<10&&f.falls||rand()<.22)continue;
      const h=5+rand()*13;
      trees.push({x:px,z:pz,y:goldSurface(px,pz)-.12,kind:rand()<.15?"birch":"fir",height:h,radius:h*.21,variant:rand()*1000,far:true});
    }
    if(x<GOLD_START_X-90&&f.rapids){
      const z=r.z+(rand()-.5)*r.width*1.5,scale=1.8+rand()*3.6;
      rocks.push({p:[x,r.y-.35,z],s:[scale*1.4,scale*.75,scale],yaw:rand()*6.28});
    }
    if(rand()>.38){const z=r.z-r.width-3-rand()*13,y=goldSurface(x,z),s=2+rand()*4;
      rocks.push({p:[x,y+s*.3,z],s:[s*1.3,s*.75,s],yaw:rand()*6.28});}
    if(Math.abs(x-f.x)<22&&f.lookout){const z=p.z-p.width,y=goldSurface(x,z);rails.push({p:[x,y+.5,z],s:[.16,1,.16]});}
  }
  if(f.x>west+18&&f.bridge){
    for(let x=f.x-10.8;x<=f.x+10.8;x+=.42){const p=goldPath(x),y=goldWalkHeight(x,p.z);
      boards.push({p:[x,y+.13,p.z],s:[.40,.15,p.width*2+.5]});
    }
    for(const side of [-1,1])for(let x=f.x-10;x<=f.x+10;x+=2){
      const p=goldPath(x),y=goldWalkHeight(x,p.z),z=p.z+side*(p.width+.12);
      rails.push({p:[x,y+.58,z],s:[.15,1.15,.15]});
      if(x<f.x+9){const next=goldPath(x+2);const dz=next.z+side*(next.width+.12)-z;rails.push({p:[x+1,y+1,z+dz/2],s:[Math.hypot(2,dz),.12,.13],yaw:-Math.atan2(dz,2)});}
    }
  }
  if(f.lookout&&f.x>west+18){
    for(let x=f.x-16;x<f.x+16;x+=2){const p=goldPath(x),z=p.z-p.width,y=goldSurface(x,z);
      rails.push({p:[x,y+.62,z],s:[.14,1.25,.14]});
      const np=goldPath(x+2),dz=np.z-np.width-z;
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
function Segment({chunk,near}:{chunk:number;near:boolean}){
  const terrain=useMemo(()=>land(chunk),[chunk]),g=useMemo(()=>strips(chunk),[chunk]),d=useMemo(()=>near?detail(chunk):{trees:[],rocks:[],rails:[],boards:[]},[chunk,near]);
  useEffect(()=>()=>{terrain.dispose();g.forEach(v=>v.dispose());},[terrain,g]);
  const f=goldFeature(chunk);
  return <group><mesh geometry={terrain} raycast={()=>null}><meshStandardMaterial vertexColors roughness={1}/></mesh>
    <mesh geometry={g[0]} raycast={()=>null}><meshStandardMaterial vertexColors side={DoubleSide} roughness={1} polygonOffset polygonOffsetFactor={-1}/></mesh>
    <Water geometry={g[1]} rapids={f.rapids?.90:.17}/><Water geometry={g[2]} rapids={1}/>
    {near&&<><TreeScenery trees={d.trees} tileSize={160}/><Batch items={d.rocks} color="#77756a" rock/><Batch items={d.rails} color="#69492f"/><Batch items={d.boards} color="#967046"/>{(chunk%8===0||chunk===GOLD_COUNT-1)&&<Landmark chunk={chunk}/>}</>}
  </group>;
}
export default function WestGoldTrail(){
  const initial=useGameStore.getState().streetEntry?.[0]??0;
  const [center,setCenter]=useState(()=>Math.floor((GOLD_START_X-initial)/GOLD_CHUNK)),ref=useRef(center);
  useFrame(({camera})=>{const n=Math.floor((GOLD_START_X-camera.position.x)/GOLD_CHUNK);if(n!==ref.current){ref.current=n;setCenter(n);}});
  const chunks:number[]=[];for(let i=Math.max(0,center-4);i<=Math.min(GOLD_COUNT-1,center+4);i++)chunks.push(i);
  return <group>{chunks.map(i=><Segment key={i} chunk={i} near={Math.abs(i-center)<=2}/>)}</group>;
}
