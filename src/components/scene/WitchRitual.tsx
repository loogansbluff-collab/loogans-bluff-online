"use client";
import { useFrame } from "@react-three/fiber";
import { useMemo,useRef,useEffect,useState } from "react";
import { AdditiveBlending,BufferGeometry,Float32BufferAttribute,Group,Mesh,Object3D,ShaderMaterial,Vector2,Vector3 } from "three";
import ForestSpeechBubble from "./ForestSpeechBubble";
import { useGameStore } from "@/state/gameStore";
import { witchRitualSite,witchBodySite,witchWarnings,witchFarewells,advanceWitchEncounter,emptyWitchEncounter,type WitchGreeting,WITCH_LOCAL_X,WITCH_LOCAL_Z } from "@/lib/southAdventure";

const skin="#8ba86a",robe="#24212f",trim="#59415b";
const count=54;
export default function WitchRitual(){
  const character=useGameStore(s=>s.testCharacter),mode=useGameStore(s=>s.mode);
  const [greeting,setGreeting]=useState<WitchGreeting|null>(null),encounter=useRef(emptyWitchEncounter);
  const actor=useRef<Group>(null);
  const restYaw=Math.atan2(-WITCH_LOCAL_X,-WITCH_LOCAL_Z);
  const root=useRef<Group>(null),head=useRef<Group>(null),arm=useRef<Group>(null),other=useRef<Group>(null),tip=useRef<Object3D>(null),liquid=useRef<ShaderMaterial>(null);
  const bubbles=useRef<(Mesh|null)[]>([]);
  const sparks=useMemo(()=>{const g=new BufferGeometry();g.setAttribute("position",new Float32BufferAttribute(new Float32Array(count*3),3));g.setAttribute("aLife",new Float32BufferAttribute(new Float32Array(count),1));return g;},[]);
  const uniforms=useMemo(()=>({uTime:{value:0}}),[]);
  const start=useMemo(()=>new Vector3(),[]),end=useMemo(()=>new Vector3(0,1.13,0),[]);
  const potShape=useMemo(()=>[
    [.38,.15],[.53,.19],[.68,.34],[.78,.61],[.76,.84],[.68,1.00],[.66,1.10],[.71,1.13],[.76,1.10],[.75,1.04],[.68,1.02],[.61,.80],[.59,.43],[.42,.25],
  ].map(([x,y])=>new Vector2(x,y)),[]);
  useEffect(()=>()=>sparks.dispose(),[sparks]);
  useFrame(({clock,camera},delta)=>{
    const d=Math.hypot(camera.position.x-witchBodySite.x,camera.position.z-witchBodySite.z);
    const next=advanceWitchEncounter(encounter.current,camera.position.x,camera.position.z,useGameStore.getState().mode==="street",clock.elapsedTime);
    if(next.greeting!==encounter.current.greeting)setGreeting(next.greeting);
    encounter.current=next;
    if(!root.current||d>55)return;
    // Face the actual player position from either side of the ritual.
    // While quiet, return to tending the cauldron without moving her feet.
    let headTurn=0;
    if(actor.current){
      const yaw=next.greeting?Math.atan2(camera.position.x-witchBodySite.x,camera.position.z-witchBodySite.z)-witchRitualSite.yaw:restYaw;
      const shortest=(a:number)=>Math.atan2(Math.sin(a),Math.cos(a));
      const difference=shortest(yaw-actor.current.rotation.y);
      actor.current.rotation.y+=difference*(1-Math.exp(-Math.min(.1,delta)*16));
      if(next.greeting)headTurn=Math.max(-.65,Math.min(.65,shortest(yaw-actor.current.rotation.y)));
    }
    const t=clock.elapsedTime, cycle=t%4.4,wave=Math.sin(Math.PI*Math.min(1,cycle/2.25));
    if(arm.current){arm.current.rotation.x=-.95-wave*.7;arm.current.rotation.z=-.13+Math.sin(t*3.3)*.19*wave;}
    if(other.current){other.current.rotation.x=-.38-.55*wave;other.current.rotation.z=.34+wave*.25;}
    if(head.current){head.current.rotation.z=.06*Math.sin(t*1.8);head.current.rotation.y=next.greeting?headTurn:.10*Math.sin(t*.8);}
    if(liquid.current)liquid.current.uniforms.uTime.value=t;
    bubbles.current.forEach((b,i)=>{if(!b)return;const phase=(t*(.48+(i%4)*.09)+i*.311)%1,ang=i*2.399+t*.7,r=.12+.44*((i*17)%19)/19;
      b.position.set(Math.cos(ang)*r,1.035+Math.sin(phase*Math.PI)*.19,Math.sin(ang)*r);b.scale.setScalar(.027+.047*Math.sin(phase*Math.PI));b.visible=phase>.08&&phase<.92;});
    if(tip.current){tip.current.getWorldPosition(start);root.current.worldToLocal(start);}
    const pos=sparks.attributes.position,life=sparks.attributes.aLife;
    for(let i=0;i<count;i++){
      const q=(cycle-.63-(i%18)*.044)/1.12;
      if(q<0||q>1){life.setX(i,0);continue;}
      const bend=Math.sin(Math.PI*q),ring=i*2.399;
      pos.setXYZ(i,start.x+(end.x-start.x)*q+Math.cos(ring+t*2)*bend*.22,start.y+(end.y-start.y)*q+bend*(.45+(i%3)*.13),start.z+(end.z-start.z)*q+Math.sin(ring+t*2)*bend*.24);
      life.setX(i,Math.sin(Math.PI*q));
    }
    pos.needsUpdate=true;life.needsUpdate=true;
  });
  return <group ref={root} position={[witchRitualSite.x,witchRitualSite.y,witchRitualSite.z]} rotation={[0,witchRitualSite.yaw,0]}>
    {/* Cast iron cauldron, thick rim, three iron feet and a glowing bed of embers. */}
    {Array.from({length:7},(_,i)=>{const a=i*Math.PI*2/7;return <mesh key={i} position={[Math.cos(a)*.48,.09,Math.sin(a)*.48]} scale={[.29,.14,.25]}><dodecahedronGeometry args={[1,0]}/><meshStandardMaterial color={i%2?"#462b2a":"#70472e"} emissive="#bd431e" emissiveIntensity={.25}/></mesh>;})}
    {Array.from({length:3},(_,i)=>{const a=i*Math.PI*2/3;return <mesh key={i} position={[Math.cos(a)*.45,.16,Math.sin(a)*.45]} rotation={[0,-a,.13]}><cylinderGeometry args={[.09,.13,.32,8]}/><meshStandardMaterial color="#33353a" metalness={.65}/></mesh>;})}
    <mesh><latheGeometry args={[potShape,40]}/><meshStandardMaterial color="#20252c" metalness={.67} roughness={.56} side={2}/></mesh>
    <mesh position={[0,1.1,0]} rotation={[-Math.PI/2,0,0]}><torusGeometry args={[.705,.054,8,40]}/><meshStandardMaterial color="#4a504c" metalness={.59} roughness={.4}/></mesh>
    {[-1,1].map(side=><mesh key={side} position={[side*.77,.76,0]} rotation={[0,Math.PI/2,0]}><torusGeometry args={[.16,.038,8,18]}/><meshStandardMaterial color="#5c5750" metalness={.65}/></mesh>)}
    <mesh position={[0,1.037,0]} rotation={[-Math.PI/2,0,0]}>
      <circleGeometry args={[.65,56]}/><shaderMaterial ref={liquid} uniforms={uniforms} side={2} vertexShader={`varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`} fragmentShader={`uniform float uTime;varying vec2 vUv;void main(){vec2 p=vUv-.5;float r=length(p),a=atan(p.y,p.x);float s=sin(a*5.-r*24.+uTime*2.7+sin(r*39.-uTime*1.9)*.8);float v=smoothstep(-.45,.6,s);vec3 c=mix(vec3(.19,.095,.035),vec3(.25,.54,.075),v);c+=vec3(.14,.21,.04)*pow(max(0.,sin(a*5.-r*29.+uTime*2.9)),8.);c*=1.-.25*smoothstep(.34,.5,r);gl_FragColor=vec4(c,1.);#include <colorspace_fragment>\n}`.replace("#include","\n#include")}/>
    </mesh>
    {Array.from({length:18},(_,i)=><mesh key={i} ref={b=>{bubbles.current[i]=b;}}><sphereGeometry args={[1,9,6]}/><meshStandardMaterial color={i%3===0?"#a98843":"#8acb4a"} emissive="#789a32" emissiveIntensity={.18} roughness={.25}/></mesh>)}
    <pointLight position={[0,1.3,0]} color="#8dcd54" intensity={5} distance={5} decay={2}/>
    {/* Original crooked witch, centered on the ring and facing approaching players. */}
    <group ref={actor} position={[WITCH_LOCAL_X,0,WITCH_LOCAL_Z]} rotation={[0,restYaw,0]}>
      <mesh position={[0,.51,0]}><coneGeometry args={[.48,1.08,12]}/><meshStandardMaterial color={robe} emissive={robe} emissiveIntensity={.14} roughness={.95}/></mesh>
      <mesh position={[0,1.13,0]}><capsuleGeometry args={[.26,.48,5,12]}/><meshStandardMaterial color={robe} emissive={robe} emissiveIntensity={.18}/></mesh>
      <mesh position={[0,.9,0]}><cylinderGeometry args={[.26,.29,.13,14]}/><meshStandardMaterial color={trim}/></mesh>
      <mesh position={[0,.9,.27]}><boxGeometry args={[.14,.12,.06]}/><meshStandardMaterial color="#a68b48" metalness={.65}/></mesh>
      {[-1,1].map(side=><mesh key={side} position={[side*.18,.1,.12]}><boxGeometry args={[.2,.18,.38]}/><meshStandardMaterial color="#29252a"/></mesh>)}
      <group ref={head} position={[0,1.68,.025]}>
        <mesh scale={[.86,1.12,.88]}><sphereGeometry args={[.255,14,11]}/><meshStandardMaterial color={skin} emissive={skin} emissiveIntensity={.25}/></mesh>
        <mesh position={[0,-.025,.255]} rotation={[.65,0,0]}><coneGeometry args={[.105,.30,9]}/><meshStandardMaterial color={skin} emissive={skin} emissiveIntensity={.22}/></mesh>
        <mesh position={[0,-.137,.185]}><sphereGeometry args={[.083,9,7]}/><meshStandardMaterial color={skin} emissive={skin} emissiveIntensity={.18}/></mesh>
        {[-1,1].map(side=><group key={side}>
          <mesh position={[side*.091,.061,.209]}><sphereGeometry args={[.045,9,7]}/><meshBasicMaterial color="#e3ddad"/></mesh>
          <mesh position={[side*.091,.061,.244]}><sphereGeometry args={[.021,7,5]}/><meshBasicMaterial color="#272332"/></mesh>
          <mesh position={[side*.09,.116,.21]} rotation={[0,0,side*.4]}><boxGeometry args={[.13,.032,.04]}/><meshStandardMaterial color="#38313a"/></mesh>
          <mesh position={[side*.206,-.07,-.015]} scale={[.085,.32,.15]}><sphereGeometry args={[1,9,8]}/><meshStandardMaterial color="#9b9699" roughness={.95}/></mesh>
        </group>)}
        <mesh position={[0,-.095,.215]} rotation={[0,0,.14]}><boxGeometry args={[.14,.024,.032]}/><meshStandardMaterial color="#3c362e"/></mesh>
        <mesh position={[.091,-.035,.282]}><sphereGeometry args={[.022,7,5]}/><meshStandardMaterial color="#59693f"/></mesh>
        <mesh position={[0,.22,0]} rotation={[-.08,0,.1]}><cylinderGeometry args={[.43,.47,.055,24]}/><meshStandardMaterial color="#24202f" emissive="#282235" emissiveIntensity={.15}/></mesh>
        <mesh position={[.02,.47,0]} rotation={[0,0,-.17]}><coneGeometry args={[.30,.56,20]}/><meshStandardMaterial color="#2e273b" emissive="#352942" emissiveIntensity={.15}/></mesh>
        <mesh position={[.015,.29,0]}><cylinderGeometry args={[.263,.29,.075,20]}/><meshStandardMaterial color="#70545b"/></mesh>
      </group>
      <group ref={arm} position={[.25,1.42,0]}>
        <mesh position={[0,-.22,0]}><capsuleGeometry args={[.105,.31,4,8]}/><meshStandardMaterial color={robe} emissive={robe} emissiveIntensity={.14}/></mesh>
        <mesh position={[0,-.48,0]}><sphereGeometry args={[.095,9,7]}/><meshStandardMaterial color={skin} emissive={skin} emissiveIntensity={.18}/></mesh>
        <group position={[0,-.48,.06]} rotation={[Math.PI/2,0,.08]}>
          <mesh position={[0,.31,0]}><cylinderGeometry args={[.022,.045,.65,7]}/><meshStandardMaterial color="#65462e"/></mesh>
          <mesh position={[0,.65,0]}><octahedronGeometry args={[.056]}/><meshBasicMaterial color="#e9cfff" toneMapped={false}/></mesh>
          <object3D ref={tip} position={[0,.66,0]}/>
        </group>
      </group>
      {greeting&&mode==="street"&&<ForestSpeechBubble position={[0,2.48,0]} text={(greeting==="arrival"?witchWarnings:witchFarewells)[character]} tone="witch"/>}
      <group ref={other} position={[-.25,1.42,0]}><mesh position={[0,-.24,0]}><capsuleGeometry args={[.11,.32,4,8]}/><meshStandardMaterial color={robe}/></mesh><mesh position={[0,-.49,0]}><sphereGeometry args={[.105,9,7]}/><meshStandardMaterial color={skin} emissive={skin} emissiveIntensity={.18}/></mesh></group>
    </group>
    <points geometry={sparks} frustumCulled={false} raycast={()=>null}>
      <shaderMaterial transparent depthWrite={false} blending={AdditiveBlending} toneMapped={false} vertexShader={`attribute float aLife;varying float vLife;void main(){vLife=aLife;vec4 p=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*p;gl_PointSize=aLife>0.?clamp(58./max(1.,-p.z),2.,12.):0.;}`} fragmentShader={`varying float vLife;void main(){float d=length(gl_PointCoord-.5)*2.;float a=exp(-d*d*7.)*vLife;gl_FragColor=vec4(mix(vec3(.58,.92,.38),vec3(1.,.88,1.),exp(-d*d*30.)),a);}`}/>
    </points>
  </group>;
}
