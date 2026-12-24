"use client";

import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import { CanvasTexture, Group, MathUtils, PerspectiveCamera, SRGBColorSpace } from "three";
import { townData } from "@/data/town";
import { useGameStore } from "@/state/gameStore";
import { carGroundHeight, carWorld, exitCandidates, getCarPose, onDriveSurface, onRentalLot, rentalCars, rentalSolidsBlocked, setCarPose, type CarPose, type RentalCar } from "@/lib/carRentals";
import { isStreetBlocked } from "@/lib/streetCollision";
import { rentalHighwayHeading, nearWestAirport, westBridgePitch, isOnWestBridgeDeck, westAirportAircraftBlocked } from "@/lib/westWorld";
import { requestGameMouseLock } from "@/lib/gameMouseLock";

const clamp=MathUtils.clamp;
const commands=new Set(["KeyW","KeyA","KeyS","KeyD","Space","KeyE"]);
const tankDistance=2400; // demo distance budget, not a charge or real-world unit
type Telemetry={speed:number;fuel:number;steering:number;message:string};
function makeDashboard(){
  const canvas=document.createElement("canvas");canvas.width=1000;canvas.height=360;
  const ctx=canvas.getContext("2d")!,texture=new CanvasTexture(canvas);texture.colorSpace=SRGBColorSpace;texture.anisotropy=4;
  return {ctx,texture};
}
function paintDashboard(ctx:CanvasRenderingContext2D,car:RentalCar,t:Telemetry){
  const grad=ctx.createLinearGradient(0,0,0,360);grad.addColorStop(0,"#35404a");grad.addColorStop(1,"#10151b");ctx.fillStyle=grad;ctx.fillRect(0,0,1000,360);
  ctx.strokeStyle="#737e82";ctx.lineWidth=5;ctx.strokeRect(10,10,980,340);ctx.textAlign="center";
  ctx.font="bold 26px Arial";ctx.fillStyle="#e8e8dd";ctx.fillText(`BLUFF CAR RENTALS  •  ${car.name.toUpperCase()}`,500,31);
  ctx.fillStyle="#10171c";ctx.fillRect(24,46,952,59);ctx.font="bold 21px Arial";ctx.fillStyle="#e8d8a5";
  ctx.fillText("MOUSE STEER  •  HOLD W TO ACCELERATE  •  RELEASE W TO SLOW",500,69,925);
  ctx.fillText("S BRAKE / REVERSE  •  SPACE HARD BRAKE  •  E EXIT STOPPED",500,94,925);
  function gauge(x:number,y:number,label:string,value:number,max:number,display:string){
    const r=104;
    ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fillStyle="#111820";ctx.fill();ctx.lineWidth=6;ctx.strokeStyle="#a2adb0";ctx.stroke();
    for(let i=0;i<=12;i++){const a=Math.PI*.75+Math.PI*1.5*i/12;ctx.beginPath();ctx.moveTo(x+Math.cos(a)*(r-18),y+Math.sin(a)*(r-18));ctx.lineTo(x+Math.cos(a)*(r-7),y+Math.sin(a)*(r-7));ctx.strokeStyle="#e0e5dc";ctx.lineWidth=i%3===0?4:2;ctx.stroke();}
    const a=Math.PI*.75+Math.PI*1.5*clamp(value/max,0,1);ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+Math.cos(a)*75,y+Math.sin(a)*75);ctx.strokeStyle="#f8ac48";ctx.lineWidth=5;ctx.stroke();
    ctx.beginPath();ctx.arc(x,y,8,0,Math.PI*2);ctx.fillStyle="#bbc5cb";ctx.fill();
    ctx.font="bold 22px Arial";ctx.fillStyle="#e7ecdf";ctx.fillText(label,x,y-48);
    ctx.font="bold 27px monospace";ctx.fillStyle="#9ee0b0";ctx.fillText(display,x,y+58);
  }
  gauge(194,222,"SPEED",Math.abs(t.speed)*3.6,car.maxSpeed*3.6,`${Math.round(Math.abs(t.speed)*3.6)} km/h`);
  gauge(806,222,"FUEL",t.fuel,1,`${Math.ceil(t.fuel*100)}%`);
  ctx.fillStyle="#0c1319";ctx.fillRect(341,146,318,145);
  ctx.font="bold 22px Arial";ctx.fillStyle="#c8d4ce";ctx.fillText("DEMO RENTAL",500,179);
  ctx.font="bold 46px monospace";ctx.fillStyle="#f3cc7c";ctx.fillText(t.speed<-.15?"R":Math.abs(t.speed)<.15?"P":"D",500,235);
  ctx.font="bold 19px Arial";ctx.fillStyle="#c5d5d9";ctx.fillText(t.message,500,270,294);

}
function canDrive(car:RentalCar,pose:CarPose){
  if(!onDriveSurface(pose.x,pose.z)||isStreetBlocked(pose.x,pose.z,car.id))return false;
  // Check the actual nose and tail against other parked rental cars, office and aircraft.
  // Road-edge checks use the centre so the limousine can navigate tight 90-degree turns.
  for(const localZ of [-car.length*.42,car.length*.42]){
    for(const localX of [-car.width*.38,car.width*.38]){
      const p=carWorld(pose,localX,localZ);
      if(rentalSolidsBlocked(p.x,p.z,.12,car.id)|| (nearWestAirport(p.x,p.z,2)&&westAirportAircraftBlocked(p.x,p.z)))return false;
    }
  }
  return true;
}
export default function RentalDrivingControls(){
  const {camera,gl}=useThree();
  const id=useGameStore(s=>s.rentalCarId),car=rentalCars.find(c=>c.id===id);
  const panel=useMemo(makeDashboard,[]);
  const cockpit=useRef<Group>(null),wheel=useRef<Group>(null),keys=useRef(new Set<string>()),pose=useRef<CarPose>({x:0,z:0,yaw:0}),speed=useRef(0),fuel=useRef(1),clock=useRef(0),initialized=useRef(false),message=useRef("READY"),exitRequested=useRef(false);
  const mouseDelta=useRef(0),manualSteerSeconds=useRef(0),wheelAngle=useRef(0),touch=useRef<{id:number;x:number}|null>(null);
  useEffect(()=>()=>panel.texture.dispose(),[panel]);
  useEffect(()=>{
    if(!car){useGameStore.setState({mode:"street",rentalCarId:null});return;}
    pose.current={...getCarPose(car)};speed.current=0;fuel.current=1;message.current="READY";clock.current=0;exitRequested.current=false;mouseDelta.current=0;manualSteerSeconds.current=0;wheelAngle.current=0;touch.current=null;initialized.current=true;
    camera.rotation.order="YXZ";
    if(camera instanceof PerspectiveCamera){camera.fov=76;camera.near=.075;camera.far=1000;camera.updateProjectionMatrix();}
    paintDashboard(panel.ctx,car,{speed:0,fuel:1,steering:0,message:"READY"});panel.texture.needsUpdate=true;
    const down=(e:KeyboardEvent)=>{
      if(!commands.has(e.code))return;
      if(e.target instanceof HTMLElement&&e.target.closest("input,textarea,select,[contenteditable=true]"))return;
      e.preventDefault();
      if(e.code==="KeyE"){if(!e.repeat)exitRequested.current=true;return;}
      keys.current.add(e.code);
      if(e.isTrusted&&!document.pointerLockElement&&window.matchMedia("(any-pointer: fine)").matches)requestGameMouseLock();
    };
    const up=(e:KeyboardEvent)=>keys.current.delete(e.code);
    const steerByMouse=(e:MouseEvent)=>{if(document.pointerLockElement&&Number.isFinite(e.movementX))mouseDelta.current+=e.movementX;};
    const touchStart=(e:TouchEvent)=>{if(e.touches.length===1)touch.current={id:e.touches[0].identifier,x:e.touches[0].clientX};};
    const touchMove=(e:TouchEvent)=>{const active=touch.current;if(!active)return;const t=Array.from(e.touches).find(q=>q.identifier===active.id);if(!t)return;e.preventDefault();mouseDelta.current+=(t.clientX-active.x)*1.65;active.x=t.clientX;};
    const touchEnd=()=>{touch.current=null;};
    const reset=()=>{keys.current.clear();speed.current=0;mouseDelta.current=0;touch.current=null;};
    const lock=()=>{if(!document.pointerLockElement)reset();};
    const click=()=>{if(!document.pointerLockElement&&window.matchMedia("(any-pointer: fine)").matches)requestGameMouseLock();};
    window.addEventListener("keydown",down);window.addEventListener("keyup",up);window.addEventListener("blur",reset);window.addEventListener("mousemove",steerByMouse);
    document.addEventListener("pointerlockchange",lock);gl.domElement.addEventListener("click",click);gl.domElement.addEventListener("touchstart",touchStart,{passive:true});gl.domElement.addEventListener("touchmove",touchMove,{passive:false});gl.domElement.addEventListener("touchend",touchEnd);gl.domElement.addEventListener("touchcancel",touchEnd);
    return ()=>{initialized.current=false;keys.current.clear();window.removeEventListener("keydown",down);window.removeEventListener("keyup",up);window.removeEventListener("blur",reset);window.removeEventListener("mousemove",steerByMouse);document.removeEventListener("pointerlockchange",lock);gl.domElement.removeEventListener("click",click);gl.domElement.removeEventListener("touchstart",touchStart);gl.domElement.removeEventListener("touchmove",touchMove);gl.domElement.removeEventListener("touchend",touchEnd);gl.domElement.removeEventListener("touchcancel",touchEnd);};
  },[car,camera,gl,panel]);
  useFrame((_,delta)=>{
    if(!car||!initialized.current)return;
    const dt=Math.min(delta,.09),p=pose.current,k=keys.current;
    if(exitRequested.current){
      exitRequested.current=false;
      if(Math.abs(speed.current)>.6){message.current="STOP TO EXIT";}
      else{
        // Returning a rental at its own lot restores its original assigned bay.
        // At every other destination, the car stays at the actual parked position.
        const returning=onRentalLot(p.x,p.z);
        const parked:CarPose=returning?{x:car.x,z:car.z,yaw:car.yaw}:{...p};
        setCarPose(car.id,parked);
        const exit=exitCandidates(car,parked).find(q=>!isStreetBlocked(q.x,q.z));
        if(exit){
          const exitYaw=Math.atan2(exit.x-parked.x,exit.z-parked.z);
          useGameStore.setState({mode:"street",rentalCarId:null,streetEntry:[exit.x,townData.streetSpawn[1],exit.z],streetEntryYaw:exitYaw});return;
        }
        setCarPose(car.id,p);
        message.current="PARK ON CLEAR GROUND";
      }
    }
    const steer=(k.has("KeyA")?1:0)-(k.has("KeyD")?1:0);
    const movingBefore=speed.current;
    const mouseTurn=clamp(-mouseDelta.current*.0026,-.60,.60);mouseDelta.current=0;
    manualSteerSeconds.current=Math.max(0,manualSteerSeconds.current-dt);
    if(mouseTurn!==0){p.yaw+=mouseTurn;manualSteerSeconds.current=.75;}
    if(steer)manualSteerSeconds.current=.75;
    wheelAngle.current=MathUtils.damp(wheelAngle.current,clamp(steer*.8+mouseTurn*8,-.9,.9),10,dt);
    const accelerate=k.has("KeyW")&&!k.has("KeyS")&&fuel.current>0;
    const brake=k.has("KeyS")&&!k.has("KeyW");
    const hardBrake=k.has("Space")||fuel.current<=0;
    const target=hardBrake?0:accelerate?car.maxSpeed:brake?(speed.current>.35?0:-4.8):0;
    const rate=hardBrake?31:accelerate?(speed.current<target?car.accel:19):brake?(speed.current>.35?27:7):30;
    speed.current+=clamp(target-speed.current,-rate*dt,rate*dt);
    // Steering at a crawl is deliberately responsive so players can make sharp junctions.
    const v=speed.current;
    if(Math.abs(v)>.08){
      if(steer)p.yaw+=steer*Math.sign(v)*Math.min(2.5,.65+Math.abs(v)*.23)*dt;
      else if(v>1&&p.x<-115&&manualSteerSeconds.current<=0){
        const desired=rentalHighwayHeading(p.x,p.z,p.yaw,v);
        if(desired!==null){const err=Math.atan2(Math.sin(desired-p.yaw),Math.cos(desired-p.yaw));p.yaw+=clamp(err,-2.75*dt,2.75*dt);}
      }
    }
    const steps=Math.max(1,Math.ceil(Math.abs(v)*dt/.18)),step=dt/steps;
    let collision=false;
    for(let i=0;i<steps;i++){
      if(Math.abs(speed.current)<.015)break;
      const next={x:p.x-Math.sin(p.yaw)*speed.current*step,z:p.z-Math.cos(p.yaw)*speed.current*step,yaw:p.yaw};
      if(!canDrive(car,next)){speed.current=0;collision=true;message.current="BRAKE / REVERSE & STEER";break;}
      const travel=Math.hypot(next.x-p.x,next.z-p.z);
      p.x=next.x;p.z=next.z;fuel.current=Math.max(0,fuel.current-travel/tankDistance);
    }
    // Permit a slight steering correction at a standstill after contacting a road edge.
    if(steer&&Math.abs(v)<=.08&&k.has("KeyW")&&fuel.current>0)p.yaw+=steer*1.25*dt;
    if(!collision&&Math.abs(speed.current)>.5)message.current=nearWestAirport(p.x,p.z,.1)?"AIRPORT • PARK & PRESS E":"DRIVING";
    if(fuel.current<=0)message.current="FUEL EMPTY • STOP & EXIT";
    if(Math.abs(movingBefore)>0||Math.abs(speed.current)>0||steer||mouseTurn)setCarPose(car.id,p);
    const ground=carGroundHeight(p.x,p.z),tilt=isOnWestBridgeDeck(p.x,p.z)?westBridgePitch(p.x,-Math.sin(p.yaw))*.7:0;
    camera.position.set(p.x,ground+(car.id==="CAR-03"?1.74:1.37),p.z);
    camera.rotation.set(tilt,p.yaw,0,"YXZ");camera.updateMatrixWorld();
    if(cockpit.current){cockpit.current.position.copy(camera.position);cockpit.current.quaternion.copy(camera.quaternion);}
    if(wheel.current)wheel.current.rotation.z=wheelAngle.current;
    clock.current+=dt;
    if(clock.current>.09){clock.current=0;paintDashboard(panel.ctx,car,{speed:speed.current,fuel:fuel.current,steering:steer,message:message.current});panel.texture.needsUpdate=true;}
    useGameStore.getState().setPlayerPosition([p.x,camera.position.y,p.z]);
  },-1);
  if(!car)return null;
  return <group ref={cockpit}>
    <mesh position={[0,-.37,-1.1]}><boxGeometry args={[1.83,.62,.30]}/><meshStandardMaterial color="#20262c" roughness={.8}/></mesh>
    <mesh position={[0,-.32,-.935]} rotation={[-.08,0,0]}><planeGeometry args={[1.74,.626]}/><meshBasicMaterial map={panel.texture} toneMapped={false}/></mesh>
    <mesh position={[0,-.71,-1.83]}><boxGeometry args={[1.77,.19,1.31]}/><meshStandardMaterial color={car.color} metalness={.38} roughness={.32}/></mesh>
    <mesh position={[0,.66,-1.14]}><boxGeometry args={[1.84,.055,.10]}/><meshStandardMaterial color="#272e32"/></mesh>
    {[-1,1].map(s=><group key={s}>
      <mesh position={[s*.87,.04,-1.12]} rotation={[0,0,s*.14]}><boxGeometry args={[.064,1.22,.085]}/><meshStandardMaterial color="#282e32"/></mesh>
      <mesh position={[s*.97,-.18,-1.06]}><boxGeometry args={[.27,.13,.16]}/><meshStandardMaterial color={car.color}/></mesh>
      <mesh position={[s*.97,-.18,-.965]}><planeGeometry args={[.23,.095]}/><meshStandardMaterial color="#8799a0" metalness={.8} roughness={.16}/></mesh>
    </group>)}
    <group ref={wheel} position={[-.35,-.67,-.73]} scale={.82}>
      <mesh><torusGeometry args={[.23,.035,8,28]}/><meshStandardMaterial color="#171b20" roughness={.9}/></mesh>
      <mesh><boxGeometry args={[.39,.045,.035]}/><meshStandardMaterial color="#333b42"/></mesh>
      <mesh><boxGeometry args={[.13,.13,.05]}/><meshStandardMaterial color="#222a31"/></mesh>
      <mesh position={[0,-.12,0]}><boxGeometry args={[.055,.19,.035]}/><meshStandardMaterial color="#333b42"/></mesh>
    </group>
  </group>;
}
