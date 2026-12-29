"use client";

import { useEffect,useMemo,useRef } from "react";
import { useFrame,useThree } from "@react-three/fiber";
import { AmbientLight,BufferGeometry,Color,DirectionalLight,DoubleSide,Float32BufferAttribute,FogExp2,Group,LineBasicMaterial,LineSegments,MeshBasicMaterial,Object3D,SpotLight,Vector3 } from "three";
import { westWeather } from "@/lib/westHighway";
import { advanceStormBurst,makeStormBurst,clearWestLightning,stormBoltSegments,stormLightningColor,stormLightningPulse,westLightningVisual } from "@/lib/westStormLightning";
import { forestWeather,enchantedForestBlend,mountainWalkingLight } from "@/lib/southAdventure";
import { useGameStore } from "@/state/gameStore";

const COUNT=720;
type RainParticle={x:number;y:number;z:number;speed:number;length:number};
function makeRain(){
  let n=3217;const random=()=>((n=(Math.imul(n,1664525)+1013904223)>>>0)/4294967296);
  const drops:RainParticle[]=Array.from({length:COUNT},()=>({x:(random()-.5)*30,y:random()*21-5,z:(random()-.5)*30,speed:13+random()*10,length:.30+random()*.48}));
  const g=new BufferGeometry();g.setAttribute("position",new Float32BufferAttribute(new Float32Array(COUNT*6),3));
  return {drops,g,random};
}

// A pair of inexpensive ribbon meshes: sharp bright core and softer coloured halo.
function boltRibbon(geometry:BufferGeometry,seed:number,scale:number){
  const vertices:number[]=[];
  for(const s of stormBoltSegments(seed)){
    const dx=s.bx-s.ax,dy=s.by-s.ay,len=Math.max(1,Math.hypot(dx,dy));
    const x=-dy/len*s.width*scale,y=dx/len*s.width*scale;
    vertices.push(s.ax+x,s.ay+y,0,s.ax-x,s.ay-y,0,s.bx+x,s.by+y,0,
      s.bx+x,s.by+y,0,s.ax-x,s.ay-y,0,s.bx-x,s.by-y,0);
  }
  geometry.setAttribute("position",new Float32BufferAttribute(vertices,3));
  geometry.computeBoundingSphere();
}
type WeatherAudio={context:AudioContext;source:AudioBufferSourceNode;rain:GainNode;rumble:GainNode};
function weatherAudio():WeatherAudio{
  const context=new AudioContext(),source=context.createBufferSource();
  const buffer=context.createBuffer(1,context.sampleRate*4,context.sampleRate),data=buffer.getChannelData(0);
  let seed=9183;for(let i=0;i<data.length;i++){seed=(Math.imul(seed,1664525)+1013904223)>>>0;data[i]=seed/4294967296*2-1;}
  source.buffer=buffer;source.loop=true;
  const high=context.createBiquadFilter();high.type="highpass";high.frequency.value=720;
  const low=context.createBiquadFilter();low.type="lowpass";low.frequency.value=4200;
  const rain=context.createGain();rain.gain.value=0;
  source.connect(high);high.connect(low);low.connect(rain);rain.connect(context.destination);
  const thunderFilter=context.createBiquadFilter();thunderFilter.type="lowpass";thunderFilter.frequency.value=105;
  const rumble=context.createGain();rumble.gain.value=0;source.connect(thunderFilter);thunderFilter.connect(rumble);rumble.connect(context.destination);
  source.start();void context.resume().catch(()=>{});
  return {context,source,rain,rumble};
}

// Lighting is local to the mountain walk. No real-time shadow maps or full
// screen flashes; town and the original river remain exactly as before.
export default function SouthWeather(){
  const {scene}=useThree();
  const ambient=useRef<AmbientLight>(null),sun=useRef<DirectionalLight>(null),lamp=useRef<SpotLight>(null),rain=useRef<LineSegments>(null),rainMaterial=useRef<LineBasicMaterial>(null);
  const target=useMemo(()=>new Object3D(),[]),fog=useMemo(()=>new FogExp2("#142229",0),[]);
  const streaks=useMemo(makeRain,[]);
  const bolt=useRef<Group>(null),boltCore=useRef<MeshBasicMaterial>(null),boltHalo=useRef<MeshBasicMaterial>(null);
  const boltMeshes=useMemo(()=>({core:new BufferGeometry(),halo:new BufferGeometry()}),[]);
  const strike=useRef(makeStormBurst());
  const flashColor=useMemo(()=>new Color(),[]),white=useMemo(()=>new Color("#ffffff"),[]);
  const magicTint=useMemo(()=>new Color("#d0d8f6"),[]),magicSun=useMemo(()=>new Color("#d3c5ef"),[]),magicFog=useMemo(()=>new Color("#172137"),[]);
  const direction=useRef(new Vector3()),weather=useRef(0),enchanted=useRef(0),overcast=useRef(0),rainWest=useRef(0),audio=useRef<WeatherAudio|null>(null);
  useEffect(()=>{
    const old=scene.fog;scene.fog=fog;
    const start=()=>{
      if(!["street","flight","drive"].includes(useGameStore.getState().mode))return;
      if(audio.current){if(audio.current.context.state==="suspended")void audio.current.context.resume().catch(()=>{});return;}
      try{audio.current=weatherAudio();}catch{/* Unsupported audio devices remain silent. */}
    };
    window.addEventListener("pointerdown",start,{passive:true});window.addEventListener("keydown",start);
    return ()=>{
      window.removeEventListener("pointerdown",start);window.removeEventListener("keydown",start);
      if(scene.fog===fog)scene.fog=old;
      streaks.g.dispose();boltMeshes.core.dispose();boltMeshes.halo.dispose();clearWestLightning();
      if(audio.current){try{audio.current.source.stop();void audio.current.context.close().catch(()=>{});}catch{}audio.current=null;}
    };
  },[scene,fog,streaks,boltMeshes]);
  useFrame(({camera,clock},delta)=>{
    const dt=Math.min(.08,delta),mode=useGameStore.getState().mode,active=mode==="street"||mode==="flight"||mode==="drive";
    const west=westWeather(camera.position.x);
    const wanted=active?forestWeather(camera.position.x,camera.position.z)*(1-west.west):0;
    overcast.current+=((active?west.overcast:0)-overcast.current)*Math.min(1,dt*2);
    rainWest.current+=((active?west.rain:0)-rainWest.current)*Math.min(1,dt*2);
    weather.current+=(wanted-weather.current)*Math.min(1,dt*3);
    enchanted.current+=((active?enchantedForestBlend(camera.position.x,camera.position.z):0)-enchanted.current)*Math.min(1,dt*2.5);
    const m=enchanted.current,w=weather.current*(1-m),o=overcast.current,r=Math.max(w,rainWest.current),time=clock.elapsedTime,cycle=time%23;
    // Strike shortly after entering the rain, in the middle, and near the
    // far edge. A parked aircraft does not consume the flight burst.
    const event=strike.current,storm=active&&west.rain>.08?west.storm:-1;
    const enteredRain=west.rain>.27&&rainWest.current>.24;
    const eligible=mode!=="flight"||westLightningVisual.flightAirborne;
    if(bolt.current&&advanceStormBurst(event,storm,west.stormProgress,enteredRain,eligible,time)){
      const seed=7351+storm*1879+event.serial*709;
      boltRibbon(boltMeshes.core,seed,1.25);boltRibbon(boltMeshes.halo,seed,3.7);
      camera.getWorldDirection(direction.current);
      const d=direction.current;d.y=0;if(d.lengthSq()<.001)d.set(-1,0,0);d.normalize();
      const sideways=(event.serial%2===0?-1:1)*94;
      bolt.current.position.set(camera.position.x+d.x*540-d.z*sideways,camera.position.y+5,camera.position.z+d.z*540+d.x*sideways);
      bolt.current.rotation.set(0,Math.atan2(-d.x,-d.z),0);
      westLightningVisual.color=stormLightningColor(storm);
    }
    const age=time-event.started,pulse=storm>=0?stormLightningPulse(age):stormLightningPulse(Infinity);
    westLightningVisual.flash=pulse.flash;westLightningVisual.shake=pulse.shake;westLightningVisual.age=pulse.flash>0?age:0;
    flashColor.set(westLightningVisual.color);
    if(bolt.current)bolt.current.visible=pulse.bolt>.005;
    if(boltCore.current){boltCore.current.color.copy(flashColor).lerp(white,.24);boltCore.current.opacity=pulse.bolt;}
    if(boltHalo.current){boltHalo.current.color.copy(flashColor);boltHalo.current.opacity=pulse.bolt*.22;}
    const lightning=cycle<.23?Math.sin(Math.PI*cycle/.23)*.40:0;
    if(ambient.current){ambient.current.intensity=((.8*(1-w)+.105*w+lightning*w)*(1-.22*o)+pulse.flash*.48)*(1-m)+.70*m;ambient.current.color.copy(white).lerp(flashColor,pulse.flash*.48).lerp(magicTint,m);}
    if(sun.current){sun.current.intensity=((1*(1-w)+.10*w+lightning*w*.45)*(1-.92*o)+pulse.flash*.42)*(1-m)+.42*m;sun.current.color.copy(white).lerp(flashColor,pulse.flash*.65).lerp(magicSun,m);}
    fog.color.set(w>.05?"#142229":"#b3bec6").lerp(magicFog,m);
    fog.density=w*.032+m*.019+rainWest.current*.0015;
    if(lamp.current){
      // The storm fades to magic, not to total darkness. Keep the original
      // automatic walking light on in both regions; the L-key lamp remains separate.
      const intensity=mountainWalkingLight(w,m);
      lamp.current.visible=intensity>2.2&&mode==="street";
      lamp.current.intensity=intensity;
      lamp.current.position.copy(camera.position);lamp.current.position.y-=.16;
      camera.getWorldDirection(direction.current);
      target.position.copy(camera.position).addScaledVector(direction.current,18);
      target.updateMatrixWorld();
    }
    if(rain.current&&rainMaterial.current){
      rain.current.visible=r>.015;
      rainMaterial.current.opacity=.34*r;
      if(r>.015){
        rain.current.position.copy(camera.position);
        const attr=streaks.g.attributes.position;
        streaks.drops.forEach((d,i)=>{
          d.y-=d.speed*dt;d.x+=dt*.95;d.z+=dt*.38;
          if(d.y<-6){d.y=15+streaks.random()*2;d.x=(streaks.random()-.5)*30;d.z=(streaks.random()-.5)*30;}
          if(d.x>15)d.x-=30;if(d.z>15)d.z-=30;
          attr.setXYZ(i*2,d.x,d.y,d.z);attr.setXYZ(i*2+1,d.x-.07,d.y+d.length,d.z-.035);
        });
        attr.needsUpdate=true;
      }
    }
    const a=audio.current;
    if(a&&a.context.state==="running"){
      const now=a.context.currentTime;
      a.rain.gain.setTargetAtTime(.075*r,now,.13);
      const thunder=cycle>.55&&cycle<4.7?Math.pow(Math.sin(Math.PI*(cycle-.55)/4.15),2):0;
      const westThunder=age>.35&&age<3.5?Math.sin(Math.PI*(age-.35)/3.15)**2:0;
      a.rumble.gain.setTargetAtTime(w*(.035+.16*thunder)+rainWest.current*.16*westThunder,now,.4);
    }
  });
  return <>
    <ambientLight ref={ambient} intensity={.8}/>
    <directionalLight ref={sun} position={[20,30,10]} intensity={1}/>
    <primitive object={target}/>
    <spotLight ref={lamp} target={target} color="#ecf1da" intensity={0} distance={31} angle={.37} penumbra={.58} decay={2} visible={false}/>
    <group ref={bolt} visible={false}>
      <mesh geometry={boltMeshes.halo} raycast={()=>null}><meshBasicMaterial ref={boltHalo} transparent opacity={0} depthWrite={false} side={DoubleSide} fog={false} toneMapped={false}/></mesh>
      <mesh geometry={boltMeshes.core} position={[0,0,.04]} raycast={()=>null}><meshBasicMaterial ref={boltCore} transparent opacity={0} depthWrite={false} side={DoubleSide} fog={false} toneMapped={false}/></mesh>
    </group>
    <lineSegments ref={rain} geometry={streaks.g} frustumCulled={false} visible={false} raycast={()=>null}>
      <lineBasicMaterial ref={rainMaterial} color="#becdd3" transparent opacity={0} depthWrite={false}/>
    </lineSegments>
  </>;
}
