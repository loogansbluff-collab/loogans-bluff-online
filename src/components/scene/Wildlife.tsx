"use client";
import { memo,useEffect,useMemo,useRef,useState } from "react";
import { useFrame,useThree } from "@react-three/fiber";
import { Group,SpotLight,Vector3 } from "three";
import { Text } from "@react-three/drei";
import { useGameStore } from "@/state/gameStore";
import { goldTrailLiveWildlife } from "@/lib/goldTrailRenderPolicy";
import { goldDen,goldSection,goldSurface,goldWalkHeight,goldCavePatrol,goldDenTrailField,goldPath,goldSpan,goldFootDry,inGoldTerrain,GOLD_START_X,GOLD_END_X,GOLD_NORTH,GOLD_COUNT,type GoldDen } from "@/lib/westGoldTrail";
import { WEST_HIGHWAY_START_X,WEST_ROADBLOCK_X,WEST_ROADBLOCK_D,westRoadPose,westGroundHeight,westHighwayWater } from "@/lib/westHighway";
import { trail } from "@/lib/riverTrail";
import { gorgeHeight } from "@/lib/northGorge";
import { routeAtZ,southLandHeight,southAdventureHeight } from "@/lib/southAdventure";
import { wildlifeTraits,roadsideKinds,toolCanHit,WILDLIFE_COMBAT_ENABLED,wildlifeRoute,wildlifePatrol,peacefulSpeed,type WildlifeKind,type EncounterPhase,type WildlifeRoute } from "@/lib/wildlife";

import MooseModel from "./MooseModel";
import GoldCaveCollectible from "./GoldCaveCollectible";
import { beginWildlifeContact,impactWildlifeContact,endWildlifeContact,wildlifeCanBump,queueWildlifeBodyImpact,contactPose,CONTACT_IMPACT,CONTACT_END,wildlifeContactProfile,pupShouldHide,pupCanEmerge,setWildlifeBody,removeWildlifeBody,wildlifeBodyTouches,wildlifeBodyAllowsPose,type Point2 } from "@/lib/wildlifeContact";

type Motion={speed:number;time:number;alert:boolean;bumpLower?:number;bumpLunge?:number};
function Animal(props:{kind:WildlifeKind;motion:React.RefObject<Motion>;pup?:boolean}){
 return props.kind==="moose"?<MooseModel motion={props.motion} pup={props.pup}/>:<GenericAnimal {...props}/>;
}
function GenericAnimal({kind,motion,pup=false}:{kind:WildlifeKind;motion:React.RefObject<Motion>;pup?:boolean}){
 const t=wildlifeTraits[kind],legs=useRef<(Group|null)[]>([]),model=useRef<Group>(null),body=useRef<Group>(null),tail=useRef<Group>(null),head=useRef<Group>(null);
 const bear=kind==="bear",wolf=kind==="wolf",rabbit=kind==="rabbit",hoof=kind==="deer"||kind==="elk"||kind==="goat";
 const h=hoof?.87:bear?.55:rabbit?.27:.52, length=hoof?1.25:bear?1.35:rabbit?.8:1.18;
 const material=(color:string)=><meshStandardMaterial color={color} flatShading roughness={1}/>;
 useFrame(()=>{
  if(!model.current||model.current.parent?.visible===false)return;
  const {time,speed,alert,bumpLower=0,bumpLunge=0}=motion.current,gait=Math.min(1,speed/2);
  for(let i=0;i<4;i++)if(legs.current[i])legs.current[i]!.rotation.x=Math.sin(time*(rabbit?14:8)+(i===0||i===3?0:Math.PI))*.58*gait;
  if(body.current){body.current.position.y=Math.abs(Math.sin(time*8))*gait*(rabbit?.18:.04);body.current.position.z=-.38*bumpLunge;body.current.rotation.x=(alert?-.05:Math.sin(time*8)*gait*.035)-.10*bumpLower;}
  if(head.current)head.current.rotation.x=-.43*bumpLower;
  if(tail.current)tail.current.rotation.x=Math.sin(time*4)*.18;
 });
 return <group ref={model} scale={t.size*(pup?.46:1)}>
  <group ref={body}>
   <mesh position={[0,h+.23,0]} scale={[bear?.53:hoof?.35:.30,.38,length/2]}><sphereGeometry args={[1,9,6]}/>{material(t.color)}</mesh>
   <mesh position={[0,h+.33,-length*.36]} rotation={[hoof?.58:.12,0,0]} scale={[hoof?.25:.33,hoof?.53:.35,.32]}><sphereGeometry args={[1,8,5]}/>{material(t.color)}</mesh>
   <group ref={head} position={[0,h+(hoof?.76:.40),-length*.54]}>
    <mesh scale={[bear?.34:.23,bear?.32:.23,.36]}><sphereGeometry args={[1,9,6]}/>{material(t.color)}</mesh>
    <mesh position={[0,-.06,-.27]} scale={[bear?.22:.15,.14,.28]}><sphereGeometry args={[1,8,5]}/>{material(t.shade)}</mesh>
    <mesh position={[0,-.02,-.535]} scale={[bear?.145:.105,bear?.095:.075,.075]}><sphereGeometry args={[1,12,8]}/><meshStandardMaterial color="#171719" roughness={.20} metalness={.08}/></mesh>
    <mesh position={[-.035,.016,-.599]} scale={[bear?.045:.027,.016,.012]}><sphereGeometry args={[1,8,6]}/><meshBasicMaterial color="#b2b4b3"/></mesh>
    {[-1,1].map(side=><group key={side} position={[side*.19,.04,-.14]}>
      <mesh position={[0,.20,.19]} rotation={[0,0,-side*.19]} scale={[bear?.115:.09,rabbit?.38:bear?.12:.20,.085]}><sphereGeometry args={[1,7,5]}/>{material(t.shade)}</mesh>
      {/* Place the eye socket partly inside the faceted head ellipsoid, not in mid-air. */}
      <group position={[side*(bear?.021:-.06),.015,bear?-.092:-.10]} rotation={[0,-side*.62,0]}>
       <mesh scale={[1,.82,.68]}><sphereGeometry args={[bear?.067:.050,12,8]}/><meshStandardMaterial color={bear?"#a47740":"#b5a06c"} roughness={.24}/></mesh>
       <mesh position={[0,0,bear?-.025:-.019]} scale={[1,1,.65]}><sphereGeometry args={[bear?.040:.029,12,8]}/><meshStandardMaterial color="#151416" roughness={.12}/></mesh>
       <mesh position={[-.012,.014,bear?-.048:-.035]}><sphereGeometry args={[bear?.011:.008,8,5]}/><meshBasicMaterial color="#ded8c3"/></mesh>
      </group>
      {hoof&&kind!=="goat"&&<group position={[side*.05,.28,.13]} rotation={[0,0,-side*.35]}>
        <mesh position={[0,.26,0]}><cylinderGeometry args={[.022,.048,.58,5]}/>{material("#e2cbb1")}</mesh>
        {[.14,.32].map((y,i)=><mesh key={y} position={[side*.08,y,.05]} rotation={[.35,0,-side*.9]}><cylinderGeometry args={[.015,.037,.24,5]}/>{material("#ddc7a1")}</mesh>)}
      </group>}
      {kind==="goat"&&<mesh position={[side*.05,.23,.18]} rotation={[.4,0,side*.18]}><coneGeometry args={[.07,.38,6]}/>{material("#5f594c")}</mesh>}
    </group>)}
   </group>
   {[-1,1].flatMap((side,i)=>[-1,1].map((end,j)=><group key={i*2+j} ref={g=>{legs.current[i*2+j]=g;}} position={[side*(bear?.32:.23),h,end*length*.34]}>
    <mesh position={[0,-h*.43,0]}><cylinderGeometry args={[bear?.15:.09,bear?.12:.06,h,6]}/>{material(t.shade)}</mesh>
    <mesh position={[0,-h+((bear||wolf)?.085:.035),bear||wolf?-.08:-.035]} scale={[bear?.20:wolf?.135:.095,bear?.105:wolf?.085:.075,bear?.235:wolf?.20:.15]}><sphereGeometry args={[1,10,6]}/>{material(bear?"#4e392d":wolf?"#646966":t.shade)}</mesh>
    {(bear||wolf)&&[-1,0,1].map(toe=><mesh key={toe} position={[toe*(bear?.087:.052),-h+.045,bear?-.278:-.24]} scale={[bear?.032:.021,.026,bear?.06:.045]}><sphereGeometry args={[1,6,5]}/>{material(bear?"#c0a88b":"#413e39")}</mesh>)}
   </group>))}
   <group ref={tail} position={[0,h+.26,length*.51]} rotation={[bear||rabbit?0:-.9,0,0]}>
    <mesh position={[0,0,bear||rabbit?.10:.30]} scale={[rabbit?.15:.10,.10,bear||rabbit?.12:.39]}><sphereGeometry args={[1,7,5]}/>{material(rabbit?"#dfd9ce":t.shade)}</mesh>
   </group>
  </group>
 </group>;
}
const denHumour={
 wolf:[
  "Be quiet, the pups are\nsleeping.",
  "No howling before\nbreakfast.",
  "Puppy daycare.\nStaff unavailable.",
  "Please paws for\na moment.",
  "The neighbours\ncomplain about howling.",
  "Family residence.\nExpect muddy paws.",
  "No doorbell.\nThey can hear you.",
  "Complimentary howling.\nEarplugs not included."
 ],
 bear:[
  "Do not disturb.\nHibernation in progress.",
  "No picnic baskets\nbeyond this point.",
  "Please knock.\nActually, don’t.",
  "Breakfast will be served\nin the spring.",
  "Five-star cave.\nNo room service.",
  "Bear necessities only.",
  "No alarm clocks\npermitted.",
  "The bear is out.\nProbably."
 ]
} as const;
function denSignPlacement(den:GoldDen){
 const origin=den.points[0],prefer=Number(den.id.split("-")[1])%12===0?1:-1;
 let best:{x:number;z:number;yaw:number;clearance:number}|null=null;
 // Start only a few steps from the main-trail fork. Search both grassy
 // verges and check the complete double-sided signboard footprint.
 for(const distance of [4.5,5.5,6.5,7.5,9,11]){
  let i=1;
  while(i<den.samples.length-2&&Math.hypot(den.samples[i].x-origin.x,den.samples[i].z-origin.z)<distance)i++;
  const p=den.samples[i],a=den.samples[i-1],b=den.samples[i+1],dx=b.x-a.x,dz=b.z-a.z,l=Math.hypot(dx,dz);
  if(l<1e-6)continue;
  const nx=-dz/l,nz=dx/l,fx=-dx/l,fz=-dz/l,yaw=Math.atan2(fx,fz);
  for(const side of [prefer,-prefer])for(const offset of [3.85,4.1,4.4,4.7]){
   const x=p.x+nx*side*offset,z=p.z+nz*side*offset;
   let clearance=Infinity;
   for(let k=-6;k<=6;k++)for(const depth of [-.13,.13]){
    const u=k*1.425/6,px=x+nx*u+fx*depth,pz=z+nz*u+fz*depth;
    clearance=Math.min(clearance,goldDenTrailField(den,px,pz));
   }
   const candidate={x,z,yaw,clearance};
   if(!best||clearance>best.clearance)best=candidate;
   if(clearance>=.85)return candidate;
  }
 }
 // Hide a sign rather than obstruct a future, unsurveyed fork.
 return best&&best.clearance>=.65?best:null;
}
const DenSign=memo(function DenSign({den}:{den:GoldDen}){
 const placement=useMemo(()=>denSignPlacement(den),[den]);
 if(!placement)return null;
 const {x,z,yaw}=placement,nx=Math.cos(yaw),nz=-Math.sin(yaw);
 const title=den.kind==="bear"?"BEAR CAVE":"WOLF DEN";
 const index=Math.max(0,Math.floor(Number(den.id.split("-")[1]??0)/12));
 const captions=denHumour[den.kind],caption=captions[index%captions.length];
 const boardY=1.72,boardHeight=1.05,boardBottom=boardY-boardHeight/2;
 const ground=Math.max(...[-1.425,-1.02,0,1.02,1.425].map(u=>goldSurface(x+nx*u,z+nz*u)));
 return <group position={[x,ground,z]} rotation={[0,yaw,0]}>
   {/* Each post terminates at the underside of the double-sided board.
       Extend the lower end into the surveyed slope, not through the text. */}
   {[-1,1].map(side=>{
     const localX=side*1.02,base=goldSurface(x+nx*localX,z+nz*localX)-ground-.08;
     const height=Math.max(.20,boardBottom-base);
     return <mesh key={side} position={[localX,boardBottom-height/2,0]}><boxGeometry args={[.21,height,.13]}/><meshStandardMaterial color="#634731"/></mesh>;
   })}
   <mesh position={[0,boardY,0]}><boxGeometry args={[2.85,boardHeight,.15]}/><meshStandardMaterial color="#705037"/></mesh>
   {[-1,1].map(side=><group key={side} rotation={[0,side===1?0:Math.PI,0]}>
     <Text position={[0,1.99,.086]} fontSize={.25} maxWidth={2.50} color="#fff2c3" anchorX="center" anchorY="middle">{title}</Text>
     <Text position={[0,1.56,.086]} fontSize={.18} maxWidth={2.50} lineHeight={1.15} textAlign="center" color="#fff2c3" anchorX="center" anchorY="middle">{caption}</Text>
   </group>)}
 </group>;
});
const Cave=memo(function Cave({den,cleared}:{den:GoldDen;cleared:boolean}){
 return <group position={[den.x,den.y,den.z]} rotation={[0,Math.PI,0]}>
  {[-1,1].flatMap(side=>[-2,0,2,4].map((z,i)=><mesh key={side+":"+z} position={[side*(2.85+.12*Math.sin(i)),1.65,z]} rotation={[.2*i,side*.4,.13*side]} scale={[1.15,2.5,1.55]}><dodecahedronGeometry args={[1,0]}/><meshStandardMaterial color={i%2?"#5f5b53":"#4d4a43"} flatShading/></mesh>))}
  {[-2,0,2,4].map((z,i)=><mesh key={z} position={[0,3.65,z]} rotation={[0,i*.6,.12]} scale={[3.75,1.05,1.6]}><dodecahedronGeometry args={[1,0]}/><meshStandardMaterial color="#545149" flatShading/></mesh>)}
  <mesh position={[0,1.6,5]} scale={[3.8,2.5,1.3]}><dodecahedronGeometry args={[1,0]}/><meshStandardMaterial color="#403f39" flatShading/></mesh>
  {WILDLIFE_COMBAT_ENABLED&&<><mesh position={[0,.10,3.2]}><boxGeometry args={[1.25,.2,.85]}/><meshStandardMaterial color={cleared?"#c4a459":"#694b2b"}/></mesh>
  <mesh position={[0,.30,3.2]}><boxGeometry args={[1.1,.33,.70]}/><meshStandardMaterial color="#6d4a26"/></mesh>
  <mesh position={[0,.48,3.2]}><boxGeometry args={[1.18,.12,.77]}/><meshStandardMaterial color={cleared?"#d4ba67":"#8c653f"}/></mesh></>}
 </group>;
});
type Danger={id:string;kind:"bear"|"wolf";x:number;z:number;y:number;den?:GoldDen;original?:boolean;routeX:number;routeZ:number};
function Predator({site,onDamage,onClear,cleared}:{site:Danger;onDamage:(n:number)=>void;onClear:(id:string)=>void;cleared:boolean}){
 const root=useRef<Group>(null),motion=useRef<Motion>({speed:0,time:0,alert:false}),{camera}=useThree();
 const state=useRef({hp:wildlifeTraits[site.kind].hp,phase:"idle" as EncounterPhase,t:0,x:site.x,z:site.z});
 const fwd=useMemo(()=>new Vector3(),[]);
 const t=wildlifeTraits[site.kind];
 useEffect(()=>{
  if(!WILDLIFE_COMBAT_ENABLED)return;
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
type Ground=(x:number,z:number)=>number;
const goldGround:Ground=goldWalkHeight;
const northGround:Ground=gorgeHeight;
const stormGround:Ground=(x,z)=>Math.max(southLandHeight(x,z),southAdventureHeight(x,z));
function RoamingAnimal({kind,route,ground,seed=0,pup=false,radius=110,denHide,guardian}:{kind:WildlifeKind;route:WildlifeRoute;ground:Ground;seed?:number;pup?:boolean;radius?:number;denHide?:Point2;guardian?:Point2}){
 const root=useRef<Group>(null),motion=useRef<Motion>({speed:0,time:0,alert:false});
 const pace=peacefulSpeed[kind]*(pup?.65:1),clock=useRef(seed),ready=useRef(false);
 const profile=wildlifeContactProfile[kind];
 const shelter=useRef<{stage:"flee"|"hidden"|"return";x:number;z:number;home:Point2;wait:number}|null>(null);
 const owner=useRef(Symbol("wildlife-contact")),encounter=useRef<{t:number;x:number;z:number;yaw:number}|null>(null),cooldown=useRef(0),view=useMemo(()=>new Vector3(),[]);
 useEffect(()=>{const token=owner.current;return()=>{endWildlifeContact(token);removeWildlifeBody(token);};},[]);
 useFrame(({camera},delta)=>{
  const g=root.current;if(!g||!route.points.length)return;
  const dt=Math.min(.1,delta),a=route.points[0],b=route.points[route.points.length-1];
  const horizontal=Math.hypot(camera.position.x-(a.x+b.x)/2,camera.position.z-(a.z+b.z)/2);
  const airborne=useGameStore.getState().mode==="flight";
  g.visible=horizontal<radius+route.length*.5&&(!airborne||!ready.current||Math.abs(camera.position.y-g.position.y)<85);
  if(!g.visible){removeWildlifeBody(owner.current);if(encounter.current){endWildlifeContact(owner.current);encounter.current=null;motion.current.bumpLower=0;motion.current.bumpLunge=0;}shelter.current=null;return;}
  cooldown.current=Math.max(0,cooldown.current-dt);
  const publish=()=>{if(g.visible&&ready.current)setWildlifeBody(owner.current,{x:g.position.x,z:g.position.z,y:g.position.y,yaw:g.rotation.y,kind,pup,guardian});else removeWildlifeBody(owner.current);};
  if(encounter.current){
   const e=encounter.current;
   if(useGameStore.getState().mode!=="street"){endWildlifeContact(owner.current);encounter.current=null;motion.current.bumpLower=0;motion.current.bumpLunge=0;}
   else {
    const previous=e.t;e.t+=dt;const pose=contactPose(e.t);
    motion.current.speed=0;motion.current.time+=dt;motion.current.bumpLower=pose.lower;
    g.position.set(e.x,ground(e.x,e.z),e.z);
    const previousBody={x:e.x,z:e.z,y:g.position.y,yaw:g.rotation.y,kind};
    const facing=Math.atan2(e.x-camera.position.x,e.z-camera.position.z);
    const nextYaw=e.t<CONTACT_IMPACT?e.yaw:g.rotation.y+Math.atan2(Math.sin(facing-g.rotation.y),Math.cos(facing-g.rotation.y))*Math.min(1,dt*8);
    if(wildlifeBodyAllowsPose(previousBody,{...previousBody,yaw:nextYaw},camera.position,camera.position.y-1.7))g.rotation.y=nextYaw;
    // Reduce animation extension if the model would penetrate the player.
    let lunge=pose.lunge;
    while(lunge>.001){
     const shift=.38*wildlifeTraits[kind].size*lunge;
     if(!wildlifeBodyTouches({...previousBody,yaw:g.rotation.y,x:e.x-Math.sin(g.rotation.y)*shift,z:e.z-Math.cos(g.rotation.y)*shift},camera.position,camera.position.y-1.7))break;
     lunge*=.5;
    }
    motion.current.bumpLunge=lunge>.001?lunge:0;
    if(previous<CONTACT_IMPACT&&e.t>=CONTACT_IMPACT)impactWildlifeContact(owner.current);
    publish();if(e.t<CONTACT_END)return;
    endWildlifeContact(owner.current);encounter.current=null;cooldown.current=3.2;motion.current.bumpLower=0;motion.current.bumpLunge=0;
   }
  }
  let p=wildlifePatrol(route,clock.current,pace,3+seed%3);
  const dx=camera.position.x-p.x,dz=camera.position.z-p.z,d=Math.hypot(dx,dz);
  const walking=useGameStore.getState().mode==="street",near=walking&&d<5&&Math.abs(camera.position.y-ground(p.x,p.z))<4;
  if(pup&&denHide){
   if(!shelter.current&&pupShouldHide(d,walking)&&Math.abs(camera.position.y-ground(p.x,p.z)-1.7)<1.1)shelter.current={stage:"flee",x:p.x,z:p.z,home:{x:p.x,z:p.z},wait:0};
   const refuge=shelter.current;
   if(refuge){
    const visitorDistance=Math.min(Math.hypot(camera.position.x-denHide.x,camera.position.z-denHide.z),Math.hypot(camera.position.x-refuge.home.x,camera.position.z-refuge.home.z));
    if(refuge.stage==="hidden"){
     g.visible=false;removeWildlifeBody(owner.current);motion.current.speed=0;
     refuge.wait=pupCanEmerge(visitorDistance,walking)?refuge.wait+dt:0;
     if(refuge.wait>=.8){refuge.stage="return";g.visible=true;}else return;
    }
    if(refuge.stage==="return"&&pupShouldHide(Math.hypot(camera.position.x-refuge.x,camera.position.z-refuge.z),walking))refuge.stage="flee";
    const target=refuge.stage==="flee"?denHide:refuge.home,dx=target.x-refuge.x,dz=target.z-refuge.z,dist=Math.hypot(dx,dz);
    const speed=refuge.stage==="flee"?3.2:1.65,step=Math.min(dist,dt*speed);
    if(dist>.001){refuge.x+=dx/dist*step;refuge.z+=dz/dist*step;const yaw=Math.atan2(-dx,-dz);g.rotation.y+=Math.atan2(Math.sin(yaw-g.rotation.y),Math.cos(yaw-g.rotation.y))*Math.min(1,dt*12);}
    g.position.set(refuge.x,ground(refuge.x,refuge.z),refuge.z);
    motion.current.time+=dt;motion.current.speed=speed;motion.current.alert=false;
    if(dist<=step+.001){
     if(refuge.stage==="flee"){refuge.stage="hidden";refuge.wait=0;g.visible=false;motion.current.speed=0;}
     else{shelter.current=null;}
    }
    publish();return;
   }
  }
  const shy=kind==="rabbit"||kind==="deer"||kind==="elk"||kind==="fox"||kind==="coyote"||kind==="wolf";
  // Some animals pause to observe; shy species quicken their pace only
  // when already moving away. All travel is restricted to their own route.
  if(!guardian&&!pup&&ready.current&&cooldown.current===0&&near&&Math.abs(camera.position.y-ground(p.x,p.z)-1.65)<.9){
   camera.getWorldDirection(view);
   if(wildlifeCanBump({x:g.position.x,z:g.position.z,y:g.position.y,yaw:g.rotation.y,kind},camera.position,view,camera.position.y-1.7)&&beginWildlifeContact(owner.current,p,profile.strength)){
    const targetYaw=Math.atan2(-dx,-dz),previous={x:g.position.x,z:g.position.z,y:g.position.y,yaw:g.rotation.y,kind};
    const yaw=wildlifeBodyAllowsPose(previous,{...previous,yaw:targetYaw},camera.position,camera.position.y-1.7)?targetYaw:g.rotation.y;
    encounter.current={t:0,x:p.x,z:p.z,yaw};
    motion.current.speed=0;g.rotation.y=yaw;publish();return;
   }
  }
  const away=dx*p.dx+dz*p.dz<0;
  const factor=guardian?1:near&&shy&&away?1.85:near&&!shy&&d<2.2?.25:1;
  const oldClock=clock.current;clock.current+=dt*factor;
  p=wildlifePatrol(route,clock.current,pace,3+seed%3);
  let y=ground(p.x,p.z);
  if(!Number.isFinite(y)){g.visible=false;publish();return;}
  // Validate the exact next position AND rotation against the avatar capsule.
  // A guardian stays on its surveyed path; contact stops motion, never detours.
  const turn=(q:typeof p)=>{
   const yaw=!guardian&&near&&q.speed===0?Math.atan2(q.x-camera.position.x,q.z-camera.position.z):Math.atan2(-q.dx,-q.dz);
   return ready.current?g.rotation.y+Math.atan2(Math.sin(yaw-g.rotation.y),Math.cos(yaw-g.rotation.y))*Math.min(1,dt*7):yaw;
  };
  let yaw=turn(p);
  if(walking&&ready.current&&!pup&&near){
   const previous={x:g.position.x,z:g.position.z,y:g.position.y,yaw:g.rotation.y,kind};
   const footY=camera.position.y-1.7;
   if(!wildlifeBodyAllowsPose(previous,{x:p.x,z:p.z,y,yaw,kind},camera.position,footY)){
    if(!guardian)queueWildlifeBodyImpact(owner.current,previous);
    clock.current=oldClock;p=wildlifePatrol(route,clock.current,pace,3+seed%3);y=ground(p.x,p.z);
    yaw=turn(p);
    if(!wildlifeBodyAllowsPose(previous,{x:p.x,z:p.z,y,yaw,kind},camera.position,footY))yaw=g.rotation.y;
   }
  }
  g.position.set(p.x,y,p.z);
  g.rotation.y=yaw;ready.current=true;
  motion.current.time+=dt*factor;motion.current.speed=clock.current===oldClock?0:p.speed*factor;motion.current.alert=false;publish();
 });
 return <group ref={root} visible={false}><Animal kind={kind} motion={motion} pup={pup}/></group>;
}
function PeacefulDen({site}:{site:Danger}){
 const ground=site.den?goldGround:site.original?northGround:stormGround;
 const route=useMemo(()=>{
  if(site.den){
   // The guard stays on the cave path, including its longer outward patrol.
   return wildlifeRoute(goldCavePatrol(site.den));
  }
  // Wander across the walking trail, rather than running at its visitor.
  const dx=site.x-site.routeX,dz=site.z-site.routeZ,l=Math.hypot(dx,dz)||1;
  return wildlifeRoute(Array.from({length:13},(_,i)=>({x:site.routeX+dx/l*(i-6)*.75,z:site.routeZ+dz/l*(i-6)*.75})));
 },[site]);
 return <RoamingAnimal kind={site.kind} route={route} ground={ground} seed={route.length/Math.max(.1,peacefulSpeed[site.kind])*.55} guardian={site.den?.points[0]}/>;
}
function PeacefulPups({site}:{site:Danger}){
 const ground=site.den?goldGround:site.original?northGround:stormGround;
 const routes=useMemo(()=>[-1,1].map(side=>wildlifeRoute([{x:site.x+side*.65,z:site.z},{x:site.x+side*1.25,z:site.z+1.5},{x:site.x+side*.9,z:site.z+3.1}])),[site]);
 return <>{routes.map((route,i)=><RoamingAnimal key={i} kind="wolf" route={route} ground={ground} seed={3+i*4} radius={85} pup denHide={{x:site.x+(i===0?-.42:.42),z:site.den?site.den.z-1.35:site.z+2.9}}/>)}</>;
}
function RoadAnimal({id,kind}:{id:number;kind:WildlifeKind}){
 const side=id%2===0?1:-1,d=id*232.294473+85;
 const route=useMemo(()=>{
  const base=westRoadPose(d),nx=-base.tz,nz=base.tx;
  const points=Array.from({length:17},(_,i)=>{const u=i/16,offset=side*(19-38*u),along=Math.sin(u*Math.PI)*3;
   return {x:base.x+nx*offset+base.tx*along,z:base.z+nz*offset+base.tz*along};});
  // If a lake covers the crossing, skip it instead of walking through water.
  return points.some(p=>westHighwayWater(p.x,p.z))?null:wildlifeRoute(points);
 },[d,side]);
 return route?<RoamingAnimal kind={kind} route={route} ground={westGroundHeight} seed={id%13+5} radius={165}/>:null;
}
function TrailAnimal({chunk}:{chunk:number}){
 const kinds:WildlifeKind[]=["deer","rabbit","fox","elk","moose","goat","coyote"];
 const kind=kinds[chunk%kinds.length],route=useMemo(()=>{
  const {east,west}=goldSpan(chunk),x=east-60;if(x<west+15)return null;
  const p=goldPath(x),points=Array.from({length:19},(_,i)=>({x:x+(i-9)*.28,z:p.z+(i-9)*.8}));
  if(points.some(q=>!inGoldTerrain(q.x,q.z)||!goldFootDry(q.x,q.z)))return null;
  if(points.some((q,i)=>i>0&&Math.abs(goldSurface(q.x,q.z)-goldSurface(points[i-1].x,points[i-1].z))>1.1))return null;
  return wildlifeRoute(points);
 },[chunk]);
 return route?<RoamingAnimal kind={kind} route={route} ground={goldGround} seed={chunk%9+4}/>:null;
}
// Modest, distant bird silhouettes rather than close-up placeholder models.
function ValleyBirds({chunk}:{chunk:number}){
 const group=useRef<Group>(null),wings=useRef<(Group|null)[]>([]),time=useRef(chunk%7);
 const {east,west}=goldSpan(chunk),x=(east+west)/2,z=goldPath(x).z-25;
 const height=goldSurface(x,z)+48;
 useFrame(({camera},delta)=>{
  const g=group.current;if(!g)return;
  g.visible=Math.hypot(camera.position.x-x,camera.position.z-z)<380;if(!g.visible)return;
  time.current+=Math.min(.1,delta);const a=time.current*.22;
  g.position.set(x+Math.cos(a)*47,height+Math.sin(a*.6)*6,z+Math.sin(a)*40);
  g.rotation.y=Math.atan2(Math.sin(a)*47,-Math.cos(a)*40);
  for(let i=0;i<wings.current.length;i++)if(wings.current[i])wings.current[i]!.rotation.z=Math.sin(time.current*5+i*.4)*.38*(i%2===0?1:-1);
 });
 return <group ref={group} visible={false}>{[0,1,2].map(i=><group key={i} position={[(i-1)*3,i*.8,i*2.4]}>
  <mesh scale={[.18,.13,.48]}><sphereGeometry args={[1,7,5]}/><meshStandardMaterial color="#424742"/></mesh>
  {[-1,1].map((side,j)=><group key={side} ref={g=>{wings.current[i*2+j]=g;}}><mesh position={[side*.65,0,.04]} rotation={[0,side*.17,0]} scale={[.78,.045,.27]}><sphereGeometry args={[1,7,4]}/><meshStandardMaterial color="#474940"/></mesh></group>)}
 </group>)}</group>;
}
export default function Wildlife(){
 const {camera,gl,scene}=useThree(),[region,setRegion]=useState({gold:-999,road:-999,south:false,approach:false,liveGold:false}),last=useRef(region);
 const [cleared,setCleared]=useState<Set<string>>(()=>new Set()),health=useRef(100);
 const lamp=useRef<SpotLight>(null),lampOn=useRef(false),hud=useRef<HTMLDivElement|null>(null),notice=useRef(""),until=useRef(0),target=useMemo(()=>new Vector3(),[]),[flash,setFlash]=useState(false);
 const clear=useMemo(()=>(id:string)=>{if(!WILDLIFE_COMBAT_ENABLED)return;setCleared(old=>new Set([...old,id]));notice.current=id.startsWith("gold-")?"Animal driven off • Cave reward reserved for future prize tiers":"Animal driven off";until.current=performance.now()+6500;},[]);
 const damage=useMemo(()=>(n:number)=>{if(!WILDLIFE_COMBAT_ENABLED)return;health.current=Math.max(0,health.current-n);notice.current="Wildlife attack";until.current=performance.now()+2000;if(health.current===0){health.current=100;notice.current="Recovered at the hospital";until.current=performance.now()+6000;window.dispatchEvent(new Event("loogans-wildlife-respawn"));}},[]);
 useEffect(()=>{
  const el=document.createElement("div");el.setAttribute("role","status");el.style.cssText="position:absolute;top:17%;left:50%;transform:translateX(-50%);padding:7px 13px;background:#17252bdb;color:white;border-radius:7px;font:bold 13px Arial;pointer-events:none;z-index:20;text-align:center;display:none";gl.domElement.parentElement?.appendChild(el);hud.current=el;
  const key=(e:KeyboardEvent)=>{if(e.code!=="KeyL"||e.repeat||e.ctrlKey||e.altKey||e.metaKey||useGameStore.getState().mode!=="street")return;if(e.target instanceof HTMLElement&&e.target.closest("input,textarea,select,[contenteditable]"))return;lampOn.current=!lampOn.current;setFlash(lampOn.current);};
  window.addEventListener("keydown",key);return()=>{el.remove();window.removeEventListener("keydown",key);};
 },[gl]);
 useEffect(()=>{const l=lamp.current;if(!l)return;scene.add(l.target);return()=>{scene.remove(l.target);};},[scene]);
 useFrame(()=>{
  const {x,z}=camera.position,mode=useGameStore.getState().mode;
  const gold=x<=GOLD_START_X&&x>=GOLD_END_X&&z < -650&&z>=GOLD_NORTH-110?goldSection(x):-999;
  // Cave shells stay visible, while fine props and animated wildlife only
  // exist at walking level or during a close, low pass. The threshold has
  // hysteresis and never disables the ground-contact or rental-car systems.
  const liveGold=gold!==-999&&(mode!=="flight"||goldTrailLiveWildlife(camera.position.y-goldSurface(x,z),last.current.liveGold));
  const roadRegion=x<WEST_HIGHWAY_START_X&&x>WEST_ROADBLOCK_X&&z>-330&&z<150;
  const road=roadRegion&&(mode!=="flight"||goldTrailLiveWildlife(camera.position.y-westGroundHeight(x,z),last.current.road!==-999))?Math.floor((WEST_HIGHWAY_START_X-x)/232.294473):-999;
  const south=z>475&&z<700&&x>-220&&x<-45;
  const approach=x>-500&&x<-45&&z<-232&&z>-480;
  if(gold!==last.current.gold||road!==last.current.road||south!==last.current.south||approach!==last.current.approach||liveGold!==last.current.liveGold){last.current={gold,road,south,approach,liveGold};setRegion(last.current);}
  const walking=mode==="street",l=lamp.current;
  if(l){l.visible=walking&&lampOn.current;camera.getWorldDirection(target);l.position.copy(camera.position);l.target.position.copy(camera.position).addScaledVector(target,22);l.target.updateMatrixWorld();}
  const active=walking&&(gold!==-999||south||approach),message=performance.now()<until.current?notice.current:"";
  if(hud.current){const txt=WILDLIFE_COMBAT_ENABLED?((active?"Health "+health.current+"%  •  Lamp "+(lampOn.current?"ON":"OFF")+" (L)":"")+(message?"  "+message:"")):(lampOn.current?"Lamp ON (L)":"");if(hud.current.textContent!==txt)hud.current.textContent=txt;hud.current.style.display=walking&&(WILDLIFE_COMBAT_ENABLED?(active||message):lampOn.current)?"block":"none";}
 });
 const dens=useMemo(()=>{const list:GoldDen[]=[];for(let i=Math.max(0,region.gold-2);i<=Math.min(GOLD_COUNT-1,region.gold+2);i++){const den=goldDen(i);if(den)list.push(den);}return list;},[region.gold]);
 const sites=useMemo(()=>{const items:Danger[]=(region.liveGold?dens:[]).map(den=>({id:den.id,kind:den.kind,x:den.x,z:den.z+3.5,y:den.y,routeX:den.points[0].x,routeZ:den.points[0].z,den}));
 if(region.approach){for(const [z,kind] of [[-277,"wolf"],[-403,"bear"]] as const){
   const p=trail.reduce((a,b)=>Math.abs(a.z-z)<Math.abs(b.z-z)?a:b);
   const x=p.x+2.7;
   items.push({id:"approach-"+z,kind,x,z:p.z,y:gorgeHeight(x,p.z),routeX:p.x,routeZ:p.z,original:true});
 }}
 if(region.south){for(const [z,kind] of [[524,"wolf"],[611,"bear"]] as const){let p=routeAtZ(z);items.push({id:"storm-"+z,kind,x:p.x+p.nx*2.6,z:p.z+p.nz*2.6,y:southLandHeight(p.x+p.nx*2.6,p.z+p.nz*2.6),routeX:p.x,routeZ:p.z});}}
 return items;},[dens,region.south,region.approach,region.liveGold]);
 const roadside=useMemo(()=>Array.from({length:3},(_,i)=>region.road+i-1).filter(id=>id>=0&&id*232.294473+85<WEST_ROADBLOCK_D),[region.road]);
 return <group><spotLight ref={lamp} visible={flash} intensity={105} distance={42} angle={.36} penumbra={.7} decay={1.5}/>
 {dens.map(den=><group key={den.id}><Cave den={den} cleared={cleared.has(den.id)}/>{region.liveGold&&<><DenSign den={den}/><GoldCaveCollectible den={den}/></>}</group>)}
 {sites.map(site=><group key={site.id}>{!site.den&&!site.original&&<StormDen site={site}/>}
 {WILDLIFE_COMBAT_ENABLED?<Predator site={site} onDamage={damage} onClear={clear} cleared={cleared.has(site.id)}/>:<PeacefulDen site={site}/>}
 {site.kind==="wolf"&&!site.original&&(WILDLIFE_COMBAT_ENABLED?<Pups site={site}/>:<PeacefulPups site={site}/>)}</group>)}
 {region.liveGold&&region.gold>=0&&[region.gold-1,region.gold,region.gold+1].filter(i=>i>=0&&i<GOLD_COUNT).map(i=><group key={"trail-"+i}><TrailAnimal chunk={i}/>{i%2===0&&<ValleyBirds chunk={i}/>}</group>)}
 {roadside.map(id=><RoadAnimal key={id} id={id} kind={roadsideKinds[id%roadsideKinds.length]}/>)}
 </group>;
}


