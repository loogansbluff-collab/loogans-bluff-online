"use client";
import {useEffect,useRef} from "react";
import {useFrame} from "@react-three/fiber";
import {HORN_TRIGGER,hornProfile,hornVolume,approachingTraffic} from "@/lib/trafficPassingSignals";
import {nearbyTraffic} from "@/lib/westTraffic";
import {useGameStore} from "@/state/gameStore";
type Channel={osc:OscillatorNode;gain:GainNode;pan:StereoPannerNode};
type AudioState={context:AudioContext;siren:Channel;animal:Channel;horn:Channel};
function channel(ctx:AudioContext,wave:OscillatorType,frequency:number,filter:number):Channel{
 const osc=ctx.createOscillator(),gain=ctx.createGain(),pan=ctx.createStereoPanner(),tone=ctx.createBiquadFilter();
 osc.type=wave;osc.frequency.value=frequency;gain.gain.value=0;tone.type="lowpass";tone.frequency.value=filter;
 osc.connect(tone).connect(gain).connect(pan).connect(ctx.destination);osc.start();
 return {osc,gain,pan};
}
// A bounded pool of original synthesized effects. Audio is unlocked by gameplay input,
// fades with distance, and never builds a sound source per highway vehicle.
export default function WestTrafficAudio(){
 const audio=useRef<AudioState|null>(null);
 const passes=useRef(new Map<string,{start:number;last:number;distance:number}>());
 useEffect(()=>{
  const unlock=()=>{
   if(!["street","drive"].includes(useGameStore.getState().mode))return;
   try{
    if(!audio.current){
     const context=new AudioContext();
     audio.current={context,siren:channel(context,"triangle",750,1600),animal:channel(context,"sawtooth",112,430),horn:channel(context,"sawtooth",400,1350)};
    }
    if(audio.current.context.state==="suspended")void audio.current.context.resume().catch(()=>{});
   }catch{}
  };
  window.addEventListener("keydown",unlock);window.addEventListener("pointerdown",unlock,{passive:true});
  return ()=>{window.removeEventListener("keydown",unlock);window.removeEventListener("pointerdown",unlock);if(audio.current)void audio.current.context.close().catch(()=>{});audio.current=null;};
 },[]);
 useFrame(({camera,clock})=>{
  const a=audio.current;if(!a||a.context.state!=="running")return;
  const mode=useGameStore.getState().mode,active=mode==="street"||mode==="drive";
  const t=a.context.currentTime,p=useGameStore.getState().playerPosition;
  const traffic=active?nearbyTraffic(p[0],p[2],clock.elapsedTime,140):[];
  // One horn voice, selected by loudest pass. No per-vehicle audio nodes.
  let hornGain=0,hornHz=400,hornPan=0;
  for(const car of traffic){
   const dx=car.x-p[0],dz=car.z-p[2],d=Math.hypot(dx,dz),ahead=approachingTraffic(car,p[0],p[2]);
   let entry=passes.current.get(car.id);
   if(!entry){entry={start:-Infinity,last:t,distance:d};passes.current.set(car.id,entry);}
   const closing=d<entry.distance-.005;
   if(entry.start===-Infinity&&d<HORN_TRIGGER&&(closing||ahead>0))entry.start=t;
   entry.last=t;entry.distance=d;
   const gain=hornVolume(car.kind,t-entry.start,d);
   if(gain>hornGain){hornGain=gain;hornHz=hornProfile(car.kind).frequency;const m=camera.matrixWorld.elements;hornPan=Math.max(-.85,Math.min(.85,(dx*m[0]+dz*m[2])/Math.max(2,d)));}
  }
  for(const [id,entry] of passes.current)if(t-entry.last>3)passes.current.delete(id);
  a.horn.osc.frequency.setTargetAtTime(hornHz,t,.025);
  a.horn.gain.gain.setTargetAtTime(hornGain,t,.035);
  a.horn.pan.pan.setTargetAtTime(hornPan,t,.06);
  for(const [kind,c,radius] of [["ambulance",a.siren,140],["livestock",a.animal,32]] as const){
   const target=traffic.filter(x=>x.kind===kind).sort((x,y)=>Math.hypot(x.x-p[0],x.z-p[2])-Math.hypot(y.x-p[0],y.z-p[2]))[0];
   const dx=target?target.x-p[0]:0,dz=target?target.z-p[2]:0,d=target?Math.hypot(dx,dz):Infinity;
   const near=Math.max(0,1-d/radius),m=camera.matrixWorld.elements;
   const moo=(clock.elapsedTime%3.3)/1.15,gate=moo<1?Math.sin(Math.PI*moo)**2:0;
   const frequency=kind==="ambulance"?730+230*Math.sin(clock.elapsedTime*4.1):106+24*Math.sin(Math.PI*Math.min(1,moo)) + 3*Math.sin(clock.elapsedTime*39);
   c.osc.frequency.setTargetAtTime(frequency,t,.045);
   c.gain.gain.setTargetAtTime(kind==="ambulance"?.11*near*near:.10*near*near*gate,t,.08);
   c.pan.pan.setTargetAtTime(Math.max(-.85,Math.min(.85,(dx*m[0]+dz*m[2])/Math.max(2,d))),t,.08);
  }
 });
 return null;
}
