"use client";

import { useFrame,useThree } from "@react-three/fiber";
import { useEffect,useMemo,useRef } from "react";
import { CanvasTexture,Group,MathUtils,PerspectiveCamera,SRGBColorSpace,Vector3 } from "three";
import { useGameStore } from "@/state/gameStore";
import { COMPASS_LABELS, compassPoint, headingDegreesText, headingLabel, normalizeHeading } from "@/lib/compass";
import { gyroExitPoint,gyros } from "@/lib/gyroBoarding";
import { getWestAirportAircraftPose,setWestAirportAircraftPose,overWestAirportApron } from "@/lib/westWorld";
import { createGyroEngineAudio,type GyroEngineAudio } from "@/lib/gyroEngineAudio";
import { requestGameMouseLock } from "@/lib/gameMouseLock";
import { southLandHeight } from "@/lib/southAdventure";
import { forestMountainHeight } from "./ForestLandscape";
import { townData } from "@/data/town";

const bounds={west:-635,east:638,north:-700,south:850,ceiling:340};
const takeoffAltitude=22,parkedY=1.78,landingRate=60;
const flightFuelSeconds=2*60+50;
const clamp=MathUtils.clamp;
const flightKeys=new Set(["KeyW","KeyS","KeyA","KeyD"]);
type Stage="parked"|"takeoff"|"airborne"|"recovery"|"landing";
type Telemetry={speed:number;heading:number;pitch:number;stage:Stage;overApron:boolean;fuelSeconds:number};
const floorAt=(x:number,z:number)=>Math.max(0,forestMountainHeight(x,z),southLandHeight(x,z))+22;
function limitFlight(x:number,z:number,y:number){
  return {x:clamp(x,bounds.west,bounds.east),z:clamp(z,bounds.north,bounds.south),y:clamp(y,0,bounds.ceiling)};
}

function makePanel(){
  const canvas=document.createElement("canvas");canvas.width=1200;canvas.height=390;
  const ctx=canvas.getContext("2d")!;
  const texture=new CanvasTexture(canvas);texture.colorSpace=SRGBColorSpace;texture.anisotropy=4;
  return {canvas,ctx,texture};
}
function drawPanel(ctx:CanvasRenderingContext2D,t:Telemetry,time:number){
  const w=1200,h=390;
  ctx.fillStyle="#20282c";ctx.fillRect(0,0,w,h);
  const gradient=ctx.createLinearGradient(0,0,0,h);gradient.addColorStop(0,"#485359");gradient.addColorStop(.13,"#22292d");gradient.addColorStop(1,"#12181b");ctx.fillStyle=gradient;ctx.fillRect(0,0,w,h);
  ctx.strokeStyle="#798185";ctx.lineWidth=7;ctx.strokeRect(12,12,w-24,h-24);
  ctx.font="bold 30px Arial";ctx.textAlign="center";ctx.fillStyle="#c5d2d6";ctx.fillText("BLUFF AVIATION  •  GYROCOPTER",w/2,46);
  function gauge(x:number,y:number,label:string,value:number,max:number,unit:string){
    const r=111;ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fillStyle="#101619";ctx.fill();ctx.lineWidth=8;ctx.strokeStyle="#7a858a";ctx.stroke();
    for(let i=0;i<=12;i++){
      const a=Math.PI*.75+Math.PI*1.5*i/12;
      const inner=i%3===0?r-21:r-13;ctx.beginPath();ctx.moveTo(x+Math.cos(a)*inner,y+Math.sin(a)*inner);ctx.lineTo(x+Math.cos(a)*(r-8),y+Math.sin(a)*(r-8));ctx.strokeStyle="#e4e8dc";ctx.lineWidth=i%3===0?4:2;ctx.stroke();
    }
    const angle=Math.PI*.75+Math.PI*1.5*clamp(value/max,0,1);ctx.lineWidth=5;ctx.strokeStyle="#ffb94b";ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+Math.cos(angle)*81,y+Math.sin(angle)*81);ctx.stroke();
    ctx.fillStyle="#afb7b8";ctx.beginPath();ctx.arc(x,y,9,0,Math.PI*2);ctx.fill();
    ctx.font="bold 28px Arial";ctx.fillStyle="#eef3e5";ctx.fillText(label,x,y-52);
    ctx.font="bold 30px monospace";ctx.fillStyle="#a4e1b4";ctx.fillText(Math.round(value)+" "+unit,x,y+66);
  }
  // Replace the altimeter and old sweep-style heading gauge with one readable compass.
  // The compass card rotates under a fixed aircraft and red heading index.
  gauge(215,182,"SPEED",t.speed*3.6,180,"km/h");
  const cx=600,cy=180,r=119;
  ctx.save();
  ctx.beginPath();ctx.arc(cx,cy,r,0,Math.PI*2);ctx.fillStyle="#172026";ctx.fill();
  ctx.lineWidth=8;ctx.strokeStyle="#7a858a";ctx.stroke();
  ctx.beginPath();ctx.arc(cx,cy,r-6,0,Math.PI*2);ctx.lineWidth=2;ctx.strokeStyle="#313c43";ctx.stroke();
  for(let degree=0;degree<360;degree+=5){
    const angle=degree-t.heading,major=degree%30===0;
    const inner=compassPoint(cx,cy,r-(major?23:13),angle),outer=compassPoint(cx,cy,r-7,angle);
    ctx.beginPath();ctx.moveTo(inner.x,inner.y);ctx.lineTo(outer.x,outer.y);
    ctx.strokeStyle="#dce5e7";ctx.lineWidth=major?3:1.5;ctx.stroke();
  }
  ctx.textAlign="center";ctx.textBaseline="middle";
  COMPASS_LABELS.forEach((label,i)=>{
    const point=compassPoint(cx,cy,r-43,i*45-t.heading);
    ctx.fillStyle=i===0?"#ff7770":"#edf2f4";
    ctx.font=i%2===0?"bold 27px Arial":"bold 19px Arial";
    ctx.fillText(label,point.x,point.y);
  });
  ctx.fillStyle="#ef4444";ctx.beginPath();ctx.moveTo(cx-9,cy-r+5);ctx.lineTo(cx+9,cy-r+5);ctx.lineTo(cx,cy-r+25);ctx.closePath();ctx.fill();
  // Fixed miniature aircraft, so straight ahead is always at the top.
  ctx.fillStyle="#f4cd72";ctx.beginPath();
  ctx.moveTo(cx,cy-31);ctx.lineTo(cx+5,cy-8);ctx.lineTo(cx+33,cy+6);ctx.lineTo(cx+33,cy+12);
  ctx.lineTo(cx+5,cy+3);ctx.lineTo(cx+4,cy+19);ctx.lineTo(cx+12,cy+25);ctx.lineTo(cx+12,cy+29);
  ctx.lineTo(cx,cy+25);ctx.lineTo(cx-12,cy+29);ctx.lineTo(cx-12,cy+25);ctx.lineTo(cx-4,cy+19);
  ctx.lineTo(cx-5,cy+3);ctx.lineTo(cx-33,cy+12);ctx.lineTo(cx-33,cy+6);ctx.lineTo(cx-5,cy-8);ctx.closePath();ctx.fill();
  ctx.fillStyle="#0b1115";ctx.fillRect(cx-57,cy+36,114,28);
  ctx.font="bold 23px monospace";ctx.fillStyle="#a4e1b4";
  ctx.fillText(headingDegreesText(t.heading)+" "+headingLabel(t.heading),cx,cy+50);
  ctx.restore();
  const fuelPercent=100*clamp(t.fuelSeconds/flightFuelSeconds,0,1);
  gauge(985,182,"FUEL",fuelPercent,100,"%");
  const remaining=Math.ceil(Math.max(0,t.fuelSeconds)),minutes=Math.floor(remaining/60),seconds=remaining%60;
  ctx.font="bold 20px monospace";ctx.fillStyle=t.fuelSeconds<=flightFuelSeconds*.1?"#ff8474":t.fuelSeconds<=flightFuelSeconds*.25?"#f2d68c":"#dbe6de";
  ctx.fillText(String(minutes).padStart(2,"0")+":"+String(seconds).padStart(2,"0"),985,216);
  const status=t.stage==="recovery"?"FUEL EMPTY • AUTO RETURN":t.stage==="landing"?(t.fuelSeconds<=0?"FUEL EMPTY • AUTO LANDING":"LANDING • W TO ABORT"):t.stage==="parked"?"READY FOR TAKEOFF":t.stage==="takeoff"?"LIFTING OFF":t.overApron?"AIRPORT • HOLD S TO LAND":t.fuelSeconds<=0?"FUEL EMPTY • RETURN TO AIRPORT":t.fuelSeconds<=flightFuelSeconds*.1?"CRITICAL FUEL • RETURN NOW":t.fuelSeconds<=flightFuelSeconds*.25?"LOW FUEL • RETURN TO AIRPORT":"FLIGHT MODE";
  ctx.fillStyle="#101719";ctx.fillRect(50,302,1100,60);
  ctx.fillStyle=Math.sin(time*5)>-.25?"#93e9ac":"#34664a";ctx.beginPath();ctx.arc(83,332,10,0,Math.PI*2);ctx.fill();
  ctx.font="bold 22px Arial";ctx.fillStyle="#a9d9b1";ctx.textAlign="left";ctx.fillText(status,106,340,420);
  ctx.textAlign="right";ctx.fillStyle="#f2d68c";ctx.font="bold 21px Arial";ctx.fillText("HOLD W TO FLY   RELEASE TO HOVER   S LAND ON PAD",1120,340,570);
}
export default function GyroFlightControls(){
  const {camera,gl}=useThree();
  const id=useGameStore(state=>state.flightId);
  const home=useMemo(()=>gyros.find(c=>c.id===id),[id]);
  const craft=useMemo(()=>home?getWestAirportAircraftPose(home):undefined,[home]);
  const cockpit=useRef<Group>(null),rotor=useRef<Group>(null),stick=useRef<Group>(null);
  const panel=useMemo(makePanel,[]);
  useEffect(()=>()=>panel.texture.dispose(),[panel]);
  const keys=useRef(new Set<string>()),heading=useRef(0),pitch=useRef(0),roll=useRef(0),speed=useRef(0),stage=useRef<Stage>("parked"),initialized=useRef(false),panelTimer=useRef(0);
  const position=useRef(new Vector3()),target=useRef(new Vector3());
  const fuelSeconds=useRef(flightFuelSeconds),fuelOut=useRef(false);
  const engineAudio=useRef<GyroEngineAudio|null>(null);
  const touch=useRef<{x:number;y:number}|null>(null);
  useEffect(()=>{
    if(!craft){useGameStore.setState({mode:"street",flightId:null});return;}
    position.current.set(craft.x,parkedY,craft.z);
    heading.current=craft.yaw+Math.PI;pitch.current=0;roll.current=0;speed.current=0;stage.current="parked";panelTimer.current=0;fuelSeconds.current=flightFuelSeconds;fuelOut.current=false;
    camera.rotation.order="YXZ";camera.position.copy(position.current);camera.rotation.set(0,heading.current,0,"YXZ");
    if(camera instanceof PerspectiveCamera){camera.fov=76;camera.near=.22;camera.far=2200;camera.updateProjectionMatrix();}
    initialized.current=true;
    const engine=createGyroEngineAudio();engineAudio.current=engine;
    const down=(e:KeyboardEvent)=>{
      if(!flightKeys.has(e.code))return;
      e.preventDefault();
      keys.current.add(e.code);engine?.resume();
      if(!document.pointerLockElement&&e.isTrusted&&window.matchMedia("(any-pointer: fine)").matches)requestGameMouseLock();
    };
    const up=(e:KeyboardEvent)=>keys.current.delete(e.code);
    const aim=(dx:number,dy:number)=>{
      if(stage.current==="landing"||stage.current==="recovery")return;
      heading.current-=dx*.0026;
      pitch.current=clamp(pitch.current-dy*.0026,-.72,.72);
      roll.current=clamp(roll.current-dx*.0018,-.30,.30);
    };
    const mouse=(e:MouseEvent)=>{if(document.pointerLockElement)aim(e.movementX,e.movementY);};
    const click=()=>{engine?.resume();if(!document.pointerLockElement&&window.matchMedia("(any-pointer: fine)").matches)requestGameMouseLock();};
    const reset=()=>{keys.current.clear();if(stage.current==="airborne")speed.current=0;};
    const lock=()=>{if(!document.pointerLockElement)reset();};
    const ts=(e:TouchEvent)=>{engine?.resume();if(e.touches.length===1)touch.current={x:e.touches[0].clientX,y:e.touches[0].clientY};};
    const tm=(e:TouchEvent)=>{const p=touch.current;if(!p||e.touches.length!==1)return;e.preventDefault();const q=e.touches[0];aim(q.clientX-p.x,q.clientY-p.y);touch.current={x:q.clientX,y:q.clientY};};
    const te=()=>{touch.current=null;};
    window.addEventListener("keydown",down);window.addEventListener("keyup",up);window.addEventListener("mousemove",mouse);window.addEventListener("blur",reset);
    document.addEventListener("pointerlockchange",lock);gl.domElement.addEventListener("click",click);gl.domElement.addEventListener("touchstart",ts,{passive:true});gl.domElement.addEventListener("touchmove",tm,{passive:false});gl.domElement.addEventListener("touchend",te);gl.domElement.addEventListener("touchcancel",te);
    return ()=>{engine?.stop();engineAudio.current=null;initialized.current=false;keys.current.clear();window.removeEventListener("keydown",down);window.removeEventListener("keyup",up);window.removeEventListener("mousemove",mouse);window.removeEventListener("blur",reset);document.removeEventListener("pointerlockchange",lock);gl.domElement.removeEventListener("click",click);gl.domElement.removeEventListener("touchstart",ts);gl.domElement.removeEventListener("touchmove",tm);gl.domElement.removeEventListener("touchend",te);gl.domElement.removeEventListener("touchcancel",te);};
  },[craft,camera,gl]);
  useFrame(({clock},delta)=>{
    if(!initialized.current||!craft||!home)return;
    const dt=Math.min(delta,.05),p=position.current,command=keys.current,active=stage.current;
    const finishLanding=()=>{
      const parkedPose=active==="parked"?craft:home;
      setWestAirportAircraftPose(craft.id,parkedPose.x,parkedPose.z,parkedPose.yaw);
      const exit=gyroExitPoint(parkedPose);
      useGameStore.setState({mode:"street",flightId:null,streetEntry:[exit.x,townData.streetSpawn[1],exit.z],streetEntryYaw:exit.yaw+Math.PI,fuelOutNotice:fuelOut.current});
    };
    if(active==="parked"&&command.has("KeyS")&&!command.has("KeyW")){finishLanding();return;}
    if(active==="parked"&&command.has("KeyW")){stage.current="takeoff";pitch.current=.1;}
    // Fuel is consumed on every flight frame, including hovering and descent.
    if(stage.current!=="parked"&&!fuelOut.current){
      const left=fuelSeconds.current-Math.max(0,delta);
      fuelSeconds.current=left<.001?0:left;
      if(fuelSeconds.current===0){
        fuelOut.current=true;command.clear();speed.current=0;
        target.current.set(home.x,parkedY,home.z);
        stage.current=overWestAirportApron(p.x,p.z)?"landing":"recovery";
      }
    }
    if(stage.current==="airborne"&&command.has("KeyS")&&!command.has("KeyW")){
      if(overWestAirportApron(p.x,p.z)){
        target.current.set(home.x,parkedY,home.z);stage.current="landing";speed.current=0;
      }
    }
    if(active==="landing"&&!fuelOut.current&&command.has("KeyW")){
      stage.current=p.y<takeoffAltitude?"takeoff":"airborne";
      speed.current=stage.current==="takeoff"?0:13;pitch.current=.12;
    }
    if(stage.current==="takeoff"){
      // Arcade vertical lift on the large apron, ensuring nearby static
      // rotorcraft cannot clip through the cockpit during departure.
      p.y=Math.min(takeoffAltitude,p.y+11*dt);speed.current=0;
      if(p.y>=takeoffAltitude-.02){stage.current="airborne";pitch.current=.07;speed.current=command.has("KeyW")?13:0;}
    }else if(stage.current==="airborne"){
      if(command.has("KeyW"))speed.current=Math.min(52,speed.current+18*dt);
      else speed.current=Math.max(0,speed.current-30*dt);
      if(command.has("KeyA")){heading.current+=.85*dt;roll.current=.18;}
      if(command.has("KeyD")){heading.current-=.85*dt;roll.current=-.18;}
      const vx=-Math.sin(heading.current)*Math.cos(pitch.current),vz=-Math.cos(heading.current)*Math.cos(pitch.current);
      const next=limitFlight(p.x+vx*speed.current*dt,p.z+vz*speed.current*dt,p.y+Math.sin(pitch.current)*speed.current*dt);
      // Terrain-following clearance is the only internal flight safeguard.
      // No walking/corridor checks are consulted at any point.
      const floor=Math.max(floorAt(next.x,next.z),floorAt(next.x+vx*22,next.z+vz*22)-10,floorAt(next.x+vx*44,next.z+vz*44)-23);
      p.set(next.x,Math.min(bounds.ceiling,Math.max(next.y,floor)),next.z);
    }else if(stage.current==="recovery"){
      // Arcade recovery, not simulated engine power: rise above the world and
      // return directly to the original airport with manual inputs disabled.
      speed.current=0;pitch.current=MathUtils.damp(pitch.current,0,5,dt);
      if(p.y<bounds.ceiling-.01){
        p.y=Math.min(bounds.ceiling,p.y+130*dt);
      }else{
        const dx=target.current.x-p.x,dz=target.current.z-p.z,distance=Math.hypot(dx,dz);
        if(distance<=.01){p.x=target.current.x;p.z=target.current.z;stage.current="landing";}
        else{
          const desired=Math.atan2(-dx,-dz);
          const turn=Math.atan2(Math.sin(desired-heading.current),Math.cos(desired-heading.current));
          heading.current+=clamp(turn,-3.6*dt,3.6*dt);
          const fraction=Math.min(1,110*dt/distance);
          p.x+=dx*fraction;p.z+=dz*fraction;
          speed.current=110;
        }
      }
    }else if(stage.current==="landing"){
      speed.current=0;
      pitch.current=MathUtils.damp(pitch.current,0,7,dt);
      const dx=target.current.x-p.x,dz=target.current.z-p.z,distance=Math.hypot(dx,dz);
      // Cross the apron above the parked fleet, then align with the assigned
      // numbered bay and settle directly down into the painted circle.
      const bayHeading=home.yaw+Math.PI;
      const desired=distance>12?Math.atan2(-dx,-dz):bayHeading;
      const turn=Math.atan2(Math.sin(desired-heading.current),Math.cos(desired-heading.current));
      heading.current+=clamp(turn,-3.6*dt,3.6*dt);
      if(distance>.01){
        const fraction=Math.min(1,42*dt/distance);
        p.x+=dx*fraction;p.z+=dz*fraction;
      }
      const remaining=Math.hypot(target.current.x-p.x,target.current.z-p.z);
      const angleError=Math.abs(Math.atan2(Math.sin(bayHeading-heading.current),Math.cos(bayHeading-heading.current)));
      const aligned=remaining<=.01&&angleError<=.025;
      const floor=aligned?parkedY:takeoffAltitude;
      p.y=Math.max(floor,p.y-landingRate*dt);
      if(aligned&&p.y<=parkedY+.01){
        p.set(home.x,parkedY,home.z);heading.current=bayHeading;
        finishLanding();return;
      }
    }
    engineAudio.current?.update(stage.current==="recovery"?"landing":stage.current,speed.current,!fuelOut.current&&command.has("KeyW"));
    roll.current=MathUtils.damp(roll.current,0,2.8,dt);
    camera.position.copy(p);camera.rotation.set(pitch.current,heading.current,roll.current,"YXZ");camera.updateMatrixWorld();
    if(cockpit.current){cockpit.current.position.copy(camera.position);cockpit.current.quaternion.copy(camera.quaternion);}
    if(rotor.current)rotor.current.rotation.y+=(stage.current==="parked"?9:stage.current==="landing"||stage.current==="recovery"?17:22+18*Math.max(command.has("KeyW")?.45:0,speed.current/52))*dt;
    if(stick.current){stick.current.rotation.x=-pitch.current*.35;stick.current.rotation.z=roll.current;}
    panelTimer.current+=dt;
    if(panelTimer.current>.095||clock.elapsedTime<.2){
      panelTimer.current=0;const headingDegrees=normalizeHeading(-heading.current*180/Math.PI);
      drawPanel(panel.ctx,{speed:speed.current,heading:headingDegrees,pitch:pitch.current,stage:stage.current,overApron:overWestAirportApron(p.x,p.z),fuelSeconds:fuelSeconds.current},clock.elapsedTime);panel.texture.needsUpdate=true;
    }
    useGameStore.getState().setPlayerPosition([p.x,p.y,p.z]);
  },-1);
  return <group ref={cockpit}>
    {/* The windshield remains transparent; structural framing and dashboard
        are in actual 3D, with live instrument needles and status lighting. */}
    <mesh position={[0,-.465,-1.02]} rotation={[-.11,0,0]}><boxGeometry args={[1.75,.59,.19]}/><meshStandardMaterial color="#222a2d" roughness={.8}/></mesh>
    <mesh position={[0,-.445,-.91]} rotation={[-.11,0,0]}><planeGeometry args={[1.67,.543]}/><meshBasicMaterial map={panel.texture} toneMapped={false}/></mesh>
    {[-1,1].map(side=><group key={side}>
      <mesh position={[side*.86,-.22,-.85]} rotation={[0,0,side*.17]}><boxGeometry args={[.055,1.30,.065]}/><meshStandardMaterial color="#374247" metalness={.35} roughness={.46}/></mesh>
      <mesh position={[side*.54,.48,-1.04]} rotation={[0,0,side*-.59]}><boxGeometry args={[.71,.055,.065]}/><meshStandardMaterial color="#374247" metalness={.35}/></mesh>
    </group>)}
    <mesh position={[0,.61,-1.04]}><boxGeometry args={[.58,.056,.065]}/><meshStandardMaterial color="#374247" metalness={.3}/></mesh>
    <mesh position={[0,.04,-1.24]}><planeGeometry args={[1.62,.93]}/><meshBasicMaterial color="#b0d7e4" transparent opacity={.035} depthWrite={false}/></mesh>
    <group ref={stick} position={[0,-.78,-.57]}>
      <mesh position={[0,.17,0]}><cylinderGeometry args={[.027,.044,.36,12]}/><meshStandardMaterial color="#9aa4a7" metalness={.5}/></mesh>
      <mesh position={[0,.36,0]}><capsuleGeometry args={[.057,.13,4,12]}/><meshStandardMaterial color="#22272a" roughness={.94}/></mesh>
      <mesh position={[0,.43,.018]}><sphereGeometry args={[.021,12,8]}/><meshBasicMaterial color="#c83d3d"/></mesh>
    </group>
    <group ref={rotor} position={[0,.89,-1.22]}>
      <mesh><cylinderGeometry args={[.11,.11,.07,12]}/><meshStandardMaterial color="#58676e" metalness={.5}/></mesh>
      <mesh><boxGeometry args={[3.1,.018,.12]}/><meshBasicMaterial color="#293237" transparent opacity={.45} depthWrite={false}/></mesh>
    </group>
  </group>;
}

