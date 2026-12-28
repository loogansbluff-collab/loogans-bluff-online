"use client";
import { useEffect,useMemo,useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { DoubleSide,Group } from "three";
import { westLotById,westTerrainSurface,firstFarmhouseYaw } from "@/lib/westHighway";
import { ruralHomes,ruralRoofColor,type RuralHomeSpec } from "@/lib/westRuralHomes";
import FlightObstacleGroup from "./FlightObstacleGroup";
import { Box,Roof,Window,texture,conformingLotPatch } from "./FirstRuralFarmhouse";

function RuralHome({spec}:{spec:RuralHomeSpec}){
 const lot=westLotById(spec.id)!,yaw=firstFarmhouseYaw(lot),cs=Math.cos(yaw),sn=Math.sin(yaw);
 const world=(x:number,z:number):[number,number]=>[lot.x+cs*x+sn*z,lot.z-sn*x+cs*z];
 const grade=(x:number,z:number)=>westTerrainSurface(...world(x,z));
 const {cx,cz,width:w,depth:d,height:h,rise,porchWidth:pw,porchDepth:pd,garage,trim}=spec;
 const front=cz+d/2,back=cz-d/2,porchFront=front+pd,upper=h>4;
 const base=useMemo(()=>Math.max(...[-7,0,7].flatMap(x=>[-6,0,4].map(z=>grade(x,z))))+.04,[spec.id]);
 const maps=useMemo(()=>({siding:texture("siding",spec.siding),roof:texture("roof",ruralRoofColor(spec.id).color),wood:texture("wood",spec.id===4?"#97734c":undefined),brick:texture("brick"),gravel:texture("gravel")}),[spec.id]);
 const apron=useMemo(()=>conformingLotPatch(lot,base,garage?
   [[-2.3,5.4],[2.3,5.4],[garage.x+garage.w/2,3.5],[garage.x+garage.w/2,cz+garage.d/2+.03],[garage.x-garage.w/2,cz+garage.d/2+.03],[garage.x-garage.w/2,3.9],[-2.3,4.8]]:
   [[-2.3,5.4],[2.3,5.4],[2.8,porchFront+.15],[-2.8,porchFront+.15]],.055),[spec.id,base]);
 const walkway=useMemo(()=>conformingLotPatch(lot,base,[[cx-.62,porchFront],[cx+.62,porchFront],[.62,5.4],[-.62,5.4]],.07),[spec.id,base]);
 useEffect(()=>()=>{Object.values(maps).forEach(t=>t.dispose());apron.dispose();walkway.dispose();},[maps,apron,walkway]);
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
   {spec.id===4&&<Window x={cx} y={h+.86} z={front+.045} w={.85} h={.85}/>}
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
export default function RuralHomes({chunk}:{chunk:number}){return <>{ruralHomes.filter(spec=>westLotById(spec.id)!.chunk===chunk).map(spec=><RuralHome key={spec.id} spec={spec}/>)}</>;}
