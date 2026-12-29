"use client";
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useFrame } from "@react-three/fiber";
import { AdditiveBlending, BufferGeometry, CanvasTexture, Color, Float32BufferAttribute, Group, InstancedMesh, Object3D, ShaderMaterial, SRGBColorSpace } from "three";
import { ADVENTURE_END_Z, ENCHANTED_GROVE_Z, ENCHANTED_START_Z, GOBLIN_HIDEOUT_Z, WITCH_DEN_Z, forestPropBlocked, onSouthAdventure, southAdventureHeight, forestLandmarkClearance, forestDenTreeClearance, enchantedSign, enchantedSignClearance, nearestSouthRoute, routeAtZ } from "@/lib/southAdventure";
import { useGameStore } from "@/state/gameStore";
import { Html } from "@react-three/drei";
import { chooseForestRecoil, FOREST_BOUNCE_SECONDS, FOREST_READ_SECONDS, dwellerProfiles, forestBumpLine, removeForestDweller, takeForestBump, updateForestDweller, type DwellerId } from "@/lib/forestEncounters";
import ForestGoods from "./ForestGoods";
import WitchRitual from "./WitchRitual";
import DeepForest from "./DeepForest";
import ForestAudio from "./ForestAudio";
import TreeScenery, { type TreePlacement } from "./TreeScenery";

type Height=(x:number,z:number)=>number;
const glowColors=["#59f9dd","#6b94ff","#e18dff","#c8f96c","#ffcb87"];
const random=(n:number)=>{const v=Math.sin(n*127.1+311.7)*43758.5453;return v-Math.floor(v);};
const offset=(z:number,side:number,distance:number)=>{
  const p=routeAtZ(z);return {x:p.x+p.nx*side*distance,z:p.z+p.nz*side*distance,y:p.y};
};

function forestSignTexture(leaving:boolean){
  const canvas=document.createElement("canvas");canvas.width=1024;canvas.height=640;
  const c=canvas.getContext("2d")!;
  const g=c.createLinearGradient(0,0,0,640);g.addColorStop(0,"#132d3b");g.addColorStop(1,"#131321");
  c.fillStyle=g;c.fillRect(0,0,1024,640);
  c.strokeStyle="#80e6cc";c.lineWidth=8;c.strokeRect(22,22,980,596);
  c.strokeStyle="#53768b";c.lineWidth=3;c.strokeRect(39,39,946,562);
  c.textAlign="center";c.textBaseline="middle";
  c.shadowColor="#46cca9";c.shadowBlur=15;c.fillStyle="#e2ffee";
  if(leaving){
    c.font="bold 76px Georgia, serif";c.fillText("YOU’RE NOW",512,112,920);
    c.fillText("LEAVING",512,196,920);c.font="bold 69px Georgia, serif";c.fillText("ENCHANTED FOREST",512,286,920);
  }else{
    c.font="bold 108px Georgia, serif";c.fillText("ENCHANTED",512,166,920);c.fillText("FOREST",512,281,920);
  }
  c.shadowBlur=0;c.strokeStyle="#76b0a8";c.beginPath();c.moveTo(120,367);c.lineTo(904,367);c.stroke();
  c.fillStyle="#ffe1a3";c.font="bold 62px Georgia, serif";
  if(leaving){c.fillText("Be thankful you weren’t",512,448,910);c.fillText("kidnapped by a goblin.",512,527,910);}
  else{c.fillText("Enter with spell",512,448,910);c.fillText("protection only.",512,527,910);}
  const t=new CanvasTexture(canvas);t.colorSpace=SRGBColorSpace;t.anisotropy=4;return t;
}

function Entrance({terrainHeight}:{terrainHeight:Height}){
  const [texture,exitTexture]=useMemo(()=>[forestSignTexture(false),forestSignTexture(true)],[]);
  useEffect(()=>()=>{texture.dispose();exitTexture.dispose();},[texture,exitTexture]);
  const sign=enchantedSign;
  const portal=routeAtZ(ENCHANTED_START_Z+3.8);
  const yaw=sign.yaw,archYaw=Math.atan2(-portal.nz,portal.nx);
  return <>
    <group position={[sign.x,terrainHeight(sign.x,sign.z),sign.z]} rotation={[0,yaw,0]}>
      {[-1.64,1.64].map(x=><mesh key={x} position={[x,1.25,0]}><cylinderGeometry args={[.12,.2,2.5,7]}/><meshStandardMaterial color="#30282a" roughness={1}/></mesh>)}
      <mesh position={[0,2.08,0]}><boxGeometry args={[3.75,2.34,.22]}/><meshStandardMaterial color="#292331"/></mesh>
      <mesh position={[0,2.08,.125]}><planeGeometry args={[3.65,2.28]}/><meshBasicMaterial map={texture} toneMapped={false}/></mesh>
      <mesh position={[0,2.08,-.125]} rotation={[0,Math.PI,0]}><planeGeometry args={[3.65,2.28]}/><meshBasicMaterial map={exitTexture} toneMapped={false}/></mesh>
      {[-1.72,1.72].map(x=><mesh key={x} position={[x,3.32,0]}><octahedronGeometry args={[.19]}/><meshBasicMaterial color="#87ffe0" toneMapped={false}/></mesh>)}
    </group>
    <group position={[portal.x,portal.y,portal.z]} rotation={[0,archYaw,0]}>
      {[-1,1].map(side=><group key={side} position={[side*(portal.width+1.25),0,0]}>
        <mesh position={[0,2.25,0]} rotation={[0,0,-side*.12]}><cylinderGeometry args={[.26,.63,5.1,7]}/><meshStandardMaterial color="#253138" roughness={1}/></mesh>
        <mesh position={[0,2.5,.33]}><boxGeometry args={[.16,1.5,.07]}/><meshBasicMaterial color="#48e7cc" toneMapped={false}/></mesh>
        <mesh position={[0,5.1,0]}><octahedronGeometry args={[.38]}/><meshBasicMaterial color="#a8ffee" toneMapped={false}/></mesh>
      </group>)}
      <mesh position={[0,2.8,0]} rotation={[0,0,0]}><torusGeometry args={[portal.width+1.25,.16,6,34,Math.PI]}/><meshStandardMaterial color="#243538" roughness={.95}/></mesh>
      <mesh position={[0,2.8,.03]}><torusGeometry args={[portal.width+1.25,.043,5,34,Math.PI]}/><meshBasicMaterial color="#67f7d7" toneMapped={false}/></mesh>
    </group>
  </>;
}

function ancientTrees(terrainHeight:Height){
  const trees:TreePlacement[]=[];let n=401;
  const rand=()=>random(++n);
  const plant=(x:number,z:number,near:boolean)=>{
    const hit=nearestSouthRoute(x,z,28);
    const radius=near?2.6+rand()*1.6:2.8+rand()*2.6;
    if(hit&&hit.distance<hit.width+Math.max(2.9,radius*.85))return;
    if(enchantedSignClearance(x,z,radius)||forestLandmarkClearance(x,z,radius*.65)||forestDenTreeClearance(x,z,radius*.65))return;
    if(trees.some(t=>Math.hypot(t.x-x,t.z-z)<3.8))return;
    const y=terrainHeight(x,z);
    trees.push({x,y,z,radius,height:near?15+rand()*9:13+rand()*13,kind:rand()<.78?"fir":"oak",far:!near,variant:rand()*1000});
  };
  for(let z=ENCHANTED_START_Z+1;z<ADVENTURE_END_Z+4;z+=4.7){
    const p=routeAtZ(z);
    for(const side of [-1,1]){
      const q=offset(z,side,p.width+4.1+rand()*1.9);plant(q.x,q.z,true);
    }
  }
  for(let z=ENCHANTED_START_Z+3;z<=ADVENTURE_END_Z+24;z+=7.8)for(let x=-174;x<=-77;x+=7.7){
    if(rand()<.2)continue;plant(x+(rand()-.5)*3.8,z+(rand()-.5)*4,false);
  }
  // Layered, densely spaced dark firs beyond the final gate. Near rows
  // silhouette against the sky; distant geometry is the cheaper fir LOD.
  for(let z=ADVENTURE_END_Z+9;z<ADVENTURE_END_Z+435;z+=12.5){
    const spread=Math.min(255,85+(z-ADVENTURE_END_Z)*.9);
    for(let x=-125-spread;x<-125+spread;x+=12){
      if(rand()<.13)continue;
      const px=x+(rand()-.5)*7,pz=z+(rand()-.5)*6;
      trees.push({x:px,y:terrainHeight(px,pz),z:pz,radius:4.4+rand()*4.6,height:18+rand()*15,kind:"fir",far:true,variant:rand()*1000});
    }
  }
  return trees;
}

type MagicProp={x:number;y:number;z:number;scale:number;hue:number;angle:number};
function magicProps(terrainHeight:Height){
  const mushrooms:MagicProp[]=[],crystals:MagicProp[]=[];
  for(let z=ENCHANTED_START_Z+3,i=0;z<ADVENTURE_END_Z-2;z+=3.5,i++){
    const p=routeAtZ(z);
    for(const side of [-1,1]){
      const q=offset(z,side,p.width+.6+random(i*71+side)*1.7);
      for(let j=0;j<3;j++){
        const x=q.x+(random(i*113+j*5+side)-.5)*.5,pz=q.z+(random(i*71+j*13+side)-.5)*.68;
        mushrooms.push({x,y:terrainHeight(x,pz),z:pz,scale:.55+random(i*77+j+side)*.95,hue:(i+j+5+side)%glowColors.length,angle:random(i*13+j)*6.28});
      }
      if(i%3===0){const r=offset(z+1.5,side,p.width+2.2);
        crystals.push({x:r.x,y:terrainHeight(r.x,r.z),z:r.z,scale:.65+random(i+42)*.9,hue:(i+side+5)%glowColors.length,angle:random(i*17+side)*6.28});}
    }
  }
  return {mushrooms,crystals};
}

function MagicPlants({mushrooms,crystals}:{mushrooms:MagicProp[];crystals:MagicProp[]}){
  const stems=useRef<InstancedMesh>(null),caps=useRef<InstancedMesh>(null),gems=useRef<InstancedMesh>(null),rings=useRef<InstancedMesh>(null);
  useLayoutEffect(()=>{
    const o=new Object3D();
    function set(mesh:InstancedMesh,i:number,p:MagicProp,y:number,sx:number,sy:number,sz:number,tilt=0){
      o.position.set(p.x,p.y+y*p.scale,p.z);o.rotation.set(0,p.angle,tilt);o.scale.set(sx*p.scale,sy*p.scale,sz*p.scale);o.updateMatrix();mesh.setMatrixAt(i,o.matrix);
    }
    if(stems.current&&caps.current&&rings.current){
      mushrooms.forEach((p,i)=>{
        set(stems.current!,i,p,.22,.085,.44,.085);
        set(caps.current!,i,p,.48,.37,.16,.37);
        caps.current!.setColorAt(i,new Color(glowColors[p.hue]));
        set(rings.current!,i,p,.43,.30,.035,.30);rings.current!.setColorAt(i,new Color(glowColors[(p.hue+1)%glowColors.length]));
      });
    }
    if(gems.current)crystals.forEach((p,i)=>{set(gems.current!,i,p,.56,.23,.78,.24,(i%3-1)*.22);gems.current!.setColorAt(i,new Color(glowColors[p.hue]));});
    for(const ref of [stems,caps,gems,rings]){const m=ref.current;if(!m)continue;m.instanceMatrix.needsUpdate=true;if(m.instanceColor)m.instanceColor.needsUpdate=true;m.computeBoundingSphere();}
  },[mushrooms,crystals]);
  return <>
    <instancedMesh ref={stems} args={[undefined,undefined,mushrooms.length]} raycast={()=>null}><cylinderGeometry args={[.75,1,1,6]}/><meshStandardMaterial color="#797b78" roughness={.9}/></instancedMesh>
    <instancedMesh ref={caps} args={[undefined,undefined,mushrooms.length]} raycast={()=>null}><sphereGeometry args={[1,10,6]}/><meshBasicMaterial toneMapped={false}/></instancedMesh>
    <instancedMesh ref={rings} args={[undefined,undefined,mushrooms.length]} raycast={()=>null}><sphereGeometry args={[1,10,6]}/><meshBasicMaterial toneMapped={false}/></instancedMesh>
    <instancedMesh ref={gems} args={[undefined,undefined,crystals.length]} raycast={()=>null}><octahedronGeometry args={[1]}/><meshBasicMaterial toneMapped={false}/></instancedMesh>
  </>;
}

// One draw call, local space drift and individual non-strobing twinkle.
function Fireflies({plants,terrainHeight}:{plants:MagicProp[];terrainHeight:Height}){
  const material=useRef<ShaderMaterial>(null);
  const geometry=useMemo(()=>{
    const pos:number[]=[],hue:number[]=[],seed:number[]=[],sizes:number[]=[];
    for(let i=0;i<980;i++){
      const z=ENCHANTED_START_Z+random(i*23+231)*(ADVENTURE_END_Z-ENCHANTED_START_Z+6);
      const p=routeAtZ(z),side=i%2===0?1:-1,dist=1.1+random(i*41+50)*18;
      const x=p.x+p.nx*side*dist,pz=p.z+p.nz*side*dist;
      const y=terrainHeight(x,pz)+.5+random(i*53+3)*10;
      pos.push(x,y,pz);const c=new Color(glowColors[i%glowColors.length]);hue.push(c.r,c.g,c.b);
      seed.push(random(i*77+50)*6.28);sizes.push(.10+random(i*109+47)*.17);
    }
    // A soft glow clusters around the emissive mushrooms.
    plants.forEach((p,i)=>{if(i%2)return;pos.push(p.x,p.y+.46*p.scale,p.z);const c=new Color(glowColors[p.hue]);hue.push(c.r,c.g,c.b);seed.push(random(i*211)*6.28);sizes.push(.3*p.scale);});
    const g=new BufferGeometry();g.setAttribute("position",new Float32BufferAttribute(pos,3));g.setAttribute("aHue",new Float32BufferAttribute(hue,3));g.setAttribute("aSeed",new Float32BufferAttribute(seed,1));g.setAttribute("aSize",new Float32BufferAttribute(sizes,1));return g;
  },[plants,terrainHeight]);
  useEffect(()=>()=>geometry.dispose(),[geometry]);
  const uniforms=useMemo(()=>({uTime:{value:0}}),[]);
  useFrame(({clock})=>{if(material.current)material.current.uniforms.uTime.value=clock.elapsedTime;});
  return <points geometry={geometry} frustumCulled={false} raycast={()=>null}>
    <shaderMaterial ref={material} uniforms={uniforms} transparent depthWrite={false} blending={AdditiveBlending} toneMapped={false}
      vertexShader={`uniform float uTime; attribute vec3 aHue; attribute float aSeed; attribute float aSize; varying vec3 vHue; varying float vPulse; varying float vDepth;
      void main(){vec3 p=position;float t=uTime*.42+aSeed;p+=vec3(sin(t)*.38,cos(t*.7)*.28,sin(t*.83)*.30);vec4 mv=modelViewMatrix*vec4(p,1.);vDepth=-mv.z;vHue=aHue;vPulse=.45+.55*pow(.5+.5*sin(uTime*.8+aSeed),2.);gl_Position=projectionMatrix*mv;gl_PointSize=clamp(aSize*580./max(1.,vDepth),2.,56.);}`}
      fragmentShader={`varying vec3 vHue;varying float vPulse;varying float vDepth;
      void main(){float r=length(gl_PointCoord-.5)*2.;float halo=exp(-r*r*5.)*(1.-smoothstep(.76,1.,r));float core=exp(-r*r*34.);float fade=1.-smoothstep(24.,68.,vDepth);gl_FragColor=vec4(mix(vHue,vec3(1.),core*.55),(halo*.50+core*.8)*vPulse*fade);}`}/>
  </points>;
}

function ForestDweller({index,elf=false,at}:{index:DwellerId;elf?:boolean;at?:number}){
  const profile=dwellerProfiles[index],troll=index===4;
  const root=useRef<Group>(null),left=useRef<Group>(null),right=useRef<Group>(null),lArm=useRef<Group>(null),rArm=useRef<Group>(null);
  const phase=useRef(0),head=useRef<Group>(null),patrol=useRef(index*2.3),offset=useRef({x:0,z:0});
  const reaction=useRef<{elapsed:number;x:number;z:number;dx:number;dz:number;playerX:number;playerZ:number}|null>(null);
  const [dialogue,setDialogue]=useState("");
  const carriedGoods=useGameStore(s=>s.forestGoods.length);
  const skin=elf?"#c5b893":troll?"#849481":index===0?"#8e9b70":index===3?"#7f9861":"#a98372",coat=elf?"#275f72":troll?"#525d3b":index===0?"#564a6e":index===3?"#765d3f":"#6e4638",hair=elf?"#d6d5bb":index===0?"#b6b8aa":"#553a2c";
  const start=at??(elf?704:ENCHANTED_GROVE_Z+(index===0?-6:-18));
  useEffect(()=>()=>removeForestDweller(index),[index]);
  useFrame(({camera},rawDt)=>{
    if(!root.current)return;
    const dt=Math.min(.07,rawDt),now=performance.now()/1000,active=useGameStore.getState().mode==="street";
    const impact=takeForestBump(index);
    if(impact&&active){
      const {x,z}=root.current.position,d=chooseForestRecoil(x,z,impact.playerX,impact.playerZ);
      reaction.current={elapsed:0,x,z,dx:d.x,dz:d.z,...impact};
      const state=useGameStore.getState(),stolen=profile.steals?state.stealForestGood():null;
      setDialogue(forestBumpLine(index,state.testCharacter,stolen));
    }
    let r=reaction.current,t=patrol.current;
    if(!r&&active){patrol.current+=dt*.63;t=patrol.current;}
    const p=routeAtZ(start+Math.sin(t)*5),side=Math.sin(t*.74+index)*Math.min(1.15,p.width-.7);
    const next=routeAtZ(start+Math.sin(t+.025)*5),sideNext=Math.sin((t+.025)*.74+index)*Math.min(1.15,next.width-.7);
    let bx=p.x+p.nx*side,bz=p.z+p.nz*side;
    if(forestPropBlocked(bx,bz)){bx=p.x-p.nx*1.15;bz=p.z-p.nz*1.15;}
    let x=bx,z=bz,yaw=Math.atan2(next.x+next.nx*sideNext-bx,next.z+next.nz*sideNext-bz),hop=0,swing=0;
    if(r){
      r.elapsed+=dt;
      const q=Math.min(1,r.elapsed/FOREST_BOUNCE_SECONDS),ease=1-(1-q)*(1-q);
      x=r.x+r.dx*ease;z=r.z+r.dz*ease;hop=Math.sin(Math.PI*q)*.27;
      yaw=Math.atan2(camera.position.x-x,camera.position.z-z);
      if(r.elapsed>=FOREST_BOUNCE_SECONDS+FOREST_READ_SECONDS||!active){offset.current={x:x-bx,z:z-bz};reaction.current=null;setDialogue("");}
    }else{
      const f=Math.max(0,1-dt*1.7);offset.current.x*=f;offset.current.z*=f;
      const ox=bx+offset.current.x,oz=bz+offset.current.z;
      if(onSouthAdventure(ox,oz)&&!forestPropBlocked(ox,oz)){x=ox;z=oz;}
      else{offset.current={x:0,z:0};}
      phase.current+=dt*10;swing=Math.sin(phase.current)*.65;hop=Math.abs(Math.sin(phase.current))*.055;
    }
    root.current.position.set(x,southAdventureHeight(x,z)+hop,z);
    root.current.rotation.y+=Math.atan2(Math.sin(yaw-root.current.rotation.y),Math.cos(yaw-root.current.rotation.y))*Math.min(1,dt*(r?12:7));
    updateForestDweller(index,x,z,active,camera.position.x,camera.position.z,now,!!reaction.current);
    if(head.current){
      const distance=Math.hypot(camera.position.x-x,camera.position.z-z),relative=Math.atan2(camera.position.x-x,camera.position.z-z)-root.current.rotation.y;
      const look=distance<8?Math.max(-.95,Math.min(.95,Math.atan2(Math.sin(relative),Math.cos(relative)))):0;
      head.current.rotation.y+=(look-head.current.rotation.y)*Math.min(1,dt*5);
    }
    const armLift=r&&r.elapsed<.48?-1.05*Math.sin(Math.PI*Math.min(1,r.elapsed/.48)):0;
    if(left.current)left.current.rotation.x=swing;if(right.current)right.current.rotation.x=-swing;
    if(lArm.current)lArm.current.rotation.x=-swing*.75+armLift;if(rArm.current)rArm.current.rotation.x=swing*.75+armLift;
  });
  return <group ref={root} scale={elf?[.85,1.19,.85]:troll?[1.4,1.16,1.4]:index===3?[1.14,.91,1.14]:[1.12,.78,1.12]}>
    {dialogue&&<Html center position={[0,troll?2.05:2.2,0]} zIndexRange={[46,0]} style={{pointerEvents:"none"}}>
      <div role="status" aria-live="polite" style={{width:"min(250px,70vw)",padding:"9px 12px",borderRadius:10,border:"2px solid #6d956d",background:"#192b22f2",color:"#f2eed5",fontSize:14,fontWeight:600,lineHeight:1.35,textAlign:"center",boxShadow:"0 3px 10px #0007",pointerEvents:"none"}}><div style={{fontSize:11,color:"#b5df9d",marginBottom:3}}>{profile.name}</div>{dialogue}{profile.steals&&<div style={{fontSize:11,color:"#b5df9d",marginTop:5}}>Goblin goods carried: {carriedGoods}</div>}</div>
    </Html>}
    <mesh position={[0,.91,0]}><capsuleGeometry args={[.29,.39,4,9]}/><meshStandardMaterial color={coat} emissive={coat} emissiveIntensity={.16} roughness={.95}/></mesh>
    <mesh position={[0,.75,.25]}><boxGeometry args={[.54,.105,.095]}/><meshStandardMaterial color="#29262a"/></mesh>
    <mesh position={[0,.75,.315]}><boxGeometry args={[.135,.12,.04]}/><meshBasicMaterial color="#c7ae73"/></mesh>
    <group ref={head} position={[0,1.37,0]}><group position={[0,-1.37,0]}>
    <mesh position={[0,1.39,.02]}><sphereGeometry args={[.235,12,9]}/><meshStandardMaterial color={skin} emissive={skin} emissiveIntensity={.22}/></mesh>
    <mesh position={[0,1.33,.235]} scale={[.66,.83,1.2]}><sphereGeometry args={[.105,10,7]}/><meshStandardMaterial color={skin} emissive={skin} emissiveIntensity={.22}/></mesh>
    {[-1,1].map(side=><group key={side}>
      <mesh position={[side*.24,1.42,.01]} rotation={[0,0,-side*.65]}><coneGeometry args={[.10,elf?.36:.22,7]}/><meshStandardMaterial color={skin} emissive={skin} emissiveIntensity={.22}/></mesh>
      <mesh position={[side*.084,1.45,.219]}><sphereGeometry args={[.047,8,6]}/><meshBasicMaterial color={elf?"#a7fff6":"#e4e8a2"}/></mesh>
      <mesh position={[side*.084,1.45,.255]}><sphereGeometry args={[.022,6,5]}/><meshBasicMaterial color="#18212b"/></mesh>
      <mesh position={[side*.09,1.515,.207]} rotation={[0,0,side*.36]}><boxGeometry args={[.13,.042,.048]}/><meshStandardMaterial color={hair} emissive={hair} emissiveIntensity={.1}/></mesh>
    </group>)}
    {!elf&&<mesh position={[0,1.18,.185]} rotation={[0,0,Math.PI]} scale={[1,.9,.65]}><coneGeometry args={[.23,.46,9]}/><meshStandardMaterial color={hair} emissive={hair} emissiveIntensity={.1} roughness={1}/></mesh>}
    <mesh position={[0,1.59,0]}><coneGeometry args={[.31,elf?.53:.32,9]}/><meshStandardMaterial color={coat} emissive={coat} emissiveIntensity={.16}/></mesh>
    <mesh position={[0,1.54,0]}><cylinderGeometry args={[.26,.31,.08,10]}/><meshStandardMaterial color="#31323e"/></mesh>
    </group></group>
    {[-1,1].map(side=><group key={side} ref={side<0?left:right} position={[side*.145,.57,0]}>
      <mesh position={[0,-.22,0]}><capsuleGeometry args={[.106,.27,3,7]}/><meshStandardMaterial color="#34323c"/></mesh><mesh position={[0,-.50,.07]}><boxGeometry args={[.24,.15,.36]}/><meshStandardMaterial color="#302b2b"/></mesh>
    </group>)}
    {[-1,1].map(side=><group key={side} ref={side<0?lArm:rArm} position={[side*.29,1.13,0]} rotation={[0,0,side*.18]}>
      <mesh position={[0,-.19,0]}><capsuleGeometry args={[.10,.25,3,7]}/><meshStandardMaterial color={coat} emissive={coat} emissiveIntensity={.16}/></mesh>
      <mesh position={[0,-.39,0]}><sphereGeometry args={[.10,8,7]}/><meshStandardMaterial color={skin} emissive={skin} emissiveIntensity={.22}/></mesh>
    </group>)}
  </group>;
}

function MoonstoneGrove({terrainHeight}:{terrainHeight:Height}){
  const p=routeAtZ(ENCHANTED_GROVE_Z),crystal=offset(p.z,1,p.width+2.2),y=terrainHeight(crystal.x,crystal.z);
  const core=useRef<Group>(null),flames=useRef<(Group|null)[]>([]);
  useFrame(({clock})=>{if(core.current){core.current.rotation.y=clock.elapsedTime*.32;core.current.position.y=2.75+Math.sin(clock.elapsedTime*.8)*.18;}
    const t=clock.elapsedTime;
    flames.current.forEach((f,i)=>{if(!f)return;const flicker=.82+.14*Math.sin(t*8.3+i*2.1)+.08*Math.sin(t*13.7+i*.87);f.scale.set(1/flicker**.35,flicker,1/flicker**.35);f.rotation.z=.09*Math.sin(t*5.1+i);});
  });
  return <>
    <group position={[p.x,p.y+.06,p.z]} rotation={[-Math.PI/2,0,0]}>
      {[2.2,3.3,4.2].map((r,i)=><mesh key={r}><torusGeometry args={[r,.025,4,64]}/><meshBasicMaterial color={glowColors[i]} toneMapped={false}/></mesh>)}
      {Array.from({length:12},(_,i)=>{const a=i*Math.PI/6;return <mesh key={i} position={[Math.cos(a)*3.75,Math.sin(a)*3.75,0]} rotation={[0,0,a]}><boxGeometry args={[.45,.065,.03]}/><meshBasicMaterial color="#7cf9dc" toneMapped={false}/></mesh>;})}
    </group>
    {/* Short candles outside the outer rune circle: visible flames, no
        collision or glare, leaving the route around the witch open. */}
    {Array.from({length:8},(_,i)=>{
      const a=(i+.5)*Math.PI/4,x=p.x+Math.cos(a)*4.42,z=p.z+Math.sin(a)*4.42,h=.25+(i%3)*.055;
      return <group key={i} position={[x,southAdventureHeight(x,z)+.025,z]}>
        <mesh position={[0,.035,0]}><cylinderGeometry args={[.15,.18,.07,10]}/><meshStandardMaterial color="#3d343d" roughness={.85}/></mesh>
        <mesh position={[0,h/2+.07,0]}><cylinderGeometry args={[.085,.10,h,10]}/><meshStandardMaterial color="#cdbfaa" emissive="#a66e39" emissiveIntensity={.12} roughness={.76}/></mesh>
        <mesh position={[0,h+.08,0]}><cylinderGeometry args={[.012,.014,.045,6]}/><meshBasicMaterial color="#35242b"/></mesh>
        <group ref={f=>{flames.current[i]=f;}} position={[0,h+.12,0]}>
          <mesh position={[0,.065,0]} scale={[.068,.113,.068]}><sphereGeometry args={[1,8,8]}/><meshBasicMaterial color="#f9a947" toneMapped={false}/></mesh>
          <mesh position={[0,.036,0]} scale={[.035,.064,.035]}><sphereGeometry args={[1,8,8]}/><meshBasicMaterial color="#fff3bf" toneMapped={false}/></mesh>
        </group>
      </group>;
    })}
    <group position={[crystal.x,y,crystal.z]}>
      <mesh position={[0,.29,0]}><cylinderGeometry args={[.98,1.23,.58,9]}/><meshStandardMaterial color="#39434a" roughness={.85}/></mesh>
      <mesh position={[0,.65,0]}><torusGeometry args={[.76,.055,6,28]}/><meshBasicMaterial color="#7dfbd5"/></mesh>
      <group ref={core} position={[0,2.75,0]}>
        <mesh scale={[.86,1.4,.86]}><octahedronGeometry args={[1]}/><meshBasicMaterial color="#72e9da" toneMapped={false}/></mesh>
        <mesh scale={[.29,.58,.29]}><octahedronGeometry args={[1]}/><meshBasicMaterial color="#eeffda" toneMapped={false}/></mesh>
      </group>
    </group>
  </>;
}

export default function EnchantedForest({terrainHeight}:{terrainHeight:Height}){
  const treePlacements=useMemo(()=>ancientTrees(terrainHeight),[terrainHeight]);
  const {mushrooms,crystals}=useMemo(()=>magicProps(terrainHeight),[terrainHeight]);
  const magic=useRef<Group>(null),lamps=useRef<Group>(null);
  const entrance=routeAtZ(ENCHANTED_START_Z+6),grove=routeAtZ(ENCHANTED_GROVE_Z);
  useFrame(({camera})=>{
    const local=Math.abs(camera.position.x+125)<85&&camera.position.z>ENCHANTED_START_Z-55&&camera.position.z<ADVENTURE_END_Z+70;
    if(magic.current)magic.current.visible=local;
    if(lamps.current)lamps.current.visible=local&&useGameStore.getState().mode==="street";
  });
  return <group>
    <TreeScenery trees={treePlacements} tileSize={48}/>
    <Entrance terrainHeight={terrainHeight}/>
    <group ref={magic} visible={false}>
      <MagicPlants mushrooms={mushrooms} crystals={crystals}/>
      <Fireflies plants={mushrooms} terrainHeight={terrainHeight}/>
      <MoonstoneGrove terrainHeight={terrainHeight}/>
      <WitchRitual/>
      <DeepForest/>
      <ForestAudio/>
      <ForestGoods/>
      <ForestDweller index={3} at={GOBLIN_HIDEOUT_Z+8}/><ForestDweller index={4} at={WITCH_DEN_Z-10}/>
      <ForestDweller index={0}/><ForestDweller index={1}/><ForestDweller index={2} elf/>
      <group ref={lamps} visible={false}>
        <pointLight position={[entrance.x,entrance.y+2.1,entrance.z]} color="#56edc8" intensity={15} distance={15} decay={2}/>
        <pointLight position={[grove.x,grove.y+3,grove.z]} color="#a58afa" intensity={23} distance={17} decay={2}/>
      </group>
    </group>
  </group>;
}
