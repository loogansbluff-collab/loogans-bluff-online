"use client";

import { useEffect,useLayoutEffect,useMemo,useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { Text } from "@react-three/drei";
import { BufferGeometry,Color,DoubleSide,Float32BufferAttribute,IcosahedronGeometry,InstancedMesh,Object3D,ShaderMaterial } from "three";
import { GORGE_LOOKOUT,GORGE_FALL_END,GORGE_RIVER_END,GORGE_RIDGE_POINTS,gorgeX,gorgeZ,gorgeChannel,gorgeHeight,gorgeWaterHeight,gorgeWaterHalfWidth,nearGorgeLookout,nearGorgeChannel,gorgeViewClear } from "@/lib/northGorge";
import { isMainlandExtension,mainlandWoodland,mainlandBlend } from "@/lib/mainlandTerrain";
import TreeScenery,{type TreePlacement} from "./TreeScenery";
import { nearTrail,trail } from "@/lib/riverTrail";
import { riverSamples } from "@/lib/westWorld";
import { useGameStore } from "@/state/gameStore";

function rng(seed:number){return()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);}
const clamp=(v:number)=>Math.max(0,Math.min(1,v));
function terrain(){
  const nx=gorgeX.length;
  const pos:number[]=[],colors:number[]=[],index:number[]=[];
  const green=new Color("#465d3d"),rock=new Color("#575b58"),light=new Color("#83867b"),grass=new Color("#78934c"),shaded=new Color("#50734d"),forest=new Color("#34543a"),distant=new Color("#59786c"),original=new Color("#314a35"),tint=new Color(),border=new Color();
  for(let j=0;j<gorgeZ.length;j++)for(let i=0;i<nx;i++){
    const x=gorgeX[i],z=gorgeZ[j],h=gorgeHeight(x,z);
    const slope=Math.hypot(gorgeHeight(x+.5,z)-gorgeHeight(x-.5,z),gorgeHeight(x,z+.5)-gorgeHeight(x,z-.5));
    const grain=.5+.5*Math.sin(x*.72+z*.93)*Math.cos(x*.28-z*.47);
    tint.copy(green).lerp(rock,clamp(slope*.72+grain*.18)).lerp(light,clamp(slope*.18)*grain);
    tint.multiplyScalar(.87+.21*grain);
    const edge=Math.min(x-gorgeX[0],gorgeX[nx-1]-x,z-gorgeZ[0],gorgeZ[gorgeZ.length-1]-z);
    const patch=.5+.5*Math.sin(x*.019+z*.013+Math.sin(z*.018));
    border.copy(grass).lerp(shaded,patch*.55).lerp(forest,mainlandWoodland(x,z)*.93).lerp(distant,Math.min(.73,Math.max(0,Math.hypot(x,z)-750)/2400)).lerp(original,1-mainlandBlend(x,z));
    tint.lerp(border,1-clamp(edge/16));
    pos.push(x,h-.006,z);colors.push(tint.r,tint.g,tint.b);
    if(i&&j){
      const d=j*nx+i,b=d-nx,a=b-1,c=d-1;
      const replacesMainland=isMainlandExtension((x+gorgeX[i-1])/2,(z+gorgeZ[j-1])/2);
      if(replacesMainland||Math.max(pos[a*3+1],pos[b*3+1],pos[c*3+1])>.015)index.push(a,c,b);
      if(replacesMainland||Math.max(pos[b*3+1],pos[c*3+1],pos[d*3+1])>.015)index.push(b,c,d);
    }
  }
  const g=new BufferGeometry();
  g.setAttribute("position",new Float32BufferAttribute(pos,3));g.setAttribute("color",new Float32BufferAttribute(colors,3));
  g.setIndex(index);g.computeVertexNormals();return g;
}

function valleyTrees(){
  const rand=rng(98157),trees:TreePlacement[]=[];
  // Instanced evergreen stands on the lower valley slopes. Keep the channel,
  // the climb and the open view directly over the waterfall clear.
  for(let s=49;s<GORGE_RIVER_END-10;s+=10){
    for(const side of [-1,1])for(let d=16;d<75;d+=13){
      if(rand()<.29)continue;
      const p=gorgeChannel(s+(rand()-.5)*8,side*(d+(rand()-.5)*6));
      if(nearGorgeChannel(p.x,p.z,5)||nearTrail(p.x,p.z,6)||gorgeViewClear(p.x,p.z,3))continue;
      const h=7+rand()*8;
      trees.push({x:p.x,z:p.z,y:gorgeHeight(p.x,p.z)-.08,height:h,radius:h*.22,kind:"fir",far:s>110,variant:rand()*1000});
    }
  }
  const end=GORGE_RIDGE_POINTS[GORGE_RIDGE_POINTS.length-1];
  // Reserve the next trail corridor, forest the flanks of the unfinished end.
  for(let dz=-95;dz<=38;dz+=8.5)for(let dx=-72;dx<=72;dx+=8.5){
    const x=end.x+dx+(rand()-.5)*4,z=end.z+dz+(rand()-.5)*4;
    if(x<gorgeX[0]+2||x>gorgeX[gorgeX.length-1]-2||z<gorgeZ[0]+2||z>gorgeZ[gorgeZ.length-1]-2)continue;
    if(Math.abs(dx)<8||nearTrail(x,z,5)||nearGorgeChannel(x,z,6)||gorgeViewClear(x,z,4)||rand()<.13)continue;
    const y=gorgeHeight(x,z),h=7+rand()*7;
    if(trees.some(t=>Math.hypot(t.x-x,t.z-z)<4.5))continue;
    trees.push({x,z,y:y-.07,height:h,radius:h*.2,kind:"fir",far:true,variant:rand()*1000});
  }
  return trees;
}

function water(){
  const pos:number[]=[],uv:number[]=[],idx:number[]=[];
  function strip(x:number,z:number,nx:number,nz:number,half:number,y:number,s:number){
    const i=pos.length/3;
    // Multiple columns give the water subtle irregular movement in the shader.
    for(let j=0;j<=8;j++){
      const t=j/8,d=(t*2-1)*half;
      pos.push(x+nx*d,y,z+nz*d);uv.push(t,s);
      if(i>=9&&j){const a=i-9+j-1,b=a+1,c=i+j-1,d=c+1;idx.push(a,c,b,b,c,d);}
    }
  }
  const lower=riverSamples.slice(0,Math.min(28,riverSamples.length));
  let distance=0;
  const lengths=lower.map((p,i)=>{if(i)distance+=Math.hypot(p.x-lower[i-1].x,p.z-lower[i-1].z);return distance;});
  for(let i=lower.length-1;i>=1;i--){
    const p=lower[i],a=lower[i-1],b=lower[Math.min(i+1,lower.length-1)],dx=b.x-a.x,dz=b.z-a.z,len=Math.hypot(dx,dz);
    strip(p.x,p.z,dz/len,-dx/len,p.radius*.95,.05,-lengths[i]);
  }
  const distances=[...Array.from({length:201},(_,i)=>i/200*50),...Array.from({length:Math.ceil((GORGE_RIVER_END-50)/1.5)},(_,i)=>Math.min(GORGE_RIVER_END,50+(i+1)*1.5))];
  for(const s of distances){
    const p=gorgeChannel(s),n=gorgeChannel(s,1);
    strip(p.x,p.z,n.x-p.x,n.z-p.z,gorgeWaterHalfWidth(s),gorgeWaterHeight(s)+.055,s);
  }
  const g=new BufferGeometry();g.setAttribute("position",new Float32BufferAttribute(pos,3));g.setAttribute("uv",new Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();return g;
}

const waterVertex=`
varying vec2 flowUV;
void main(){
  flowUV=uv;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
}`;
const waterFragment=`
uniform float uTime;
varying vec2 flowUV;
float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float noise(vec2 p){
 vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);
}
void main(){
  float x=flowUV.x,s=flowUV.y;
  float falling=smoothstep(30.,32.,s)*(1.-smoothstep(37.,42.,s));
  float current=s-uTime*(4.+falling*8.);
  float ripple=noise(vec2(x*18.,current*.88));
  float streak=noise(vec2(x*45.+.35*sin(s*.6),current*.27));
  float broken=noise(vec2(x*10.,current*2.3));
  float foam=smoothstep(.39,.82,ripple*.52+streak*.32+broken*.16);
  float plunge=(1.-smoothstep(4.,24.,abs(s-39.)));
  float rapids=smoothstep(15.,30.,s)*(1.-smoothstep(65.,115.,s));
  float rocks=smoothstep(.60,.82,noise(vec2(x*13.,s*.4)));
  float white=clamp(foam*(.24+rapids*.51)+falling*.54+plunge*.36+rocks*.12,0.,1.);
  vec3 color=mix(vec3(.095,.29,.36),vec3(.93,.98,.98),white);
  color=mix(color,vec3(.99,1.,1.),falling*streak*.42);
  float alpha=s>=0.?1.:smoothstep(-45.,0.,s)*(.38+.5*white);
  gl_FragColor=vec4(color,alpha);
}`;

type Rock={x:number;z:number;y:number;a:number;b:number;c:number;angle:number;shade:number};
function rocks(){
  const rand=rng(89464),out:Rock[]=[];
  function add(x:number,z:number,a:number,b:number,c:number,y?:number){
    if(gorgeViewClear(x,z,Math.max(a,c))&&b>3.5)return;
    if(nearTrail(x,z,Math.max(a,c)+1.5)||nearGorgeLookout(x,z,Math.max(a,c)+1.5))return;
    if(out.some(p=>Math.hypot(x-p.x,z-p.z)<Math.min(p.a,a)*.53))return;
    out.push({x,z,y:y??gorgeHeight(x,z)+b*.26,a,b,c,angle:rand()*Math.PI,shade:rand()});
  }
  // Interleaving giant irregular boulders on the banks and smaller stones
  // at the water's edge. Keep the walkway and the full lookout unobstructed.
  for(let s=3;s<83;s+=4.5)for(const side of [-1,1]){
    for(let row=0;row<2;row++){
      const d=side*(gorgeWaterHalfWidth(s)+1.1+row*5+rand()*2.2),p=gorgeChannel(s+rand()*1.7,d);
      const a=1.4+rand()*2.8+row,b=1.1+rand()*3.8+row,c=1.5+rand()*2.5;
      add(p.x,p.z,a,b,c);
    }
  }
  for(let i=1;i<36;i+=2){
    const p=riverSamples[i],a=riverSamples[i-1],b=riverSamples[i+1],dx=b.x-a.x,dz=b.z-a.z,l=Math.hypot(dx,dz);
    for(const side of [-1,1]){
      const d=side*(p.radius+rand()*2.6),x=p.x-dz/l*d,z=p.z+dx/l*d;
      const r=1+rand()*2.8;add(x,z,r,.75+rand()*2.8,r*.8);
      if(rand()<.35){const d2=side*(p.radius-1.3-rand());add(p.x-dz/l*d2,p.z+dx/l*d2,.9,1.1,1.25);}
    }
  }
  // Tall rock formations at the head and base, framing the cascade.
  for(const [s,side,a,b,c] of [[27,-9,4.4,5.5,4],[32,9,4.8,6,4],[38,-9,5,6.5,4.5],[48,10,4.3,5,5],[69,-8,5,4.2,5.6]]){
    const p=gorgeChannel(s,side);add(p.x,p.z,a,b,c);
  }
  return out;
}
function BoulderField(){
  const mesh=useRef<InstancedMesh>(null),items=useMemo(rocks,[]);
  const geo=useMemo(()=>{
    const g=new IcosahedronGeometry(1,1),p=g.attributes.position;
    for(let i=0;i<p.count;i++){
      const x=p.getX(i),y=p.getY(i),z=p.getZ(i),f=1+.15*Math.sin(x*19+y*24+z*17);
      p.setXYZ(i,x*f,y*f,z*f);
    }
    g.computeVertexNormals();return g;
  },[]);
  useLayoutEffect(()=>{
    if(!mesh.current)return;
    const o=new Object3D(),color=new Color();
    items.forEach((r,i)=>{
      o.position.set(r.x,r.y,r.z);o.rotation.set(r.shade*.55,r.angle,r.shade*.36);o.scale.set(r.a,r.b,r.c);o.updateMatrix();
      mesh.current!.setMatrixAt(i,o.matrix);
      color.set("#616762").lerp(new Color("#98988a"),r.shade*.75);
      mesh.current!.setColorAt(i,color);
    });mesh.current.instanceMatrix.needsUpdate=true;if(mesh.current.instanceColor)mesh.current.instanceColor.needsUpdate=true;
    mesh.current.computeBoundingSphere();
  },[items]);
  useEffect(()=>()=>geo.dispose(),[geo]);
  return <instancedMesh ref={mesh} args={[geo,undefined,items.length]} raycast={()=>null}><meshStandardMaterial roughness={1} flatShading/></instancedMesh>;
}

// Soft, animated droplets and vapor, in one points draw call.
function WaterMist(){
  const count=76;
  const seeds=useMemo(()=>{const r=rng(1825);return Array.from({length:count},()=>[r(),r(),r(),r(),r()]);},[]);
  const geometry=useMemo(()=>{
    const g=new BufferGeometry();g.setAttribute("position",new Float32BufferAttribute(new Float32Array(count*3),3));
    g.setAttribute("opacity",new Float32BufferAttribute(new Float32Array(count),1));g.setAttribute("size",new Float32BufferAttribute(new Float32Array(count),1));return g;
  },[]);
  useEffect(()=>()=>geometry.dispose(),[geometry]);
  useFrame(({clock})=>{
    const time=clock.elapsedTime,p=geometry.attributes.position,a=geometry.attributes.opacity,size=geometry.attributes.size;
    for(let i=0;i<count;i++){
      const [r,q,d,e,f]=seeds[i],spray=i<24,t=(time*(spray?.75+r*.65:.19+r*.15)+q)%1;
      const source=gorgeChannel(spray?GORGE_FALL_END+1:GORGE_FALL_END+5,(d-.5)*4.2);
      const x=source.x+(e-.5)*t*(spray?12:24)+t*3,z=source.z+(f-.5)*t*(spray?12:25)+t*2;
      const base=gorgeWaterHeight(GORGE_FALL_END);
      const y=base+(spray?1.3+Math.sin(t*Math.PI)*(3+r*4):1.5+t*(10+r*12));
      p.setXYZ(i,x,y,z);a.setX(i,Math.sin(t*Math.PI)*(spray?.52:.19));size.setX(i,spray?.15+r*.3:2+r*3.7+t*2);
    }
    p.needsUpdate=true;a.needsUpdate=true;size.needsUpdate=true;
  });
  return <points geometry={geometry} frustumCulled={false} raycast={()=>null}>
    <shaderMaterial transparent depthWrite={false}
      vertexShader={`attribute float opacity;attribute float size;varying float alpha;void main(){alpha=opacity;vec4 mv=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*mv;gl_PointSize=clamp(size*580./max(1.,-mv.z),1.,100.);}`}
      fragmentShader={`varying float alpha;void main(){float d=length(gl_PointCoord-.5)*2.;float a=(1.-smoothstep(.12,1.,d))*alpha;gl_FragColor=vec4(.89,.95,.96,a);}`}/>
  </points>;
}

function LookoutSign(){
  const pose=useMemo(()=>{
    // On the left verge, about 10 metres before the platform. The face
    // looks back toward arriving walkers; the valley view stays unobstructed.
    let i=trail.length-2;
    while(i>1&&Math.hypot(trail[i].x-GORGE_LOOKOUT.x,trail[i].z-GORGE_LOOKOUT.z)<9.8)i--;
    const p=trail[i],a=trail[i-1],b=trail[i+1],dx=b.x-a.x,dz=b.z-a.z,len=Math.hypot(dx,dz)||1;
    const x=p.x+dz/len*3.45,z=p.z-dx/len*3.45,yaw=Math.atan2(-dx,-dz);
    const y=gorgeHeight(x,z);
    return {x,y,z,yaw};
  },[]);
  return <group position={[pose.x,pose.y,pose.z]} rotation={[0,pose.yaw,0]}>
    {[-1.34,1.34].map(x=><mesh key={x} position={[x,.94,0]}><boxGeometry args={[.15,2.45,.15]}/><meshStandardMaterial color="#67492e" roughness={1}/></mesh>)}
    <mesh position={[0,1.86,.06]}><boxGeometry args={[3.38,1.62,.17]}/><meshStandardMaterial color="#a8814a" roughness={1}/></mesh>
    <mesh position={[0,1.86,.155]}><boxGeometry args={[3.19,1.43,.035]}/><meshStandardMaterial color="#204138" roughness={.94}/></mesh>
    <Text position={[0,2.34,.184]} fontSize={.26} color="#ffd176" textAlign="center" anchorX="center" anchorY="middle">BROKE ASS JUMP</Text>
    <mesh position={[0,2.12,.182]}><boxGeometry args={[2.95,.018,.012]}/><meshStandardMaterial color="#c79a59"/></mesh>
    <Text position={[0,1.74,.184]} fontSize={.176} lineHeight={1.26} color="#fff2d0" textAlign="center" maxWidth={3.0} anchorX="center" anchorY="middle">{"Seriously, the last crypto trader\nwho jumped from here\nnever came back."}</Text>
  </group>;
}

function Lookout(){
  const {x,z,radius,height}=GORGE_LOOKOUT;
  const rail=useMemo(()=>Array.from({length:24},(_,i)=>i*Math.PI*2/24).filter(a=>Math.cos(a-.0)<.60||Math.sin(a)>.22),[]);
  // Opening faces the climbing trail on the northeast side.
  return <group>
    {/* The disk is integrated into RiverTrail's single gravel mesh. */}
    <LookoutSign/>
    {rail.map((a,i)=><group key={i} position={[x+Math.cos(a)*radius,height,z+Math.sin(a)*radius]} rotation={[0,-a,0]}>
      <mesh position={[0,.58,0]}><boxGeometry args={[.15,1.16,.15]}/><meshStandardMaterial color="#60452b"/></mesh>
      <mesh position={[0,1.02,0]}><boxGeometry args={[.14,.12,1.22]}/><meshStandardMaterial color="#60452b"/></mesh>
      <mesh position={[0,.55,0]}><boxGeometry args={[.10,.09,1.22]}/><meshStandardMaterial color="#796043"/></mesh>
    </group>)}
  </group>;
}

// Procedural environmental audio: looped coloured noise through separate
// roar/splash filters, gated by proximity and user gesture. No music or
// network download; fades to silence away from the gorge.
function GorgeAudio(){
  const audio=useRef<{ctx:AudioContext;source:AudioBufferSourceNode;gain:GainNode;splash:GainNode;filter:BiquadFilterNode}|null>(null);
  const last=useRef(0);
  useEffect(()=>{
    function unlock(){
      if(audio.current){if(audio.current.ctx.state==="suspended")void audio.current.ctx.resume().catch(()=>{});return;}
      try{
        const ctx=new AudioContext(),buffer=ctx.createBuffer(1,ctx.sampleRate*4,ctx.sampleRate),data=buffer.getChannelData(0),rand=rng(485),n=data.length;
        let brown=0;
        for(let i=0;i<n;i++){const white=rand()*2-1;brown=.96*brown+.04*white;data[i]=white*.46+brown*1.7;}
        for(let i=0;i<256;i++){const t=i/256;data[i]=data[i]*t+data[n-256+i]*(1-t);}
        const source=ctx.createBufferSource();source.buffer=buffer;source.loop=true;
        const low=ctx.createBiquadFilter();low.type="lowpass";low.frequency.value=720;low.Q.value=.42;
        const filter=ctx.createBiquadFilter();filter.type="bandpass";filter.frequency.value=1800;filter.Q.value=.55;
        const splash=ctx.createGain();splash.gain.value=.3;
        const gain=ctx.createGain();gain.gain.value=0;
        source.connect(low).connect(gain);source.connect(filter).connect(splash).connect(gain);gain.connect(ctx.destination);
        source.start();audio.current={ctx,source,gain,splash,filter};void ctx.resume().catch(()=>{});
      }catch{/* Audio unavailable: scenery remains playable. */}
    }
    window.addEventListener("pointerdown",unlock);window.addEventListener("keydown",unlock);
    return()=>{window.removeEventListener("pointerdown",unlock);window.removeEventListener("keydown",unlock);const a=audio.current;if(a){a.source.stop();void a.ctx.close().catch(()=>{});audio.current=null;}};
  },[]);
  useFrame(({camera,clock})=>{
    const a=audio.current;if(!a||clock.elapsedTime-last.current<.12)return;last.current=clock.elapsedTime;
    const mode=useGameStore.getState().mode,source=gorgeChannel(GORGE_FALL_END),d=Math.hypot(camera.position.x-source.x,camera.position.z-source.z,(camera.position.y+10)*.65);
    const vol=mode==="street"||mode==="flight"?Math.pow(clamp((145-d)/126),1.8)*.56:0;
    const t=a.ctx.currentTime;
    a.gain.gain.setTargetAtTime(vol,t,.20);
    a.splash.gain.setTargetAtTime(.28+.16*Math.sin(clock.elapsedTime*3.1)+.09*Math.sin(clock.elapsedTime*7.7),t,.13);
    a.filter.frequency.setTargetAtTime(1300+530*Math.sin(clock.elapsedTime*1.8)+240*Math.sin(clock.elapsedTime*5.3),t,.13);
  });
  return null;
}

export default function NorthGorge(){
  const land=useMemo(terrain,[]),cascade=useMemo(water,[]),trees=useMemo(valleyTrees,[]),material=useRef<ShaderMaterial>(null);
  useEffect(()=>()=>{land.dispose();cascade.dispose();},[land,cascade]);
  useFrame(({clock})=>{if(material.current)material.current.uniforms.uTime.value=clock.elapsedTime;});
  return <group>
    <mesh geometry={land} raycast={()=>null}><meshStandardMaterial vertexColors roughness={1}/></mesh>
    <mesh geometry={cascade} raycast={()=>null}>
      <shaderMaterial ref={material} vertexShader={waterVertex} fragmentShader={waterFragment} uniforms={{uTime:{value:0}}} side={DoubleSide} transparent depthWrite={false} polygonOffset polygonOffsetFactor={-2}/>
    </mesh>
    <TreeScenery trees={trees} tileSize={128}/><BoulderField/><WaterMist/><Lookout/><GorgeAudio/>
  </group>;
}
