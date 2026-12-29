"use client";
import { useEffect,useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { enchantedForestBlend, witchRitualSite } from "@/lib/southAdventure";
import { useGameStore } from "@/state/gameStore";
type Layers={context:AudioContext;forest:AudioBufferSourceNode;witch:AudioBufferSourceNode;forestGain:GainNode;witchGain:GainNode;pan:StereoPannerNode};
export default function ForestAudio(){
 const layers=useRef<Layers|null>(null),starting=useRef(false);
 useEffect(()=>{
   let disposed=false,context:AudioContext|null=null;
   const start=async()=>{
    if(useGameStore.getState().mode!=="street"||disposed)return;
    if(layers.current){if(layers.current.context.state==="suspended")void layers.current.context.resume().catch(()=>{});return;}
    if(starting.current)return;starting.current=true;
    try{
     const a=new AudioContext();context=a;await a.resume();
     const buffers=await Promise.all(["/audio/enchanted-forest.mp3","/audio/witch-cauldron.mp3"].map(async url=>{
       const response=await fetch(url);if(!response.ok)throw new Error("Forest audio unavailable");return a.decodeAudioData(await response.arrayBuffer());
     }));
     if(disposed){void a.close().catch(()=>{});return;}
     const forest=a.createBufferSource(),witch=a.createBufferSource(),forestGain=a.createGain(),witchGain=a.createGain(),pan=a.createStereoPanner();
     forest.buffer=buffers[0];witch.buffer=buffers[1];forest.loop=true;witch.loop=true;
     forestGain.gain.value=0;witchGain.gain.value=0;
     forest.connect(forestGain).connect(a.destination);witch.connect(witchGain).connect(pan).connect(a.destination);
     forest.start();witch.start();layers.current={context:a,forest,witch,forestGain,witchGain,pan};
    }catch{if(context&&context.state!=="closed")void context.close().catch(()=>{});starting.current=false;}
   };
   // Browser autoplay policy: sound starts after normal game input, never on the homepage.
   const trigger=()=>{void start();};
   window.addEventListener("pointerdown",trigger,{passive:true});window.addEventListener("keydown",trigger);
   return ()=>{disposed=true;window.removeEventListener("pointerdown",trigger);window.removeEventListener("keydown",trigger);if(context&&context.state!=="closed")void context.close().catch(()=>{});layers.current=null;starting.current=false;};
 },[]);
 useFrame(({camera})=>{
   const a=layers.current;if(!a||a.context.state!=="running")return;
   const m=useGameStore.getState().mode==="street"?enchantedForestBlend(camera.position.x,camera.position.z):0;
   const dx=witchRitualSite.x-camera.position.x,dz=witchRitualSite.z-camera.position.z,d=Math.hypot(dx,dz);
   const near=Math.max(0,1-d/24),time=a.context.currentTime;
   a.forestGain.gain.setTargetAtTime(.45*m,time,.28);
   a.witchGain.gain.setTargetAtTime(.44*m*near*near,time,.22);
   const e=camera.matrixWorld.elements;
   a.pan.pan.setTargetAtTime(Math.max(-.85,Math.min(.85,(dx*e[0]+dz*e[2])/Math.max(2,d))),time,.2);
 });
 return null;
}
