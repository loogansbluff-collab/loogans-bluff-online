"use client";
import {formatFuelPercent} from "@/lib/fuelDisplay";

import { OUTDOOR_VIEW_DISTANCE } from "@/lib/outdoorView";

import { useFrame,useThree } from "@react-three/fiber";
import { useEffect,useMemo,useRef } from "react";
import { CanvasTexture,Group,MathUtils,PerspectiveCamera,PointLight,SRGBColorSpace,Vector3 } from "three";
import { useGameStore } from "@/state/gameStore";
import { COMPASS_LABELS, compassPoint, headingDegreesText, headingLabel, normalizeHeading } from "@/lib/compass";
import { gyroExitPoint,gyros } from "@/lib/gyroBoarding";
import { getWestAirportAircraftPose,setWestAirportAircraftPose,overWestAirportApron,westAirportAircraft } from "@/lib/westWorld";
import { overHospitalRoofPad,hospitalAirAmbulance } from "@/lib/northFacilities";
import { HOSPITAL_ROOF_Y,hospitalPilotExit } from "@/lib/hospitalInterior";
import { gyroPadAt,type GyroPad } from "@/lib/gyroPads";
import { createGyroEngineAudio,type GyroEngineAudio } from "@/lib/gyroEngineAudio";
import { requestGameMouseLock } from "@/lib/gameMouseLock";
import { WORLD_SCENERY_EDGE } from "@/lib/ocean";
import { GOLD_NORTH } from "@/lib/goldTrailBounds";
import { WEST_HIGHWAY_END_X,WEST_TERRAIN_NORTH,WEST_TERRAIN_SOUTH,WEST_UNITS_PER_KM,westMedicalRefuelPadAt } from "@/lib/westHighway";
import { townData } from "@/data/town";
import { flightTravelMultiplier,flightStepDuration } from "@/lib/vehicleTravel";
import { westLightningVisual } from "@/lib/westStormLightning";
import MedicalCockpit,{drawMedicalPanel} from "./MedicalCockpit";
import { beginFlightWarningScan,advanceFlightWarningScan,type FlightWarningScan,flightGroundHeight,protectedFlightFloor,sweptFlightObstacle,clearMedicalLanding } from "@/lib/flightObstacles";

// Aircraft can explore the entire rendered world, including future expansions.
// The shared scenery extent is the only horizontal aviation boundary.
const bounds={west:-WORLD_SCENERY_EDGE,east:WORLD_SCENERY_EDGE,north:-WORLD_SCENERY_EDGE,south:WORLD_SCENERY_EDGE,ceiling:340};
const takeoffAltitude=22,parkedY=1.78,landingRate=60;
const gyroFuelSeconds=2*60+50;
const fuelCapacity=(medical:boolean)=>medical?45*60:gyroFuelSeconds;
const clamp=MathUtils.clamp;
const flightKeys=new Set(["KeyW","KeyS","KeyA","KeyD","KeyE"]);
type Stage="parked"|"takeoff"|"airborne"|"recovery"|"landing";
type Telemetry={altitude?:number;measuredKmPerMinute?:number;speed:number;heading:number;pitch:number;stage:Stage;padLabel:string;padOccupied:boolean;padRestricted:boolean;fuelSeconds:number;obstacleWarning:boolean;padRequired:boolean};
type LandingSite={x:number;z:number;yaw:number;label:string;remote:boolean;y?:number};
const medicalHome={id:hospitalAirAmbulance.id,x:hospitalAirAmbulance.x,z:hospitalAirAmbulance.z,yaw:0,kind:"helicopter" as const,color:"#c3212b"};
type FlightHome=typeof gyros[number]|typeof medicalHome;
function occupiedPad(pad:GyroPad,id:string){
  return westAirportAircraft.some(c=>{if(c.id===id)return false;const pose=getWestAirportAircraftPose(c);return Math.hypot(pose.x-pad.x,pose.z-pad.z)<pad.radius+1;});
}
function landingSite(x:number,z:number,home:FlightHome,altitude=0,heading=0):LandingSite|null {
  if(home.kind==="helicopter"){
    if((overHospitalRoofPad(x,z)||Math.hypot(x-home.x,z-home.z)<4.6)&&altitude>=HOSPITAL_ROOF_Y+3)return {x:home.x,z:home.z,yaw:home.yaw,label:"HOSPITAL ROOF",remote:false,y:HOSPITAL_ROOF_Y};
    const refuel=westMedicalRefuelPadAt(x,z);
    if(refuel&&altitude>=refuel.y+3)return {x:refuel.x,z:refuel.z,y:refuel.y,yaw:refuel.yaw,label:"AIR AMBULANCE REFUEL",remote:true};
    const y=clearMedicalLanding(x,z,altitude,heading);
    return y===null?null:{x,z,yaw:heading-Math.PI,label:"CLEAR GROUND",remote:true,y};
  }
  if(overWestAirportApron(x,z))return {x:home.x,z:home.z,yaw:home.yaw,label:"AIRPORT",remote:false};
  const pad=gyroPadAt(x,z);
  return pad&&!occupiedPad(pad,home.id)?{x:pad.x,z:pad.z,yaw:pad.yaw,label:pad.short,remote:true}:null;
}
function limitFlight(x:number,z:number,y:number,previousX:number){
  if(previousX<bounds.west&&x<bounds.west)z=clamp(z,GOLD_NORTH+12,WEST_TERRAIN_SOUTH-12);
  const westCorridor=z>=GOLD_NORTH+12&&z<=WEST_TERRAIN_SOUTH-12;
  return {x:clamp(x,westCorridor?WEST_HIGHWAY_END_X:bounds.west,bounds.east),z:clamp(z,bounds.north,bounds.south),y:clamp(y,-95,bounds.ceiling)};
}

function makePanel(){
  const canvas=document.createElement("canvas");canvas.width=1200;canvas.height=390;
  const ctx=canvas.getContext("2d")!;
  const texture=new CanvasTexture(canvas);texture.colorSpace=SRGBColorSpace;texture.anisotropy=4;
  return {canvas,ctx,texture};
}
function drawPanel(ctx:CanvasRenderingContext2D,t:Telemetry,time:number,medical:boolean){
  const flightFuelSeconds=fuelCapacity(medical);
  if(medical){drawMedicalPanel(ctx,{...t,altitude:t.altitude??0},time,flightFuelSeconds);return;}
  const w=1200,h=390;
  ctx.fillStyle="#20282c";ctx.fillRect(0,0,w,h);
  const gradient=ctx.createLinearGradient(0,0,0,h);gradient.addColorStop(0,"#485359");gradient.addColorStop(.13,"#22292d");gradient.addColorStop(1,"#12181b");ctx.fillStyle=gradient;ctx.fillRect(0,0,w,h);
  ctx.strokeStyle="#798185";ctx.lineWidth=7;ctx.strokeRect(12,12,w-24,h-24);
  ctx.font="bold 30px Arial";ctx.textAlign="center";ctx.fillStyle="#c5d2d6";ctx.fillText(medical?"BLUFF AIR AMBULANCE  •  BLUFF-01":"BLUFF AVIATION  •  GYROCOPTER",w/2,46);
  function gauge(x:number,y:number,label:string,value:number,max:number,unit:string){
    const r=111;ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fillStyle="#101619";ctx.fill();ctx.lineWidth=8;ctx.strokeStyle="#7a858a";ctx.stroke();
    for(let i=0;i<=12;i++){
      const a=Math.PI*.75+Math.PI*1.5*i/12;
      const inner=i%3===0?r-21:r-13;ctx.beginPath();ctx.moveTo(x+Math.cos(a)*inner,y+Math.sin(a)*inner);ctx.lineTo(x+Math.cos(a)*(r-8),y+Math.sin(a)*(r-8));ctx.strokeStyle="#e4e8dc";ctx.lineWidth=i%3===0?4:2;ctx.stroke();
    }
    const angle=Math.PI*.75+Math.PI*1.5*clamp(value/max,0,1);ctx.lineWidth=5;ctx.strokeStyle="#ffb94b";ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+Math.cos(angle)*81,y+Math.sin(angle)*81);ctx.stroke();
    ctx.fillStyle="#afb7b8";ctx.beginPath();ctx.arc(x,y,9,0,Math.PI*2);ctx.fill();
    ctx.font="bold 28px Arial";ctx.fillStyle="#eef3e5";ctx.fillText(label,x,y-52);
    ctx.font="bold 30px monospace";ctx.fillStyle="#a4e1b4";ctx.fillText(unit==="%"?formatFuelPercent(value/max):Math.round(value)+" "+unit,x,y+66);
  }
  // Replace the altimeter and old sweep-style heading gauge with one readable compass.
  // The compass card rotates under a fixed aircraft and red heading index.
  gauge(215,182,"SPEED",t.speed*3.6,medical?280:190,"km/h");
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
  const status=t.stage==="recovery"?"FUEL EMPTY • AUTO RETURN":t.stage==="landing"?(t.fuelSeconds<=0?"FUEL EMPTY • AUTO LANDING":"LANDING • W TO ABORT"):t.stage==="parked"?"REFUELED • W TAKE OFF • E EXIT":t.stage==="takeoff"?"LIFTING OFF":t.padRestricted?(medical?"LANDING AREA NOT CLEAR":"EMERGENCY ONLY • DO NOT LAND"):t.padOccupied?"PAD OCCUPIED • DO NOT LAND":t.padRequired?"LANDING PAD REQUIRED":t.padLabel?`${t.padLabel} • HOLD S TO LAND`:t.fuelSeconds<=flightFuelSeconds*.1?"CRITICAL FUEL • FIND PAD NOW":t.fuelSeconds<=flightFuelSeconds*.25?"LOW FUEL • FIND LANDING PAD":"FLIGHT MODE";
  if(t.obstacleWarning&&t.stage==="airborne"){
    ctx.fillStyle=Math.floor(time*4)%2===0?"#c51b25":"#671018";ctx.fillRect(50,302,1100,60);
    ctx.font="bold 32px Arial";ctx.fillStyle="#ffffff";ctx.textAlign="center";ctx.fillText("CRASH WARNING  •  PULL UP / TURN AWAY",600,340,1020);return;
  }
  ctx.fillStyle="#101719";ctx.fillRect(50,302,1100,60);
  ctx.fillStyle=Math.sin(time*5)>-.25?"#93e9ac":"#34664a";ctx.beginPath();ctx.arc(83,332,10,0,Math.PI*2);ctx.fill();
  ctx.font="bold 22px Arial";ctx.fillStyle="#a9d9b1";ctx.textAlign="left";ctx.fillText(status,106,340,420);
  ctx.textAlign="right";ctx.fillStyle="#f2d68c";ctx.font="bold 21px Arial";ctx.fillText("W FLY / HOVER   S LAND   E EXIT PARKED",1120,340,570);
}
export default function GyroFlightControls(){
  const {camera,gl}=useThree();
  const id=useGameStore(state=>state.flightId);
  const medical=id===medicalHome.id;
  const flightFuelSeconds=fuelCapacity(medical);
  const travelMultiplier=flightTravelMultiplier(medical);
  const home=useMemo(()=>medical?medicalHome:gyros.find(c=>c.id===id),[id,medical]);
  const initialMedical=useMemo(()=>medical?useGameStore.getState().medicalParked:null,[medical]);
  const craft=useMemo(()=>home?(home.kind==="helicopter"?(initialMedical?.remote?{...home,...initialMedical}:home):getWestAirportAircraftPose(home)):undefined,[home,initialMedical]);
  const liftAltitude=takeoffAltitude+(medical?HOSPITAL_ROOF_Y:0),parkedAltitude=parkedY+(medical?HOSPITAL_ROOF_Y:0);
  const stormCabinLight=useRef<PointLight>(null),reducedMotion=useRef(false);
  const cockpit=useRef<Group>(null),rotor=useRef<Group>(null),stick=useRef<Group>(null);
  const panel=useMemo(makePanel,[]);
  useEffect(()=>()=>panel.texture.dispose(),[panel]);
  const keys=useRef(new Set<string>()),heading=useRef(0),pitch=useRef(0),roll=useRef(0),speed=useRef(0),stage=useRef<Stage>("parked"),initialized=useRef(false),panelTimer=useRef(0);
  const position=useRef(new Vector3()),target=useRef(new Vector3());
  const obstacleWarning=useRef(false),warningTimer=useRef(0),warningScan=useRef<FlightWarningScan|null>(null);
  const debugFlight=useRef(false),motion=useRef({elapsed:0,distance:0,rate:0});
  const landing=useRef<LandingSite|null>(null),parkedPose=useRef<LandingSite|null>(null);
  const landCheck=useRef<LandingSite|null>(null),landTimer=useRef(0);
  const fuelSeconds=useRef(flightFuelSeconds),fuelOut=useRef(false);
  const engineAudio=useRef<GyroEngineAudio|null>(null);
  const touch=useRef<{x:number;y:number}|null>(null);
  useEffect(()=>{
    if(!craft){useGameStore.setState({mode:"street",flightId:null});return;}
    const pad=medical?undefined:gyroPadAt(craft.x,craft.z);
    parkedPose.current={x:craft.x,z:craft.z,yaw:craft.yaw,label:medical?(initialMedical?.remote?(westMedicalRefuelPadAt(craft.x,craft.z)?"AIR AMBULANCE REFUEL":"CLEAR GROUND"):"HOSPITAL ROOF"):pad?.short??"AIRPORT",remote:medical?!!initialMedical?.remote:!!pad,y:medical?(initialMedical?.remote?initialMedical.y:HOSPITAL_ROOF_Y):undefined};landing.current=null;landCheck.current=null;landTimer.current=0;
    position.current.set(craft.x,medical?(parkedPose.current.y??HOSPITAL_ROOF_Y)+parkedY:parkedAltitude+(pad ? .048 : 0),craft.z);
    heading.current=craft.yaw+Math.PI;pitch.current=0;roll.current=0;speed.current=0;stage.current="parked";panelTimer.current=0;fuelSeconds.current=flightFuelSeconds;fuelOut.current=false;obstacleWarning.current=false;warningTimer.current=0;warningScan.current=null;
    // Preview only: a direct west-lot flight starts already hovering above the
    // highway, never parked inside a completed house or its busy yard.
    const previewLotFlight=medical&&!!initialMedical?.remote&&process.env.NEXT_PUBLIC_VERCEL_ENV!=="production"&&new URLSearchParams(window.location.search).get("flight")==="1"&&new URLSearchParams(window.location.search).has("westLot");
    if(previewLotFlight){position.current.y=Math.min(bounds.ceiling-2,Math.max((parkedPose.current.y??0)+42,protectedFlightFloor(craft.x,craft.z)+15));stage.current="airborne";pitch.current=-.18;}
    const previewRefuelAirborne=medical&&!!initialMedical?.remote&&process.env.NEXT_PUBLIC_VERCEL_ENV!=="production"&&new URLSearchParams(window.location.search).get("medicalRefuel")==="airborne"&&!!westMedicalRefuelPadAt(craft.x,craft.z);
    if(previewRefuelAirborne){position.current.y=(parkedPose.current.y??0)+28;stage.current="airborne";pitch.current=-.35;fuelSeconds.current=flightFuelSeconds*.25;}
    camera.rotation.order="YXZ";camera.position.copy(position.current);camera.rotation.set(pitch.current,heading.current,0,"YXZ");
    if(camera instanceof PerspectiveCamera){camera.fov=medical?82:76;camera.near=.22;camera.far=OUTDOOR_VIEW_DISTANCE;camera.updateProjectionMatrix();}
    initialized.current=true;
    westLightningVisual.flightAirborne=false;
    reducedMotion.current=window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    debugFlight.current=medical&&process.env.NEXT_PUBLIC_VERCEL_ENV!=="production"&&new URLSearchParams(window.location.search).get("flightDebug")==="1";
    motion.current={elapsed:0,distance:0,rate:0};
    const engine=createGyroEngineAudio();engineAudio.current=engine;
    const down=(e:KeyboardEvent)=>{
      if(!flightKeys.has(e.code))return;
      e.preventDefault();
      keys.current.add(e.code);engine?.resume();
      if(!document.pointerLockElement&&e.isTrusted&&window.matchMedia("(any-pointer: fine)").matches)requestGameMouseLock();
    };
    const up=(e:KeyboardEvent)=>keys.current.delete(e.code);
    const aim=(dx:number,dy:number)=>{
      if(stage.current==="parked"||stage.current==="landing"||stage.current==="recovery")return;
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
    return ()=>{westLightningVisual.flightAirborne=false;engine?.stop();engineAudio.current=null;initialized.current=false;keys.current.clear();window.removeEventListener("keydown",down);window.removeEventListener("keyup",up);window.removeEventListener("mousemove",mouse);window.removeEventListener("blur",reset);document.removeEventListener("pointerlockchange",lock);gl.domElement.removeEventListener("click",click);gl.domElement.removeEventListener("touchstart",ts);gl.domElement.removeEventListener("touchmove",tm);gl.domElement.removeEventListener("touchend",te);gl.domElement.removeEventListener("touchcancel",te);};
  },[craft,camera,gl,medical,parkedAltitude,flightFuelSeconds,initialMedical]);
  useFrame(({clock},delta)=>{
    if(!initialized.current||!craft||!home)return;
    const dt=flightStepDuration(delta,medical),p=position.current,command=keys.current,active=stage.current;
    const startX=p.x,startZ=p.z;
    const exitAircraft=()=>{
      const site=parkedPose.current;
      if(!site)return;
      const pose={...craft,x:site.x,z:site.z,yaw:site.yaw};
      if(!medical)setWestAirportAircraftPose(craft.id,pose.x,pose.z,pose.yaw);
      if(medical){
        const y=site.y??HOSPITAL_ROOF_Y,remote=site.remote,c=Math.cos(site.yaw),s=Math.sin(site.yaw);
        const exit=remote?{x:site.x+c*2.65+s*1.736,z:site.z-s*2.65+c*1.736,yaw:site.yaw+Math.PI/2}:hospitalPilotExit();
        useGameStore.setState({mode:"street",walkingView:"third",flightId:null,medicalParked:remote?{x:site.x,z:site.z,y,yaw:site.yaw,remote:true}:null,medicalExcursion:remote,streetEntry:[exit.x,townData.streetSpawn[1]+y,exit.z],streetEntryYaw:exit.yaw,fuelOutNotice:fuelOut.current});
      }else{
        const exit=gyroExitPoint(pose);
        useGameStore.setState({mode:"street",flightId:null,streetEntry:[exit.x,townData.streetSpawn[1],exit.z],streetEntryYaw:exit.yaw+Math.PI,fuelOutNotice:fuelOut.current});
      }
    };
    const beginLanding=(site:LandingSite)=>{
      landing.current=site;
      target.current.set(site.x,medical?(site.y??HOSPITAL_ROOF_Y)+parkedY:parkedAltitude+(site.remote ? .048 : 0),site.z);
      stage.current="landing";speed.current=0;
    };
    if(command.has("KeyE")){command.delete("KeyE");if(active==="parked"){exitAircraft();return;}}
    if(active==="parked"&&command.has("KeyW")&&!command.has("KeyS")){
      fuelSeconds.current=flightFuelSeconds;fuelOut.current=false;
      stage.current="takeoff";pitch.current=.1;
    }
    // Refuel on every completed touchdown; in-flight hovering also consumes fuel.
    if(stage.current!=="parked"&&!fuelOut.current){
      const left=fuelSeconds.current-Math.max(0,delta);
      fuelSeconds.current=left<.001?0:left;
      if(fuelSeconds.current===0){
        fuelOut.current=true;command.clear();speed.current=0;
        const existing=stage.current==="landing"?landing.current:null;
        // Gyros always return to their original numbered airport bay when empty.
        const nearby=medical?(existing??landingSite(p.x,p.z,home,p.y,heading.current)):overWestAirportApron(p.x,p.z)?{x:home.x,z:home.z,yaw:home.yaw,label:"AIRPORT",remote:false}:null;
        if(nearby)beginLanding(nearby);
        else {
          landing.current={x:home.x,z:home.z,yaw:home.yaw,label:medical?"HOSPITAL ROOF":"AIRPORT",remote:false,y:medical?HOSPITAL_ROOF_Y:undefined};
          target.current.set(home.x,parkedAltitude,home.z);stage.current="recovery";
        }
      }
    }
    if(stage.current==="airborne"&&command.has("KeyS")&&!command.has("KeyW")){
      const site=medical?(speed.current*travelMultiplier<=6&&landCheck.current?landingSite(p.x,p.z,home,p.y,heading.current):null):landingSite(p.x,p.z,home);
      if(site)beginLanding(site);
    }
    if(active==="landing"&&!fuelOut.current&&command.has("KeyW")){
      stage.current=medical?"airborne":p.y<liftAltitude?"takeoff":"airborne";landing.current=null;
      speed.current=stage.current==="takeoff"?0:13;pitch.current=.12;
    }
    if(stage.current==="takeoff"){
      // Arcade vertical lift on the large apron, ensuring nearby static
      // rotorcraft cannot clip through the cockpit during departure.
      const launchY=medical?(parkedPose.current?.y??HOSPITAL_ROOF_Y)+takeoffAltitude:liftAltitude;
      p.y=Math.min(launchY,p.y+11*dt);speed.current=0;
      if(p.y>=launchY-.02){stage.current="airborne";pitch.current=.07;speed.current=command.has("KeyW")?13:0;}
    }else if(stage.current==="airborne"){
      if(command.has("KeyW"))speed.current=Math.min(medical?280/3.6:52,speed.current+(medical?26:18)*dt);
      else speed.current=Math.max(0,speed.current-30*dt);
      if(command.has("KeyA")){heading.current+=.85*dt;roll.current=.18;}
      if(command.has("KeyD")){heading.current-=.85*dt;roll.current=-.18;}
      const vx=-Math.sin(heading.current)*Math.cos(pitch.current),vz=-Math.cos(heading.current)*Math.cos(pitch.current);
      const velocity=speed.current*travelMultiplier;
      const vy=Math.sin(pitch.current)*velocity;
      const next=limitFlight(p.x+vx*velocity*dt,p.z+vz*velocity*dt,p.y+vy*dt,p.x);
      // The low general flight floor remains, but mountains, trees, signs,
      // watercraft, bridges and buildings are now real obstacles for both types.
      const floor=Math.max(protectedFlightFloor(next.x,next.z),protectedFlightFloor(next.x+vx*22,next.z+vz*22)-10,protectedFlightFloor(next.x+vx*44,next.z+vz*44)-23);
      next.y=Math.min(bounds.ceiling,Math.max(next.y,floor));
      const kind=medical?"helicopter":"gyro";
      if(sweptFlightObstacle(p,next,heading.current,kind)){
        command.clear();speed.current=0;obstacleWarning.current=false;initialized.current=false;
        if(medical){
          const exit=hospitalPilotExit();
          useGameStore.setState({mode:"street",walkingView:"third",flightId:null,medicalParked:null,medicalExcursion:false,streetEntry:[exit.x,townData.streetSpawn[1]+HOSPITAL_ROOF_Y,exit.z],streetEntryYaw:exit.yaw,fuelOutNotice:false,flightCrashNotice:true});
        }else{
          // Always restore the original aircraft bay, not a remote landing pad.
          setWestAirportAircraftPose(craft.id,home.x,home.z,home.yaw);
          const exit=gyroExitPoint({x:home.x,z:home.z,yaw:home.yaw});
          useGameStore.setState({mode:"street",flightId:null,medicalExcursion:false,streetEntry:[exit.x,townData.streetSpawn[1],exit.z],streetEntryYaw:exit.yaw+Math.PI,fuelOutNotice:false,flightCrashNotice:true});
        }
        return;
      }
      p.set(next.x,next.y,next.z);
      warningTimer.current+=dt;
      if(medical){
        landTimer.current+=dt;
        if(landTimer.current>=.4){landTimer.current=0;landCheck.current=speed.current*travelMultiplier<=6?landingSite(p.x,p.z,home,p.y,heading.current):null;}
      }
      if(!warningScan.current&&warningTimer.current>=(medical?.24:.1)){
        warningTimer.current=0;
        warningScan.current=beginFlightWarningScan(p,{x:vx*velocity,y:vy,z:vz*velocity},heading.current,kind);
      }
      if(warningScan.current){
        const result=advanceFlightWarningScan(warningScan.current);
        if(result!==null){obstacleWarning.current=result;warningScan.current=null;}
      }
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
      const site=landing.current;
      if(!site)return;
      const bayHeading=site.yaw+Math.PI;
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
      const floor=aligned?target.current.y:medical?(site.y??HOSPITAL_ROOF_Y)+takeoffAltitude:liftAltitude;
      p.y=Math.max(floor,p.y-landingRate*dt);
      if(aligned&&p.y<=target.current.y+.01){
        p.copy(target.current);heading.current=bayHeading;pitch.current=0;roll.current=0;
        parkedPose.current=site;if(!medical)setWestAirportAircraftPose(craft.id,site.x,site.z,site.yaw);
        landing.current=null;stage.current="parked";speed.current=0;fuelSeconds.current=flightFuelSeconds;command.clear();
        if(fuelOut.current){exitAircraft();return;}
      }
    }
    if(stage.current!=="airborne"){warningScan.current=null;warningTimer.current=0;obstacleWarning.current=false;}
    if(debugFlight.current){
      const m=motion.current;
      if(active==="airborne"&&stage.current==="airborne"){
        m.elapsed+=Math.max(0,delta);m.distance+=Math.hypot(p.x-startX,p.z-startZ);
        if(m.elapsed>=.85){m.rate=m.distance/WEST_UNITS_PER_KM/m.elapsed*60;m.elapsed=0;m.distance=0;}
      }else{m.elapsed=0;m.distance=0;m.rate=0;}
    }
    engineAudio.current?.update(stage.current==="recovery"?"landing":stage.current,speed.current,!fuelOut.current&&command.has("KeyW"));
    roll.current=MathUtils.damp(roll.current,0,2.8,dt);
    // A brief decaying visual vibration only: the physical position,
    // heading, collision sweep and instrument readings are left untouched.
    const stormEffect=westLightningVisual;
    stormEffect.flightAirborne=stage.current==="airborne";
    const shudder=medical&&stage.current==="airborne"&&!reducedMotion.current?stormEffect.shake:0;
    const shakePhase=stormEffect.age*46;
    camera.position.copy(p);camera.rotation.set(pitch.current+Math.sin(shakePhase)*shudder*.018,
      heading.current,roll.current+Math.cos(shakePhase*.83)*shudder*.032,"YXZ");camera.updateMatrixWorld();
    if(stormCabinLight.current){
      stormCabinLight.current.color.set(stormEffect.color);
      stormCabinLight.current.intensity=medical?stormEffect.flash*2.9:0;
    }
    if(cockpit.current){cockpit.current.position.copy(camera.position);cockpit.current.quaternion.copy(camera.quaternion);}
    if(rotor.current)rotor.current.rotation.y+=(stage.current==="parked"?9:stage.current==="landing"||stage.current==="recovery"?17:22+18*Math.max(command.has("KeyW")?.45:0,speed.current/52))*dt;
    // Keep the cyclic below the compass, even at maximum pitch and bank.
    if(stick.current){stick.current.rotation.x=-pitch.current*.10;stick.current.rotation.z=roll.current;}
    panelTimer.current+=dt;
    if(panelTimer.current>.13||clock.elapsedTime<.2){
      panelTimer.current=0;const headingDegrees=normalizeHeading(-heading.current*180/Math.PI);
      const pad=medical?undefined:gyroPadAt(p.x,p.z);
      drawPanel(panel.ctx,{measuredKmPerMinute:debugFlight.current?motion.current.rate:undefined,altitude:medical?Math.max(0,p.y-flightGroundHeight(p.x,p.z)):0,speed:speed.current,heading:headingDegrees,pitch:pitch.current,stage:stage.current,padLabel:medical?(landCheck.current?.label??""):overWestAirportApron(p.x,p.z)?"AIRPORT":pad?.short??"",padOccupied:!!pad&&occupiedPad(pad,craft.id),padRestricted:medical?(stage.current==="airborne"&&command.has("KeyS")&&!landCheck.current):overHospitalRoofPad(p.x,p.z),fuelSeconds:fuelSeconds.current,obstacleWarning:obstacleWarning.current,padRequired:!medical&&stage.current==="airborne"&&command.has("KeyS")&&!overWestAirportApron(p.x,p.z)&&!pad},clock.elapsedTime,medical);panel.texture.needsUpdate=true;
    }
    useGameStore.getState().setPlayerPosition([p.x,p.y,p.z]);
  },-1);
  return <group ref={cockpit}>
    {medical?<><MedicalCockpit panel={panel.texture} rotor={rotor} stick={stick}/><pointLight ref={stormCabinLight} position={[0,.04,-.67]} intensity={0} distance={3.5} decay={1.5}/></>:<>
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
    <group ref={stick} position={[0,-.768,-.78]} scale={[.75,.45,.75]}>
      <mesh position={[0,.17,0]}><cylinderGeometry args={[.027,.044,.36,12]}/><meshStandardMaterial color="#9aa4a7" metalness={.5}/></mesh>
      <mesh position={[0,.36,0]}><capsuleGeometry args={[.057,.13,4,12]}/><meshStandardMaterial color="#22272a" roughness={.94}/></mesh>
      <mesh position={[0,.43,.018]}><sphereGeometry args={[.021,12,8]}/><meshBasicMaterial color="#c83d3d"/></mesh>
    </group>
    <group ref={rotor} position={[0,.89,-1.22]}>
      <mesh><cylinderGeometry args={[.11,.11,.07,12]}/><meshStandardMaterial color="#58676e" metalness={.5}/></mesh>
      <mesh><boxGeometry args={[3.1,.018,.12]}/><meshBasicMaterial color="#293237" transparent opacity={.45} depthWrite={false}/></mesh>
    </group>
    </>}
  </group>;
}


