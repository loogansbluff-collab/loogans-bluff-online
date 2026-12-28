"use client";
import { useEffect,useMemo,useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { DoubleSide,Group,type CanvasTexture } from "three";
import { westLotById,westTerrainSurface,firstFarmhouseYaw } from "@/lib/westHighway";
import { ruralHomes,ruralRoofColor,type RuralHomeSpec } from "@/lib/westRuralHomes";
import FlightObstacleGroup from "./FlightObstacleGroup";
import { Box,Roof,Window,texture,conformingLotPatch } from "./FirstRuralFarmhouse";

// Bounded, shared palette textures across streamed chunks. Reusing these
// prevents hundreds of canvas allocations on a fast helicopter flyover.
const sharedTextures=new Map<string,CanvasTexture>();
function shared(kind:Parameters<typeof texture>[0],color?:string,original=false){
 const key=kind+":"+(color??"default")+":"+(original?"approved":"shared");
 let map=sharedTextures.get(key);if(!map){map=texture(kind,color,original?11000:2600);sharedTextures.set(key,map);}return map;
}
function homeMaps(spec:RuralHomeSpec){
 const original=spec.id<=5;
 return {siding:shared("siding",spec.siding,original),roof:shared("roof",ruralRoofColor(spec.id).color,original),wood:shared("wood",spec.id===4?"#97734c":undefined,original),brick:shared("brick",undefined,original),gravel:shared("gravel",undefined,original)};
}
function ruralBase(spec:RuralHomeSpec){
 const lot=westLotById(spec.id)!,yaw=firstFarmhouseYaw(lot),cs=Math.cos(yaw),sn=Math.sin(yaw);
 const grade=(x:number,z:number)=>westTerrainSurface(lot.x+cs*x+sn*z,lot.z-sn*x+cs*z);
 return Math.max(...[-7,0,7].flatMap(x=>[-6,0,4].map(z=>grade(x,z))))+.04;
}
function RuralHome({spec}:{spec:RuralHomeSpec}){
 const lot=westLotById(spec.id)!,yaw=firstFarmhouseYaw(lot),cs=Math.cos(yaw),sn=Math.sin(yaw);
 const world=(x:number,z:number):[number,number]=>[lot.x+cs*x+sn*z,lot.z-sn*x+cs*z];
 const grade=(x:number,z:number)=>westTerrainSurface(...world(x,z));
 const {cx,cz,width:w,depth:d,height:h,rise,porchWidth:pw,porchDepth:pd,garage,trim}=spec;
 const front=cz+d/2,back=cz-d/2,porchFront=front+pd,upper=h>4;
 const base=useMemo(()=>Math.max(...[-7,0,7].flatMap(x=>[-6,0,4].map(z=>grade(x,z))))+.04,[spec.id]);
 const maps=useMemo(()=>homeMaps(spec),[spec.id]);
 const apron=useMemo(()=>conformingLotPatch(lot,base,garage?
   [[-2.3,5.4],[2.3,5.4],[garage.x+garage.w/2,3.5],[garage.x+garage.w/2,cz+garage.d/2+.03],[garage.x-garage.w/2,cz+garage.d/2+.03],[garage.x-garage.w/2,3.9],[-2.3,4.8]]:
   [[-2.3,5.4],[2.3,5.4],[2.8,porchFront+.15],[-2.8,porchFront+.15]],.055),[spec.id,base]);
 const walkway=useMemo(()=>conformingLotPatch(lot,base,[[cx-.62,porchFront],[cx+.62,porchFront],[.62,5.4],[-.62,5.4]],.07),[spec.id,base]);
 useEffect(()=>()=>{apron.dispose();walkway.dispose();},[apron,walkway]);
 const fine=useRef<Group>(null);
 useFrame(({camera})=>{if(!fine.current)return;const dist=Math.hypot(camera.position.x-lot.x,camera.position.y-base,camera.position.z-lot.z);if(dist<110)fine.current.visible=true;else if(dist>135)fine.current.visible=false;});
 const postXs=[cx-pw/2+.12,cx-1,cx+1,cx+pw/2-.12];
 const windowXs=[cx-w*.30,cx+w*.30],porchY=Math.min(2.6,h-.2),doorColor=spec.id===2?"#746552":spec.id===3?"#314e64":spec.id===4?"#60452f":"#788170";
 return <group position={[lot.x,base,lot.z]} rotation={[0,yaw,0]}>
   <mesh geometry={apron} raycast={()=>null}><meshStandardMaterial map={maps.gravel} side={DoubleSide} roughness={1}/></mesh>
   <mesh geometry={walkway} raycast={()=>null}><meshStandardMaterial color="#bbb19f" side={DoubleSide} roughness={1}/></mesh>
   <FlightObstacleGroup>
     <Box p={[cx,-.24,cz]} s={[w+.16,.76,d+.16]} color="#85847b"/>
     <Box p={[cx,h/2,cz]} s={[w,h,d]} map={maps.siding}/>
     <Roof x={cx} z={cz} w={w} d={d} y={h} rise={rise} siding={maps.siding} roof={maps.roof}/>
     {garage&&<>
       <Box p={[garage.x,-.24,cz]} s={[garage.w+.1,.76,garage.d+.1]} color="#85847b"/>
       <Box p={[garage.x,garage.h/2,cz]} s={[garage.w,garage.h,garage.d]} map={maps.siding}/>
       <Roof x={garage.x} z={cz} w={garage.w} d={garage.d} y={garage.h} rise={garage.rise} siding={maps.siding} roof={maps.roof}/>
     </>}
     {spec.chimney&&<><Box p={[cx-w*.29,h+rise*.65,cz-.66]} s={[.64,2.05,.64]} map={maps.brick}/><Box p={[cx-w*.29,h+rise*.65+1.06,cz-.66]} s={[.78,.15,.78]} color="#b5aca0"/></>}
     <Box p={[cx,.08,front+pd/2]} s={[pw,.24,pd]} map={maps.wood}/>
     <Box p={[cx,porchY,front+pd/2]} s={[pw+.3,.16,pd+.42]} rot={[.15,0,0]} map={maps.roof}/>
     {postXs.map((x,i)=><Box key={i} p={[x,porchY/2,porchFront-.11]} s={[.16,porchY,.16]} map={maps.wood}/>)}
   </FlightObstacleGroup>
   {windowXs.map((x,i)=><Window key={i} x={x} y={1.63} z={front+.04} w={spec.id===5?1.65:1.22}/>)}
   {windowXs.map((x,i)=><Window key={i} x={x} y={1.6} z={back-.04} yaw={Math.PI}/>)}
   {[-1,1].map(side=><Window key={side} x={cx+side*(w/2+.04)} y={1.65} z={cz+.20} yaw={side*Math.PI/2}/>)}
   {upper&&[-1,0,1].map(i=><Window key={i} x={cx+i*2.25} y={3.85} z={front+.04} w={1.12} h={1.22}/>)}
   {upper&&[-1,1].map(side=><Window key={side} x={cx+side*(w/2+.04)} y={3.85} z={cz-1.4} yaw={side*Math.PI/2} w={1.12}/>)}
   {spec.rise>2.2&&!upper&&<Window x={cx} y={h+.86} z={front+.045} w={.85} h={.85}/>}
   <Box p={[cx,1.12,front+.04]} s={[1.13,2.24,.14]} color={trim}/>
   <Box p={[cx,1.08,front+.125]} s={[.95,2.05,.08]} color={doorColor}/>
   <Box p={[cx,1.65,front+.176]} s={[.53,.48,.029]} color="#61777c"/>
   <Box p={[cx,.06,porchFront+.22]} s={[1.45,.18,.46]} map={maps.wood}/>
   {garage&&<><Box p={[garage.x,1.11,cz+garage.d/2+.07]} s={[garage.w-.54,2.22,.13]} color={trim}/><Box p={[garage.x,1.10,cz+garage.d/2+.15]} s={[garage.w-.83,2.05,.05]} color="#c5c9c6"/></>}
   {[-1,1].map(side=><group key={side}>
     <Box p={[cx+side*(pw/4+.42),.94,porchFront-.11]} s={[pw/2-.84,.11,.1]} color={trim}/>
     <Box p={[cx+side*(pw/4+.42),.32,porchFront-.11]} s={[pw/2-.84,.10,.1]} color={trim}/>
   </group>)}
   <group ref={fine} visible={false}>
     {[-1,1].flatMap(side=>Array.from({length:Math.ceil(pw/2)},(_,i)=>{
       const x=cx+side*(.97+i*(pw/2-.97)/Math.ceil(pw/2));
       return <Box key={side+":"+i} p={[x,.64,porchFront-.11]} s={[.06,.58,.065]} color={trim}/>;
     }))}
     {spec.shutters&&windowXs.flatMap(x=>[-1,1].map(side=><Box key={x+":"+side} p={[x+side*.85,1.63,front+.07]} s={[.32,1.25,.09]} color={doorColor}/>))}
     <Box p={[cx+.35,1.02,front+.23]} s={[.07,.08,.08]} color="#c7a66d" metal={.6}/>
     <Box p={[cx,2.36,front+.21]} s={[.20,.18,.16]} color="#45433b"/>
     {[-1,1].map(side=><Box key={side} p={[cx+side*(w/2-.03),h/2,front+.06]} s={[.12,h,.12]} color={trim}/>)}
     {garage&&[.35,.84,1.33,1.82].map(y=><Box key={y} p={[garage.x,y,cz+garage.d/2+.19]} s={[garage.w-.83,.028,.022]} color="#8c9695"/>)}
     {garage&&[-1,0,1].map(i=><Box key={i} p={[garage.x+i*.83,1.83,cz+garage.d/2+.22]} s={[.59,.23,.04]} color="#596a70"/>)}
     {spec.id===2&&<><Box p={[cx-2.9,.22,front+pd+.5]} s={[.45,.44,.45]} color="#927654"/><Box p={[cx-2.9,.58,front+pd+.5]} s={[.31,.37,.31]} color="#527149"/></>}
     {spec.id===4&&[-1,1].map(side=><Box key={side} p={[cx+side*3.0,.55,front+.62]} s={[1.15,.73,.42]} map={maps.wood}/>)}
   </group>
 </group>;
}
// Far silhouettes preserve the same dimensions, pitches, and roofing colour;
// only close chunks contain window trim, railings, and collision registration.
function FarRuralHome({spec}:{spec:RuralHomeSpec}){
 const lot=westLotById(spec.id)!,yaw=firstFarmhouseYaw(lot),base=useMemo(()=>ruralBase(spec),[spec.id]);
 const maps=useMemo(()=>homeMaps(spec),[spec.id]);
 const {cx,cz,width:w,depth:d,height:h,rise,porchWidth:pw,porchDepth:pd,garage}=spec;
 const front=cz+d/2,porchY=Math.min(2.6,h-.2);
 return <group position={[lot.x,base,lot.z]} rotation={[0,yaw,0]}>
   <Box p={[cx,h/2,cz]} s={[w,h,d]} map={maps.siding}/>
   <Roof x={cx} z={cz} w={w} d={d} y={h} rise={rise} siding={maps.siding} roof={maps.roof}/>
   {garage&&<><Box p={[garage.x,garage.h/2,cz]} s={[garage.w,garage.h,garage.d]} map={maps.siding}/><Roof x={garage.x} z={cz} w={garage.w} d={garage.d} y={garage.h} rise={garage.rise} siding={maps.siding} roof={maps.roof}/></>}
   {spec.chimney&&<Box p={[cx-w*.29,h+rise*.65,cz-.66]} s={[.64,2.05,.64]} map={maps.brick}/>}
   <Box p={[cx,porchY,front+pd/2]} s={[pw+.3,.16,pd+.42]} rot={[.15,0,0]} map={maps.roof}/>
   {[-1,1].map(side=><Box key={side} p={[cx+side*(pw/2-.12),porchY/2,front+pd-.11]} s={[.16,porchY,.16]} color="#a88b65"/>)}
   {[-1,1].map(side=><Box key={side} p={[cx+side*w*.3,1.63,front+.04]} s={[1.25,1.20,.07]} color="#667b82"/>)}
   <Box p={[cx,1.08,front+.06]} s={[.95,2.05,.09]} color="#777c73"/>
 </group>;
}
function Worker({x,y,z,hat,vest,rot=0}:{x:number;y:number;z:number;hat:string;vest:string;rot?:number}){
 return <group position={[x,y,z]} rotation={[0,rot,0]}>
   {[-1,1].map(side=><group key={side}><Box p={[side*.13,.31,0]} s={[.19,.61,.22]} color="#394550"/><Box p={[side*.13,.07,.08]} s={[.22,.14,.36]} color="#312c27"/><Box p={[side*.13,.44,.005]} s={[.20,.07,.23]} color="#b6bdac"/></group>)}
   <Box p={[0,.91,0]} s={[.46,.63,.28]} color={vest}/>
   <Box p={[0,.83,0]} s={[.47,.10,.295]} color="#d7dfd0"/>
   {[-1,1].map(side=><group key={side}><Box p={[side*.31,.92,0]} s={[.16,.45,.17]} rot={[0,0,-side*.18]} color="#41474a"/><Box p={[side*.35,.66,.025]} s={[.13,.15,.14]} color="#c49a75"/><Box p={[side*.11,1.02,.15]} s={[.07,.35,.021]} color="#e0e4cf"/></group>)}
   <mesh position={[0,1.38,0]}><sphereGeometry args={[.172,12,8]}/><meshStandardMaterial color="#c49a75" roughness={.8}/></mesh>
   <mesh position={[0,1.48,0]} scale={[1,.75,1]}><sphereGeometry args={[.208,14,8,0,2*Math.PI,0,Math.PI/2]}/><meshStandardMaterial color={hat} roughness={.46}/></mesh>
   <mesh position={[0,1.495,.025]}><cylinderGeometry args={[.23,.23,.045,16]}/><meshStandardMaterial color={hat}/></mesh>
 </group>;
}
function UnfinishedProperty({spec,detail}:{spec:RuralHomeSpec;detail:boolean}){
 const lot=westLotById(spec.id)!,yaw=firstFarmhouseYaw(lot),base=useMemo(()=>ruralBase(spec),[spec.id]);
 const c=Math.cos(yaw),s=Math.sin(yaw),gy=(x:number,z:number)=>westTerrainSurface(lot.x+c*x+s*z,lot.z-s*x+c*z)-base;
 const {cx,cz,width:w,depth:d,height:h}=spec,front=cz+d/2,back=cz-d/2;
 const apron=useMemo(()=>conformingLotPatch(lot,base,[[-2.3,5.4],[2.3,5.4],[3.1,1.5],[-3.1,1.5]],.055),[base]);
 useEffect(()=>()=>apron.dispose(),[apron]);
 const wood=shared("wood","#bca47e"),concrete="#9d9a90";
 return <group position={[lot.x,base,lot.z]} rotation={[0,yaw,0]}>
   <mesh geometry={apron} raycast={()=>null}><meshStandardMaterial color="#b0a087" side={DoubleSide} roughness={1}/></mesh>
   <FlightObstacleGroup>
     <Box p={[cx,.04,cz]} s={[w+.2,.32,d+.2]} color={concrete}/>
     <Box p={[cx,h/2-.03,back]} s={[w,h,.21]} map={wood}/>
     <Box p={[cx-w/2,h/2-.03,cz]} s={[.20,h,d]} map={wood}/>
     <Box p={[cx+w/2,.67,cz]} s={[.21,1.34,d]} map={wood}/>
     <Box p={[cx-2.9,.68,front]} s={[2.0,1.36,.20]} map={wood}/>
     {Array.from({length:10},(_,i)=><Box key={i} p={[cx-w/2+i*w/9,1.39,front]} s={[.12,2.66,.14]} map={wood}/>)}
     <Box p={[cx,2.73,front]} s={[w+.15,.13,.18]} map={wood}/>
     {Array.from({length:6},(_,i)=><Box key={i} p={[cx+w/2,1.94,back+.45+i*(d-.9)/5]} s={[.15,1.18,.13]} map={wood}/>)}
     {/* No roof: lumber deliberately left on the ground beside the slab. */}
     <group position={[5.8,gy(5.8,-1.4),-1.4]}>
       {[0,1,2,3].flatMap(layer=>[-1,0,1].map(j=><Box key={layer+":"+j} p={[j*.45,.1+layer*.13,0]} s={[.35,.11,3.0]} color={layer%2?"#b59462":"#c6ab78"}/>))}
       {[-1,1].map(z=><Box key={z} p={[0,.05,z]} s={[1.5,.1,.20]} color="#856e4c"/>)}
     </group>
     <group position={[5.3,gy(5.3,2.9),2.9]} rotation={[0,.55,0]}>
       <Box p={[0,.18,0]} s={[1.45,.16,.85]} color="#565a54"/>
       {[-1,1].map(side=><mesh key={side} position={[side*.68,.27,0]} rotation={[0,0,Math.PI/2]}><cylinderGeometry args={[.28,.28,.15,12]}/><meshStandardMaterial color="#2e302e"/></mesh>)}
       <Box p={[0,.72,0]} s={[.25,1.05,.18]} color="#6f7776"/>
       <group position={[0,.95,0]} rotation={[Math.PI/3,0,0]}>
         <mesh><cylinderGeometry args={[.48,.35,.78,18]}/><meshStandardMaterial color="#d99931" roughness={.83}/></mesh>
         <mesh position={[0,.4,0]}><torusGeometry args={[.42,.075,8,20]}/><meshStandardMaterial color="#454744"/></mesh>
         <mesh position={[0,.42,0]} rotation={[-Math.PI/2,0,0]}><circleGeometry args={[.36,16]}/><meshStandardMaterial color="#524937"/></mesh>
       </group>
     </group>
     <Box p={[-5.8,gy(-5.8,2.5)+.24,2.5]} s={[.9,.48,1.55]} color="#b2a68b"/>
   </FlightObstacleGroup>
   {detail&&<>
     <Worker x={-5.8} y={gy(-5.8,4.1)} z={4.1} hat="#d34238" vest="#f9a52a" rot={.5}/>
     <Worker x={5.7} y={gy(5.7,4.5)} z={4.5} hat="#f4d23b" vest="#c0e346" rot={-.5}/>
     <Worker x={6.3} y={gy(6.3,.5)} z={.5} hat="#397ec0" vest="#f7a32c" rot={2.4}/>
     {Array.from({length:5},(_,i)=><Box key={i} p={[-6.6+i*.35,gy(-6.6+i*.35,-.2)+.11,-.2]} s={[.29,.21,.6]} color="#b5a58c"/>)}
   </>}
 </group>;
}
const homesByChunk=new Map<number,RuralHomeSpec[]>();
for(const spec of ruralHomes){const chunk=westLotById(spec.id)!.chunk;const list=homesByChunk.get(chunk)??[];list.push(spec);homesByChunk.set(chunk,list);}
export default function RuralHomes({chunk,detail}:{chunk:number;detail:boolean}){
 return <>{(homesByChunk.get(chunk)??[]).map(spec=>spec.unfinished?<UnfinishedProperty key={spec.id} spec={spec} detail={detail}/>:detail?<RuralHome key={spec.id} spec={spec}/>:<FarRuralHome key={spec.id} spec={spec}/>)}</>;
}
