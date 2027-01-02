"use client";
import {memo,useEffect,useMemo,useRef,useState} from "react";
import {useFrame} from "@react-three/fiber";
import {CanvasTexture,Group,MeshBasicMaterial,SRGBColorSpace} from "three";
import {carGroundHeight} from "@/lib/carRentals";
import {passingHeadlightHigh} from "@/lib/trafficPassingSignals";
import {nearbyTraffic,TRAFFIC_RADIUS} from "@/lib/westTraffic";
import {TRAFFIC_FLEET,type TrafficKind} from "@/lib/trafficFleet";
import {useGameStore} from "@/state/gameStore";
import {westTerrainSurface} from "@/lib/westHighway";
import TrafficModel,{type FleetLights} from "./WestTrafficModels";
import WestTrafficAudio from "./WestTrafficAudio";

const labels:Partial<Record<TrafficKind,[string,string,string,string?]>>={
 police:["POLICE","#f4f1e9","#172b3f"],
 ambulance:["AMBULANCE","#f5f1e7","#bc2939","+  LOOGANS MEDICAL"],
 bus:["LOOGANS TRANSIT","#e9b74a","#18323a"],
 delivery:["BLAIR'S EXPRESS","#ece4cc","#20645b","WE DELIVER EVENTUALLY."],
 livestock:["MOO-VING COMPANY","#aeb1a7","#293a32"],
};
type Assignment={kind:TrafficKind;color:string};
const same=(a:Assignment|null,b:Assignment|null)=>a?.kind===b?.kind&&a?.color===b?.color;
// A bounded six-slot pool. Each slot mounts only its currently visible model;
// there are no hundreds of rendered trucks or per-vehicle AI updates.
export default memo(function WestTraffic(){
 const roots=useRef<(Group|null)[]>([]),assigned=useRef<(Assignment|null)[]>(Array(6).fill(null)),[models,setModels]=useState<(Assignment|null)[]>(()=>Array(6).fill(null));
 const assets=useMemo(()=>{
  const textures:Partial<Record<TrafficKind,CanvasTexture>>={};
  for(const [kind,lines] of Object.entries(labels)){
   const [text,bg,fg,sub]=lines,canvas=document.createElement("canvas");canvas.width=768;canvas.height=180;
   const ctx=canvas.getContext("2d")!;ctx.fillStyle=bg;ctx.fillRect(0,0,768,180);ctx.fillStyle=fg;ctx.textAlign="center";ctx.textBaseline="middle";
   ctx.font="bold 74px Arial";ctx.fillText(text,384,sub?62:90,730);
   if(sub){ctx.font="bold 34px Arial";ctx.fillText(sub,384,135,730);}
   const texture=new CanvasTexture(canvas);texture.colorSpace=SRGBColorSpace;texture.anisotropy=4;textures[kind as TrafficKind]=texture;
  }
  const lights:FleetLights={
   red:new MeshBasicMaterial({color:"#ee283c",toneMapped:false}),
   blue:new MeshBasicMaterial({color:"#1555ff",toneMapped:false}),
   green:new MeshBasicMaterial({color:"#2aff84",toneMapped:false}),
   white:new MeshBasicMaterial({color:"#fff3df",toneMapped:false}),
  };
  const headlights=Array.from({length:6},()=>new MeshBasicMaterial({color:"#b8aa85",toneMapped:false}));
  return {textures,lights,headlights};
 },[]);
 useEffect(()=>()=>{assets.headlights.forEach(m=>m.dispose());Object.values(assets.lights).forEach(m=>m.dispose());Object.values(assets.textures).forEach(t=>t.dispose());},[assets]);
 useFrame(({camera,clock})=>{
  const mode=useGameStore.getState().mode;
  const p=mode==="drive"||mode==="street"?useGameStore.getState().playerPosition:[camera.position.x,camera.position.y,camera.position.z];
  const visible=mode==="aerial"?[]:nearbyTraffic(p[0],p[2],clock.elapsedTime,TRAFFIC_RADIUS);
  const phase=Math.floor(clock.elapsedTime*4)%2===0;
  assets.lights.red.color.set(phase?"#ff3049":"#741821");assets.lights.blue.color.set(phase?"#182260":"#348dff");
  assets.lights.green.color.set(phase?"#2aff84":"#175a35");assets.lights.white.color.set(phase?"#bfb4a3":"#fffdf5");
  const next=visible.slice(0,6).map(c=>({kind:c.kind,color:c.color}) as Assignment|null);
  while(next.length<6)next.push(null);
  if(next.some((a,i)=>!same(a,assigned.current[i]))){assigned.current=next;setModels(next);}
  for(let i=0;i<roots.current.length;i++){
   const root=roots.current[i],car=visible[i];if(!root)continue;
   root.visible=!!car&&same(models[i],next[i]);if(!car)continue;
   assets.headlights[i].color.set(passingHeadlightHigh(car,p[0],p[2])?"#ffffff":"#b8aa85");
   const y=carGroundHeight(car.x,car.z)+.07,half=Math.min(3,TRAFFIC_FLEET[car.kind].length*.38);
   const ahead=westTerrainSurface(car.x-Math.sin(car.yaw)*half,car.z-Math.cos(car.yaw)*half);
   const behind=westTerrainSurface(car.x+Math.sin(car.yaw)*half,car.z+Math.cos(car.yaw)*half);
   root.position.set(car.x,y,car.z);root.rotation.set(Math.atan2(ahead-behind,2*half),car.yaw,0,"YXZ");
  }
 });
 return <><WestTrafficAudio/>{models.map((model,i)=><group key={i} ref={g=>{roots.current[i]=g;}} visible={false}>
  {model&&<TrafficModel key={model.kind+model.color} kind={model.kind} color={model.color} lights={assets.lights} headlight={assets.headlights[i]} label={assets.textures[model.kind]}/>}
 </group>)}</>;
});
