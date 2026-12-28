"use client";
import { useEffect,useMemo,useRef,useState } from "react";
import { useFrame,useThree } from "@react-three/fiber";
import { Group,SpotLight,Vector3,BufferGeometry,Float32BufferAttribute,DoubleSide } from "three";
import { Text } from "@react-three/drei";
import { useGameStore } from "@/state/gameStore";
import { goldDen,goldSection,goldSurface,GOLD_START_X,GOLD_END_X,GOLD_COUNT,type GoldDen } from "@/lib/westGoldTrail";
import { WEST_HIGHWAY_START_X,WEST_ROADBLOCK_X,WEST_ROADBLOCK_D,westRoadPose,westGroundHeight,westHighwayWater } from "@/lib/westHighway";
import { trail } from "@/lib/riverTrail";
import { gorgeHeight } from "@/lib/northGorge";
import { routeAtZ,southLandHeight,southAdventureHeight } from "@/lib/southAdventure";
import { wildlifeTraits,roadsideKinds,toolCanHit,type WildlifeKind,type EncounterPhase } from "@/lib/wildlife";

type Motion={speed:number;time:number;alert:boolean};
function Animal({kind,motion,pup=false}:{kind:WildlifeKind;motion:React.RefObject<Motion>;pup?:boolean}){
 const t=wildlifeTraits[kind],legs=useRef<(Group|null)[]>([]),body=useRef<Group>(null),tail=useRef<Group>(null);
 const bear=kind==="bear",rabbit=kind==="rabbit",moose=kind==="moose",hoof=moose||kind==="deer"||kind==="goat";
 const h=hoof?.87:bear?.55:rabbit?.27:.52, length=hoof?1.25:bear?1.35:rabbit?.8:1.18;
 const material=(color:string)=><meshStandardMaterial color={color} flatShading roughness={1}/>;
 useFrame(()=>{
  const {time,speed,alert}=motion.current,gait=Math.min(1,speed/2);
  for(let i=0;i<4;i++)if(legs.current[i])legs.current[i]!.rotation.x=Math.sin(time*(rabbit?14:8)+(i===0||i===3?0:Math.PI))*.58*gait;
  if(body.current){body.current.position.y=Math.abs(Math.sin(time*8))*gait*(rabbit?.18:.04);body.current.rotation.x=alert?-.05:Math.sin(time*8)*gait*.035;}
  if(tail.current)tail.current.rotation.x=Math.sin(time*4)*.18;
 });
 return <group scale={t.size*(pup?.46:1)}>
  <group ref={body}>
   <mesh position={[0,h+.23,0]} scale={[bear?.53:hoof?.35:.30,.38,length/2]}><sphereGeometry args={[1,9,6]}/>{material(t.color)}</mesh>
   <mesh position={[0,h+.33,-length*.36]} rotation={[hoof?.58:.12,0,0]} scale={[hoof?.25:.33,hoof?.53:.35,.32]}><sphereGeometry args={[1,8,5]}/>{material(t.color)}</mesh>
   <group position={[0,h+(hoof?.76:.40),-length*.54]}>
    <mesh scale={[bear?.34:.23,bear?.32:.23,.36]}><sphereGeometry args={[1,9,6]}/>{material(t.color)}</mesh>
    <mesh position={[0,-.06,-.27]} scale={[bear?.22:.15,.14,.28]}><sphereGeometry args={[1,8,5]}/>{material(t.shade)}</mesh>
    <mesh position={[0,-.02,-.49]} scale={[.105,.075,.055]}><sphereGeometry args={[1,7,5]}/>{material("#1c1c1c")}</mesh>
    {[-1,1].map(side=><group key={side} position={[side*.19,.04,-.14]}>
      <mesh position={[0,.20,.19]} rotation={[0,0,-side*.19]} scale={[bear?.115:.09,rabbit?.38:bear?.12:.20,.085]}><sphereGeometry args={[1,7,5]}/>{material(t.shade)}</mesh>
      <mesh position={[side*.022,0,-.025]}><sphereGeometry args={[.038,7,5]}/><meshStandardMaterial color="#d9b15a" emissive="#a77b24" emissiveIntensity={.18}/></mesh>
      {hoof&&kind!=="goat"&&<group position={[side*.05,.28,.13]} rotation={[0,0,-side*.35]}>
        <mesh position={[0,.26,0]}><cylinderGeometry args={[.022,.048,.58,5]}/>{material(moose?"#b9a17d":"#e2cbb1")}</mesh>
        {[.14,.32].map((y,i)=><mesh key={y} position={[side*.08,y,.05]} rotation={[.35,0,-side*.9]}><cylinderGeometry args={[.015,.037,moose?.36:.24,5]}/>{material("#ddc7a1")}</mesh>)}
        {moose&&<mesh position={[side*.13,.47,.03]} scale={[.21,.27,.04]}><sphereGeometry args={[1,7,5]}/>{material("#c3ad8b")}</mesh>}
      </group>}
      {kind==="goat"&&<mesh position={[side*.05,.23,.18]} rotation={[.4,0,side*.18]}><coneGeometry args={[.07,.38,6]}/>{material("#5f594c")}</mesh>}
    </group>)}
   </group>
   {[-1,1].flatMap((side,i)=>[-1,1].map((end,j)=><group key={i*2+j} ref={g=>{legs.current[i*2+j]=g;}} position={[side*(bear?.32:.23),h,end*length*.34]}>
    <mesh position={[0,-h*.43,0]}><cylinderGeometry args={[bear?.15:.09,bear?.12:.06,h,6]}/>{material(t.shade)}</mesh>
    <mesh position={[0,-h+.035,-.035]} scale={[bear?.145:.095,.075,.15]}><sphereGeometry args={[1,7,5]}/>{material(t.shade)}</mesh>
   </group>))}
   <group ref={tail} position={[0,h+.26,length*.51]} rotation={[bear||rabbit?0:-.9,0,0]}>
    <mesh position={[0,0,bear||rabbit?.10:.30]} scale={[rabbit?.15:.10,.10,bear||rabbit?.12:.39]}><sphereGeometry args={[1,7,5]}/>{material(rabbit?"#dfd9ce":t.shade)}</mesh>
   </group>
  </group>
 </group>;
}
function Branch({den}:{den:GoldDen}){
 const geometry=useMemo(()=>{
  const pos:number[]=[],idx:number[]=[];
  for(let i=0;i<den.points.length-1;i++){
   const a=den.points[i],b=den.points[i+1],dx=b.x-a.x,dz=b.z-a.z,l=Math.hypot(dx,dz),n=Math.ceil(l);
   for(let k=0;k<=n;k++){
    const x=a.x+dx*k/n,z=a.z+dz*k/n;
    for(const side of [-1,1]){const px=x-dz/l*1.48*side,pz=z+dx/l*1.48*side;pos.push(px,goldSurface(px,pz)+.15,pz);}
    if(k){const q=pos.length/3-4;idx.push(q,q+2,q+1,q+1,q+2,q+3);}
   }
  }
  const g=new BufferGeometry();g.setAttribute("position",new Float32BufferAttribute(pos,3));g.setIndex(idx);g.computeVertexNormals();return g;
 },[den]);
 useEffect(()=>()=>geometry.dispose(),[geometry]);
 return <mesh geometry={geometry}><meshStandardMaterial color="#a38a61" side={DoubleSide} roughness={1}/></mesh>;
}
function DenSign({den}:{den:GoldDen}){
 const p=den.points[0],q=den.points[1],dx=q.x-p.x,dz=q.z-p.z,l=Math.hypot(dx,dz);
 const x=p.x-dz/l*2.5,z=p.z+dx/l*2.5+1.5;
 const title=den.kind==="bear"?"BEAR CAVE":"WOLF DEN";
 return <group position={[x,goldSurface(x,z),z]} rotation={[0,Math.PI/2,0]}>
   <mesh position={[0,.92,0]}><cylinderGeometry args={[.11,.15,1.84,7]}/><meshStandardMaterial color="#634731"/></mesh>
   <mesh position={[0,1.72,0]}><boxGeometry args={[2.85,.83,.15]}/><meshStandardMaterial color="#705037"/></mesh>
   <Text position={[0,1.83,.086]} fontSize={.25} color="#fff2c3" anchorX="center" anchorY="middle">{title}</Text>
   <Text position={[0,1.5,.086]} fontSize={.18} color="#fff2c3" anchorX="center">FOLLOW SIDE TRAIL</Text>
   <Text position={[0,1.83,-.086]} rotation={[0,Math.PI,0]} fontSize={.25} color="#fff2c3" anchorX="center" anchorY="middle">{title}</Text>
   <Text position={[0,1.5,-.086]} rotation={[0,Math.PI,0]} fontSize={.18} color="#fff2c3" anchorX="center">FOLLOW SIDE TRAIL</Text>
 </group>;
}
function Cave({den,cleared}:{den:GoldDen;cleared:boolean}){
 return <group position={[den.x,den.y,den.z]}>
  {[-1,1].flatMap(side=>[-2,0,2,4].map((z,i)=><mesh key={side+":"+z} position={[side*(2.85+.12*Math.sin(i)),1.65,z]} rotation={[.2*i,side*.4,.13*side]} scale={[1.15,2.5,1.55]}><dodecahedronGeometry args={[1,0]}/><meshStandardMaterial color={i%2?"#5f5b53":"#4d4a43"} flatShading/></mesh>))}
  {[-2,0,2,4].map((z,i)=><mesh key={z} position={[0,3.65,z]} rotation={[0,i*.6,.12]} scale={[3.75,1.05,1.6]}><dodecahedronGeometry args={[1,0]}/><meshStandardMaterial color="#545149" flatShading/></mesh>)}
  <mesh position={[0,1.6,5]} scale={[3.8,2.5,1.3]}><dodecahedronGeometry args={[1,0]}/><meshStandardMaterial color="#403f39" flatShading/></mesh>
  <mesh position={[0,.10,3.2]}><boxGeometry args={[1.25,.2,.85]}/><meshStandardMaterial color={cleared?"#c4a459":"#694b2b"}/></mesh>
  <mesh position={[0,.30,3.2]}><boxGeometry args={[1.1,.33,.70]}/><meshStandardMaterial color="#6d4a26"/></mesh>
  <mesh position={[0,.48,3.2]}><boxGeometry args={[1.18,.12,.77]}/><meshStandardMaterial color={cleared?"#d4ba67":"#8c653f"}/></mesh>
 </group>;
}
type Danger={id:string;kind:"bear"|"wolf";x:number;z:number;y:number;den?:GoldDen;original?:boolean;routeX:number;routeZ:number};
function Predator({site,onDamage,onClear,cleared}:{site:Danger;onDamage:(n:number)=>void;onClear:(id:string)=>void;cleared:boolean}){
 const root=useRef<Group>(null),motion=useRef<Motion>({speed:0,time:0,alert:false}),{camera}=useThree();
 const state=useRef({hp:wildlifeTraits[site.kind].hp,phase:"idle" as EncounterPhase,t:0,x:site.x,z:site.z});
 const fwd=useMemo(()=>new Vector3(),[]);
 const t=wildlifeTraits[site.kind];
 useEffect(()=>{
  const hit=()=>{
   const s=state.current;if(useGameStore.getState().mode!=="street"||cleared||s.phase==="retreat"||s.phase==="idle")return;
   camera.getWorldDirection(fwd);
   const y=site.den?goldSurface(s.x,s.z):site.original?gorgeHeight(s.x,s.z):Math.max(southLandHeight(s.x,s.z),southAdventureHeight(s.x,s.z));
   if(!toolCanHit(s.x-camera.position.x,y+.8-camera.position.y,s.z-camera.position.z,fwd.x,fwd.y,fwd.z))return;
   s.hp--;s.t=0;
   if(s.hp<=0){s.phase="retreat";onClear(site.id);}else{s.phase="recover";}
  };
  window.addEventListener("loogans-tool-impact",hit);return()=>window.removeEventListener("loogans-tool-impact",hit);
 },[camera,cleared,fwd,onClear,site]);
 useFrame((_,delta)=>{
  const g=root.current;if(!g)return;const s=state.current,dt=Math.min(.1,delta),px=camera.position.x,pz=camera.position.z;
  const mode=useGameStore.getState().mode,dist=Math.hypot(px-s.x,pz-s.z),homeDist=Math.hypot(px-site.x,pz-site.z),walk=mode==="street";
  if(cleared&&s.phase!=="retreat"){g.visible=false;return;}
  g.visible=homeDist<100&&(!cleared||s.t<3);
  if(!g.visible)return;
  s.t+=dt;motion.current.time+=dt;motion.current.speed=0;motion.current.alert=walk&&s.phase!=="idle";
  if(!walk){if(s.phase!=="retreat"){s.x=site.x;s.z=site.z;s.phase="idle";s.t=0;}}
  else if(s.phase!=="retreat"){
   if(homeDist>42){s.x=site.x;s.z=site.z;s.phase="idle";s.t=0;}
   else if(s.phase==="idle"&&dist<10){s.phase="warning";s.t=0;}
   else if(s.phase==="warning"&&s.t>1.2){s.phase="charge";s.t=0;}
   else if(s.phase==="recover"&&s.t>1.15){s.phase="warning";s.t=0;}
   else if(s.phase==="charge"&&dist<1.65&&Math.abs(camera.position.y-(site.den?goldSurface(s.x,s.z):site.original?gorgeHeight(s.x,s.z):Math.max(southLandHeight(s.x,s.z),southAdventureHeight(s.x,s.z)))-1)<1.8){onDamage(t.damage);s.phase="recover";s.t=0;}
  }
  let dx=px-s.x,dz=pz-s.z;
  if(s.phase==="retreat"){dx=site.x-s.x;dz=site.z+10-s.z;}
  if((s.phase==="charge"&&walk)||s.phase==="retreat"){
   const length=Math.hypot(dx,dz);if(length>.25){const step=Math.min(length,t.speed*dt);s.x+=dx/length*step;s.z+=dz/length*step;motion.current.speed=t.speed;}
  }
  const y=site.den?goldSurface(s.x,s.z):site.original?gorgeHeight(s.x,s.z):Math.max(southLandHeight(s.x,s.z),southAdventureHeight(s.x,s.z));
  g.position.set(s.x,y,s.z);g.rotation.y=Math.atan2(-dx,-dz);
 });
 return <group ref={root} position={[site.x,site.y,site.z]}><Animal kind={site.kind} motion={motion}/></group>;
}
function StormDen({site}:{site:Danger}){
 return <group position={[site.x,site.y,site.z+2.8]}>
 {[-1,1].map(side=><mesh key={side} position={[side*1.25,.75,0]} scale={[.85,1.35,1.4]}><dodecahedronGeometry args={[1,0]}/><meshStandardMaterial color="#57534b" flatShading/></mesh>)}
 <mesh position={[0,1.9,.28]} scale={[2,.65,1.45]}><dodecahedronGeometry args={[1,0]}/><meshStandardMaterial color="#4e4a43" flatShading/></mesh>
 </group>;
}
function Pups({site}:{site:Danger}){
 const motion=useRef<Motion>({speed:0,time:0,alert:false});
 return <group position={[site.x+1.3,site.y,site.z+1.8]}><Animal kind="wolf" pup motion={motion}/><group position={[-2.2,0,.45]} rotation={[0,1,0]}><Animal kind="wolf" pup motion={motion}/></group></group>;
}
function RoadAnimal({id,kind}:{id:number;kind:WildlifeKind}){
 const root=useRef<Group>(null),motion=useRef<Motion>({speed:0,time:0,alert:false}),phase=useRef(0),cross=useRef(false),side=id%2===0?1:-1;
 const d=id*232.294473+85,base=westRoadPose(d),nx=-base.tz,nz=base.tx;
 useFrame(({camera},delta)=>{
  const g=root.current;if(!g)return;const dt=Math.min(.12,delta),dist=Math.hypot(camera.position.x-base.x,camera.position.z-base.z);
  g.visible=dist<165;if(!g.visible){phase.current=0;cross.current=false;return;}
  const mode=useGameStore.getState().mode;
  if(!cross.current&&(mode==="street"||mode==="drive")&&dist<85){cross.current=true;phase.current=0;}
  phase.current+=dt;
  const u=cross.current?Math.min(1,phase.current/4):0;
  const offset=side*(19-38*u)+Math.sin(phase.current*.7)*1.5;
  const along=Math.sin(phase.current*.85)*5;
  const x=base.x+nx*offset+base.tx*along,z=base.z+nz*offset+base.tz*along;
  if(westHighwayWater(x,z)){g.visible=false;return;}
  g.position.set(x,westGroundHeight(x,z),z);g.rotation.y=Math.atan2(nx*side,nz*side);
  motion.current={time:phase.current,speed:cross.current&&u<1?wildlifeTraits[kind].speed:1,alert:false};
 });
 return <group ref={root} visible={false}><Animal kind={kind} motion={motion}/></group>;
}
export default function Wildlife(){
 const {camera,gl,scene}=useThree(),[region,setRegion]=useState({gold:-999,road:-999,south:false,approach:false}),last=useRef(region);
 const [cleared,setCleared]=useState<Set<string>>(()=>new Set()),health=useRef(100);
 const lamp=useRef<SpotLight>(null),lampOn=useRef(false),hud=useRef<HTMLDivElement|null>(null),notice=useRef(""),until=useRef(0),target=useMemo(()=>new Vector3(),[]),[flash,setFlash]=useState(false);
 const clear=useMemo(()=>(id:string)=>{setCleared(old=>new Set([...old,id]));notice.current=id.startsWith("gold-")?"Animal driven off • Cave reward reserved for future prize tiers":"Animal driven off";until.current=performance.now()+6500;},[]);
 const damage=useMemo(()=>(n:number)=>{health.current=Math.max(0,health.current-n);notice.current="Wildlife attack";until.current=performance.now()+2000;if(health.current===0){health.current=100;notice.current="Recovered at the hospital";until.current=performance.now()+6000;window.dispatchEvent(new Event("loogans-wildlife-respawn"));}},[]);
 useEffect(()=>{
  const el=document.createElement("div");el.setAttribute("role","status");el.style.cssText="position:absolute;top:17%;left:50%;transform:translateX(-50%);padding:7px 13px;background:#17252bdb;color:white;border-radius:7px;font:bold 13px Arial;pointer-events:none;z-index:20;text-align:center;display:none";gl.domElement.parentElement?.appendChild(el);hud.current=el;
  const key=(e:KeyboardEvent)=>{if(e.code!=="KeyL"||e.repeat||e.ctrlKey||e.altKey||e.metaKey||useGameStore.getState().mode!=="street")return;if(e.target instanceof HTMLElement&&e.target.closest("input,textarea,select,[contenteditable]"))return;lampOn.current=!lampOn.current;setFlash(lampOn.current);};
  window.addEventListener("keydown",key);return()=>{el.remove();window.removeEventListener("keydown",key);};
 },[gl]);
 useEffect(()=>{const l=lamp.current;if(!l)return;scene.add(l.target);return()=>{scene.remove(l.target);};},[scene]);
 useFrame(()=>{
  const {x,z}=camera.position,mode=useGameStore.getState().mode;
  const gold=x<=GOLD_START_X&&x>=GOLD_END_X&&z < -650?goldSection(x):-999;
  const road=x<WEST_HIGHWAY_START_X&&x>WEST_ROADBLOCK_X&&z>-330&&z<150?Math.floor((WEST_HIGHWAY_START_X-x)/232.294473):-999;
  const south=z>475&&z<700&&x>-220&&x<-45;
  const approach=x>-500&&x<-45&&z<-232&&z>-480;
  if(gold!==last.current.gold||road!==last.current.road||south!==last.current.south||approach!==last.current.approach){last.current={gold,road,south,approach};setRegion(last.current);}
  const walking=mode==="street",l=lamp.current;
  if(l){l.visible=walking&&lampOn.current;camera.getWorldDirection(target);l.position.copy(camera.position);l.target.position.copy(camera.position).addScaledVector(target,22);l.target.updateMatrixWorld();}
  const active=walking&&(gold!==-999||south||approach),message=performance.now()<until.current?notice.current:"";
  if(hud.current){const txt=(active?"Health "+health.current+"%  •  Lamp "+(lampOn.current?"ON":"OFF")+" (L)":"")+(message?"  "+message:"");if(hud.current.textContent!==txt)hud.current.textContent=txt;hud.current.style.display=walking&&(active||message)?"block":"none";}
 });
 const dens=useMemo(()=>{const list:GoldDen[]=[];for(let i=Math.max(0,region.gold-2);i<=Math.min(GOLD_COUNT-1,region.gold+2);i++){const den=goldDen(i);if(den)list.push(den);}return list;},[region.gold]);
 const sites=useMemo(()=>{const items:Danger[]=dens.map(den=>({id:den.id,kind:den.kind,x:den.x,z:den.z-3.5,y:den.y,routeX:den.points[0].x,routeZ:den.points[0].z,den}));
 if(region.approach){for(const [z,kind] of [[-277,"wolf"],[-403,"bear"]] as const){
   const p=trail.reduce((a,b)=>Math.abs(a.z-z)<Math.abs(b.z-z)?a:b);
   const x=p.x+2.7;
   items.push({id:"approach-"+z,kind,x,z:p.z,y:gorgeHeight(x,p.z),routeX:p.x,routeZ:p.z,original:true});
 }}
 if(region.south){for(const [z,kind] of [[524,"wolf"],[611,"bear"]] as const){let p=routeAtZ(z);items.push({id:"storm-"+z,kind,x:p.x+p.nx*2.6,z:p.z+p.nz*2.6,y:southLandHeight(p.x+p.nx*2.6,p.z+p.nz*2.6),routeX:p.x,routeZ:p.z});}}
 return items;},[dens,region.south,region.approach]);
 const roadside=useMemo(()=>Array.from({length:3},(_,i)=>region.road+i-1).filter(id=>id>=0&&id*232.294473+85<WEST_ROADBLOCK_D),[region.road]);
 return <group><spotLight ref={lamp} visible={flash} intensity={105} distance={42} angle={.36} penumbra={.7} decay={1.5}/>
 {dens.map(den=><group key={den.id}><Branch den={den}/><DenSign den={den}/><Cave den={den} cleared={cleared.has(den.id)}/></group>)}
 {sites.map(site=><group key={site.id}>{!site.den&&!site.original&&<StormDen site={site}/>}<Predator site={site} onDamage={damage} onClear={clear} cleared={cleared.has(site.id)}/>{site.kind==="wolf"&&!site.original&&<Pups site={site}/>}</group>)}
 {roadside.map(id=><RoadAnimal key={id} id={id} kind={roadsideKinds[id%roadsideKinds.length]}/>)}
 </group>;
}
