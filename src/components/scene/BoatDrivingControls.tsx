"use client";
import {formatFuelPercent} from "@/lib/fuelDisplay";

import { OUTDOOR_VIEW_DISTANCE } from "@/lib/outdoorView";

import { useFrame,useThree } from "@react-three/fiber";
import { useEffect,useMemo,useRef } from "react";
import { CanvasTexture,ExtrudeGeometry,Group,MathUtils,MeshBasicMaterial,PerspectiveCamera,Shape,SRGBColorSpace } from "three";
import { useGameStore } from "@/state/gameStore";
import { motorboats,type Motorboat } from "@/lib/marina";
import { boatDockDistance,boatExit,boatCollision,knotsPerMetreSecond,type BoatPose } from "@/lib/boatNavigation";
import { BOAT_FUEL_SECONDS,boatFuelRemaining,boatFuelWarning,boatFuelTime } from "@/lib/boatFuel";
import { headingDegreesText,headingLabel,normalizeHeading } from "@/lib/compass";
import { OCEAN_LEVEL } from "@/lib/ocean";
import { townData } from "@/data/town";
import { requestGameMouseLock } from "@/lib/gameMouseLock";
import BoatBowSpray from "./BoatBowSpray";
import { createBoatEngineAudio,type BoatEngineAudio } from "@/lib/boatEngineAudio";

const clamp=MathUtils.clamp;
const commands=new Set(["KeyW","KeyS","KeyA","KeyD","Space","KeyE"]);
const TAU=Math.PI*2;
type Telemetry={speed:number;rpm:number;yaw:number;distance:number;homeHeading:number;status:string;fuel:number};
function makePanel(){
  const canvas=document.createElement("canvas");canvas.width=1440;canvas.height=310;
  const ctx=canvas.getContext("2d")!,texture=new CanvasTexture(canvas);
  texture.colorSpace=SRGBColorSpace;texture.anisotropy=4;
  return {ctx,texture};
}
function paintPanel(ctx:CanvasRenderingContext2D,b:Motorboat,t:Telemetry){
  const w=1440,h=310,gradient=ctx.createLinearGradient(0,0,0,h);
  gradient.addColorStop(0,"#233f49");gradient.addColorStop(1,"#101c26");ctx.fillStyle=gradient;ctx.fillRect(0,0,w,h);
  ctx.strokeStyle="#8babae";ctx.lineWidth=5;ctx.strokeRect(7,7,w-14,h-14);
  const gauge=(cx:number,cy:number,label:string,value:number,max:number,unit:string)=>{
    const r=112;ctx.save();ctx.translate(cx,cy);
    ctx.beginPath();ctx.arc(0,0,r+8,0,TAU);ctx.fillStyle="#56727a";ctx.fill();
    ctx.beginPath();ctx.arc(0,0,r,0,TAU);ctx.fillStyle="#0a1922";ctx.fill();ctx.strokeStyle="#a4bdbe";ctx.lineWidth=3;ctx.stroke();
    const angle=(f:number)=>Math.PI*.75+Math.PI*1.5*f;
    for(let i=0;i<=20;i++){
      const a=angle(i/20),major=i%4===0;
      ctx.strokeStyle=i>=18?"#e99072":"#d6e3dc";ctx.lineWidth=major?3:1.5;
      ctx.beginPath();ctx.moveTo(Math.cos(a)*(r-(major?19:10)),Math.sin(a)*(r-(major?19:10)));ctx.lineTo(Math.cos(a)*(r-4),Math.sin(a)*(r-4));ctx.stroke();
      if(major){ctx.font="bold 17px sans-serif";ctx.fillStyle="#d8e7df";ctx.textAlign="center";ctx.textBaseline="middle";ctx.fillText(String(Math.round(max*i/20)),Math.cos(a)*(r-34),Math.sin(a)*(r-34));}
    }
    ctx.fillStyle="#82d8c9";ctx.textAlign="center";ctx.textBaseline="middle";ctx.font="bold 21px Arial";ctx.fillText(label,0,-40);
    const a=angle(clamp(value/max,0,1));ctx.strokeStyle="#ffb96d";ctx.lineCap="round";ctx.lineWidth=6;
    ctx.beginPath();ctx.moveTo(-Math.cos(a)*16,-Math.sin(a)*16);ctx.lineTo(Math.cos(a)*(r-24),Math.sin(a)*(r-24));ctx.stroke();
    ctx.beginPath();ctx.arc(0,0,8,0,TAU);ctx.fillStyle="#c2d0c9";ctx.fill();
    ctx.font="bold 27px monospace";ctx.fillStyle="#f4e6c3";ctx.fillText(Math.round(value).toString(),0,54);
    ctx.font="bold 15px Arial";ctx.fillStyle="#a5c3c6";ctx.fillText(unit,0,77);ctx.restore();
  };
  gauge(148,155,"SPEED",Math.abs(t.speed)*knotsPerMetreSecond,b.rentalTier==="premium"?65:50,"KNOTS");
  gauge(1292,155,"ENGINE",t.rpm,7000,"RPM");
  const heading=normalizeHeading(-t.yaw*180/Math.PI);
  ctx.fillStyle="#0b202b";ctx.fillRect(287,25,329,260);ctx.strokeStyle="#66848c";ctx.lineWidth=2;ctx.strokeRect(287,25,329,260);
  // Heading-up marine compass, with the fixed red course pointer.
  const cx=451,cy=135,r=88;
  ctx.beginPath();ctx.arc(cx,cy,r,0,TAU);ctx.strokeStyle="#d4e3db";ctx.lineWidth=2;ctx.stroke();
  for(let i=0;i<36;i++){
    const a=(i*10-heading)*Math.PI/180,x=Math.sin(a),y=-Math.cos(a);
    ctx.strokeStyle=i%9===0?"#f5d18e":"#b3c8c5";ctx.lineWidth=i%3===0?2:1;
    ctx.beginPath();ctx.moveTo(cx+x*(r-3),cy+y*(r-3));ctx.lineTo(cx+x*(r-(i%3===0?14:8)),cy+y*(r-(i%3===0?14:8)));ctx.stroke();
  }
  ["N","E","S","W"].forEach((label,i)=>{
    const a=(i*90-heading)*Math.PI/180;ctx.textAlign="center";ctx.textBaseline="middle";ctx.font="bold 21px Arial";ctx.fillStyle=i===0?"#ff8770":"#dcebe3";ctx.fillText(label,cx+Math.sin(a)*59,cy-Math.cos(a)*59);
  });
  ctx.fillStyle="#fb826b";ctx.beginPath();ctx.moveTo(cx,cy-52);ctx.lineTo(cx-8,cy-20);ctx.lineTo(cx+8,cy-20);ctx.closePath();ctx.fill();
  ctx.textAlign="center";ctx.font="bold 37px monospace";ctx.fillStyle="#e0efd9";ctx.fillText(headingDegreesText(heading)+" "+headingLabel(heading),cx,253);
  ctx.fillStyle="#0b202b";ctx.fillRect(634,25,512,260);ctx.strokeStyle="#66848c";ctx.strokeRect(634,25,512,260);
  ctx.textAlign="center";ctx.textBaseline="middle";ctx.font="bold 24px Arial";ctx.fillStyle="#b2d9d5";ctx.fillText(b.id+" • "+b.name.toUpperCase(),890,46,477);
  ctx.font="bold 30px monospace";ctx.fillStyle="#ffdb99";ctx.fillText(t.distance<15?"BERTH NEARBY":Math.round(t.distance)+" m TO BERTH",890,82,465);
  ctx.font="bold 23px monospace";ctx.fillStyle="#b4e0d4";ctx.fillText("HOME "+headingDegreesText(t.homeHeading)+" "+headingLabel(t.homeHeading),890,116);
  const warning=boatFuelWarning(t.fuel),fuelColor=warning==="critical"||warning==="empty"?"#ff7566":warning==="low"?"#ffcb65":"#80e1a0";
  ctx.font="bold 30px monospace";ctx.fillStyle=fuelColor;ctx.fillText("FUEL "+boatFuelTime(t.fuel)+"  "+formatFuelPercent(t.fuel/BOAT_FUEL_SECONDS),890,151,474);
  ctx.fillStyle="#273e46";ctx.fillRect(665,174,450,18);
  ctx.fillStyle=fuelColor;ctx.fillRect(665,174,450*t.fuel/BOAT_FUEL_SECONDS,18);
  ctx.strokeStyle="#a3b9bc";ctx.lineWidth=2;ctx.strokeRect(665,174,450,18);
  ctx.font="bold 23px Arial";ctx.fillStyle=warning==="normal"?"#eff0dc":fuelColor;ctx.fillText(warning==="critical"?"CRITICAL FUEL • RETURN NOW":warning==="low"?"LOW FUEL • HEAD TO BERTH":t.status,890,222,474);
  ctx.font="bold 20px Arial";ctx.fillStyle="#80b8b9";ctx.fillText(t.speed<-.1?"REVERSE":t.speed>.1?"UNDER WAY":"NEUTRAL",890,257);
}
function makeBow(){
  const shape=new Shape();
  shape.moveTo(-1.22,.45);shape.lineTo(1.22,.45);shape.quadraticCurveTo(1.27,1.7,.95,2.7);
  shape.quadraticCurveTo(.48,3.62,0,4.15);shape.quadraticCurveTo(-.48,3.62,-.95,2.7);
  shape.quadraticCurveTo(-1.27,1.7,-1.22,.45);shape.closePath();
  const g=new ExtrudeGeometry(shape,{depth:.12,bevelEnabled:true,bevelThickness:.045,bevelSize:.055,bevelSegments:1,curveSegments:12});g.rotateX(-Math.PI/2);return g;
}
function makeWake(){
  const canvas=document.createElement("canvas");canvas.width=256;canvas.height=512;
  const ctx=canvas.getContext("2d")!;
  for(const side of [-1,1])for(let j=0;j<4;j++){
    ctx.beginPath();ctx.moveTo(128+side*(6+j*4),8);ctx.quadraticCurveTo(128+side*(30+j*5),150,128+side*(80+j*8),500);
    const grad=ctx.createLinearGradient(0,0,0,512);grad.addColorStop(0,"rgba(230,250,250,0.7)");grad.addColorStop(.42,"rgba(230,250,250,0.24)");grad.addColorStop(1,"rgba(230,250,250,0)");
    ctx.strokeStyle=grad;ctx.lineWidth=6-j;ctx.stroke();
  }
  const texture=new CanvasTexture(canvas);texture.colorSpace=SRGBColorSpace;return texture;
}
export default function BoatDrivingControls(){
  const {camera,gl}=useThree(),id=useGameStore(s=>s.boatId),boat=motorboats.find(b=>b.id===id);
  const panel=useMemo(makePanel,[]),bow=useMemo(makeBow,[]),wakeTexture=useMemo(makeWake,[]);
  const cockpit=useRef<Group>(null),wake=useRef<Group>(null),wakeMaterial=useRef<MeshBasicMaterial>(null),wheel=useRef<Group>(null);
  const engine=useRef<BoatEngineAudio|null>(null),fuelStartedAt=useRef(0);
  const keys=useRef(new Set<string>()),pose=useRef<BoatPose>({x:0,z:0,yaw:0}),speed=useRef(0),rpm=useRef(0),mouseDelta=useRef(0),exitRequested=useRef(false),touch=useRef<{id:number;x:number}|null>(null),initialized=useRef(false),panelTime=useRef(0),message=useRef("READY • HOLD W");
  useEffect(()=>()=>{panel.texture.dispose();bow.dispose();wakeTexture.dispose();},[panel,bow,wakeTexture]);
  useEffect(()=>{
    if(!boat){useGameStore.setState({mode:"street",boatId:null});return;}
    pose.current={x:boat.x,z:boat.z,yaw:boat.yaw};speed.current=0;rpm.current=780;panelTime.current=0;mouseDelta.current=0;exitRequested.current=false;message.current="READY • HOLD W";fuelStartedAt.current=performance.now();initialized.current=true;
    camera.rotation.order="YXZ";camera.position.set(boat.x,1.87,boat.z);camera.rotation.set(-.035,boat.yaw,0);
    if(camera instanceof PerspectiveCamera){camera.fov=75;camera.near=.20;camera.far=OUTDOOR_VIEW_DISTANCE;camera.updateProjectionMatrix();}
    paintPanel(panel.ctx,boat,{speed:0,rpm:780,yaw:boat.yaw,distance:0,homeHeading:normalizeHeading(-boat.yaw*180/Math.PI),status:message.current,fuel:BOAT_FUEL_SECONDS});panel.texture.needsUpdate=true;
    const sound=createBoatEngineAudio(boat.rentalTier==="premium");engine.current=sound;sound?.resume();
    const down=(e:KeyboardEvent)=>{
      if(!commands.has(e.code)||e.target instanceof HTMLElement&&e.target.closest("input,textarea,select,[contenteditable=true]"))return;
      e.preventDefault();sound?.resume();
      if(e.code==="KeyE"){if(!e.repeat)exitRequested.current=true;return;}
      keys.current.add(e.code);
      if(e.isTrusted&&!document.pointerLockElement&&window.matchMedia("(any-pointer: fine)").matches)requestGameMouseLock();
    };
    const up=(e:KeyboardEvent)=>keys.current.delete(e.code);
    const mouse=(e:MouseEvent)=>{if(document.pointerLockElement&&Number.isFinite(e.movementX))mouseDelta.current+=e.movementX;};
    const start=(e:TouchEvent)=>{sound?.resume();if(e.touches.length===1)touch.current={id:e.touches[0].identifier,x:e.touches[0].clientX};};
    const move=(e:TouchEvent)=>{const a=touch.current;if(!a)return;const t=Array.from(e.touches).find(v=>v.identifier===a.id);if(!t)return;e.preventDefault();mouseDelta.current+=(t.clientX-a.x)*1.65;a.x=t.clientX;};
    const end=()=>{touch.current=null;};
    const reset=()=>{keys.current.clear();speed.current=0;mouseDelta.current=0;touch.current=null;};
    const lock=()=>{if(!document.pointerLockElement)reset();};
    const click=()=>{sound?.resume();if(!document.pointerLockElement&&window.matchMedia("(any-pointer: fine)").matches)requestGameMouseLock();};
    window.addEventListener("keydown",down);window.addEventListener("keyup",up);window.addEventListener("mousemove",mouse);window.addEventListener("blur",reset);document.addEventListener("pointerlockchange",lock);
    gl.domElement.addEventListener("click",click);gl.domElement.addEventListener("touchstart",start,{passive:true});gl.domElement.addEventListener("touchmove",move,{passive:false});gl.domElement.addEventListener("touchend",end);gl.domElement.addEventListener("touchcancel",end);
    return ()=>{sound?.stop();if(engine.current===sound)engine.current=null;initialized.current=false;keys.current.clear();window.removeEventListener("keydown",down);window.removeEventListener("keyup",up);window.removeEventListener("mousemove",mouse);window.removeEventListener("blur",reset);document.removeEventListener("pointerlockchange",lock);gl.domElement.removeEventListener("click",click);gl.domElement.removeEventListener("touchstart",start);gl.domElement.removeEventListener("touchmove",move);gl.domElement.removeEventListener("touchend",end);gl.domElement.removeEventListener("touchcancel",end);};
  },[boat,camera,gl,panel]);
  useFrame(({clock},delta)=>{
    if(!boat||!initialized.current)return;
    const dt=Math.min(delta,.075),p=pose.current,k=keys.current,time=clock.elapsedTime,distance=boatDockDistance(boat,p);
    const fuel=boatFuelRemaining(fuelStartedAt.current,performance.now());
    // Shared recovery for every rental. The idle boat model returns to its
    // berth when boatId clears. Wallet deductions are deliberately disabled in beta.
    const recoverToMarina=(reason:"fuel"|"collision"|"returned")=>{
      initialized.current=false;speed.current=0;rpm.current=0;k.clear();mouseDelta.current=0;
      const q=boatExit(boat);
      useGameStore.setState({mode:"street",boatId:null,streetEntry:[q.x,townData.streetSpawn[1],q.z],streetEntryYaw:q.yaw,boatFuelOutNotice:reason==="fuel",boatCrashNotice:reason==="collision"});
    };
    if(fuel<=0){recoverToMarina("fuel");return;}
    if(exitRequested.current){
      exitRequested.current=false;
      if(Math.abs(speed.current)>.65)message.current="STOP FIRST";
      else if(distance>12)message.current="RETURN TO YOUR BERTH";
      else{
        recoverToMarina("returned");return;
      }
    }
    const steer=(k.has("KeyA")?1:0)-(k.has("KeyD")?1:0);
    const mouseTurn=clamp(-mouseDelta.current*.0028,-.43,.43);mouseDelta.current=0;
    const yawChange=mouseTurn+steer*Math.min(1.6,.65+Math.abs(speed.current)*.075)*dt;
    // Only turn if the rotated hull clears docks/ships. The small correction
    // steps also permit reversing away from a contact without wedging.
    const turnSteps=Math.max(1,Math.ceil(Math.abs(yawChange)/.055));
    for(let i=0;i<turnSteps;i++){
      const next={...p,yaw:p.yaw+yawChange/turnSteps};
      const contact=boatCollision(next,boat.id);
      if(contact==="watercraft"&&Math.abs(yawChange)>.000001){recoverToMarina("collision");return;}
      if(contact)break;
      p.yaw=next.yaw;
    }
    const throttle=k.has("KeyW")&&!k.has("KeyS"),reverse=k.has("KeyS")&&!k.has("KeyW"),stop=k.has("Space");
    const target=stop?0:throttle?boat.maxSpeed:reverse?(speed.current>.3?0:-5):0;
    const rate=stop?19:throttle?boat.acceleration:reverse?10:(boat.rentalTier==="premium"?4.4:3.2);
    speed.current+=clamp(target-speed.current,-rate*dt,rate*dt);
    const steps=Math.max(1,Math.ceil(Math.abs(speed.current)*dt/.22));
    let collision=false;
    for(let i=0;i<steps;i++){
      if(Math.abs(speed.current)<.012)break;
      const travel=speed.current*dt/steps,next={x:p.x-Math.sin(p.yaw)*travel,z:p.z-Math.cos(p.yaw)*travel,yaw:p.yaw};
      const contact=boatCollision(next,boat.id);
      if(contact==="watercraft"){recoverToMarina("collision");return;}
      if(contact){speed.current=0;collision=true;message.current="SHALLOW WATER / OBSTACLE";break;}
      p.x=next.x;p.z=next.z;
    }
    if(!collision&&(Math.abs(speed.current)>.25||throttle||reverse))message.current=boatDockDistance(boat,p)<12?"BERTH • STOP & E":"OCEAN EXPLORATION";
    rpm.current=MathUtils.damp(rpm.current,780+(boat.maxRpm-780)*clamp(Math.abs(speed.current)/boat.maxSpeed,0,1),4,dt);
    engine.current?.update(rpm.current,boat.maxRpm);
    const chop=Math.sin(time*1.9)*.045+Math.sin(time*2.7+.8)*.025;
    camera.position.set(p.x,1.87+chop,p.z);
    camera.rotation.set(-.035+Math.sin(time*1.6)*.012,p.yaw,Math.sin(time*1.35)*.015+clamp(yawChange*3,-.06,.06),"YXZ");camera.updateMatrixWorld();
    if(cockpit.current){cockpit.current.position.copy(camera.position);cockpit.current.quaternion.copy(camera.quaternion);}
    if(wheel.current)wheel.current.rotation.z=MathUtils.damp(wheel.current.rotation.z,clamp(steer*.65+mouseTurn*7,-.9,.9),8,dt);
    if(wake.current){wake.current.position.set(p.x,OCEAN_LEVEL+.055,p.z);wake.current.rotation.y=p.yaw+(speed.current<0?Math.PI:0);wake.current.scale.set(1,1,.4+Math.min(1.2,Math.abs(speed.current)/14));}
    if(wakeMaterial.current)wakeMaterial.current.opacity=clamp(Math.abs(speed.current)/7,0,.75);
    panelTime.current+=dt;
    if(panelTime.current>.075){panelTime.current=0;
      const dx=boat.x-p.x,dz=boat.z-p.z,home=normalizeHeading(Math.atan2(dx,-dz)*180/Math.PI);
      paintPanel(panel.ctx,boat,{speed:speed.current,rpm:rpm.current,yaw:p.yaw,distance:boatDockDistance(boat,p),homeHeading:home,status:message.current,fuel});panel.texture.needsUpdate=true;
    }
    useGameStore.getState().setPlayerPosition([p.x,camera.position.y,p.z]);
  },-1);
  if(!boat)return null;
  return <>
    <BoatBowSpray pose={pose} speed={speed} maxSpeed={boat.maxSpeed} intensity={boat.sprayIntensity} key={boat.id}/>
    <group ref={wake}>
      <mesh rotation={[-Math.PI/2,0,0]} position={[0,0,9]} raycast={()=>null}><planeGeometry args={[7.5,13]}/><meshBasicMaterial ref={wakeMaterial} map={wakeTexture} transparent depthWrite={false} toneMapped={false} opacity={0}/></mesh>
    </group>
    <group ref={cockpit}>
      {/* The bow is a curved solid surface, with a low helm and open view. */}
      <mesh geometry={bow} position={[0,-1.06,0]}><meshStandardMaterial attach="material-0" color="#f5eee1" roughness={.34}/><meshStandardMaterial attach="material-1" color={boat.color} metalness={.23} roughness={.36}/></mesh>
      <mesh position={[0,-.80,-1.15]}><boxGeometry args={[2.13,.28,.42]}/><meshStandardMaterial color={boat.color} roughness={.4}/></mesh>
      <mesh position={[0,-.48,-1.15]} rotation={[-.11,0,0]}><boxGeometry args={[2.02,.36,.18]}/><meshStandardMaterial color="#24383e" roughness={.74}/></mesh>
      <mesh position={[0,-.475,-1.044]} rotation={[-.11,0,0]}><planeGeometry args={[1.95,.343]}/><meshBasicMaterial map={panel.texture} toneMapped={false}/></mesh>
      {/* Slim low windshield. No pillars or armrests obscure the gauges. */}
      <mesh position={[0,-.125,-1.40]} rotation={[-.27,0,0]}><planeGeometry args={[1.98,.63]}/><meshBasicMaterial color="#afd6e4" transparent opacity={.075} depthWrite={false} side={2}/></mesh>
      <mesh position={[0,.178,-1.485]}><boxGeometry args={[2.02,.038,.044]}/><meshStandardMaterial color="#8ea6a8" metalness={.75} roughness={.3}/></mesh>
      <mesh position={[0,-.431,-1.315]}><boxGeometry args={[2.05,.041,.055]}/><meshStandardMaterial color="#394b4e"/></mesh>
      {[-1,1].map(s=><group key={s}>
        <mesh position={[s*.99,-.127,-1.4]} rotation={[-.27,0,s*.10]}><boxGeometry args={[.045,.65,.055]}/><meshStandardMaterial color="#81989c" metalness={.7}/></mesh>
        <mesh position={[s*1.18,-.82,-.34]}><boxGeometry args={[.13,.13,1.35]}/><meshStandardMaterial color="#dfdace" roughness={.55}/></mesh>
        <mesh position={[s*.88,-.862,-2.67]} rotation={[0,-s*.34,0]}><boxGeometry args={[.035,.06,1.43]}/><meshStandardMaterial color="#a8afb0" metalness={.7}/></mesh>
      </group>)}
      <group ref={wheel} position={[0,-.81,-.68]} rotation={[-.15,0,0]} scale={.72}>
        <mesh><torusGeometry args={[.24,.029,8,32]}/><meshStandardMaterial color="#202e33" roughness={.8}/></mesh>
        {[0,TAU/3,2*TAU/3].map(a=><mesh key={a} rotation={[0,0,a]}><boxGeometry args={[.43,.037,.035]}/><meshStandardMaterial color="#7b8d8c" metalness={.45}/></mesh>)}
        <mesh><cylinderGeometry args={[.075,.075,.065,18]}/><meshStandardMaterial color="#223339"/></mesh>
      </group>
    </group>
  </>;
}
