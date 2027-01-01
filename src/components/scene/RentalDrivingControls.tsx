"use client";

import { OUTDOOR_VIEW_DISTANCE } from "@/lib/outdoorView";

import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import { BufferGeometry, CanvasTexture, Float32BufferAttribute, Group, MathUtils, PerspectiveCamera, Quaternion, SRGBColorSpace, Vector3 } from "three";
import { townData } from "@/data/town";
import { useGameStore } from "@/state/gameStore";
import { carGroundHeight, carWorld, exitCandidates, getCarPose, onDriveSurface, onRentalLot, rentalCars, rentalSolidsBlocked, setCarPose, type CarPose, type RentalCar } from "@/lib/carRentals";
import { isStreetBlocked } from "@/lib/streetCollision";
import { marinaLaunch,marinaLot } from "@/lib/marina";
import { resortParkingObstacle,golfRoadEndVehicleObstacle } from "@/lib/resortHighway";
import { rentalHighwayHeading, nearWestAirport, westBridgePitch, isOnWestBridgeDeck, westAirportAircraftBlocked } from "@/lib/westWorld";
import { WEST_HIGHWAY_START_X,westHighwayDrive,westTerrainSurface,westRoadPose } from "@/lib/westHighway";
import { roadTravelMultiplier,travelSubsteps } from "@/lib/vehicleTravel";
import {wildlifeVehicleContact} from "@/lib/wildlifeContact";
import { requestGameMouseLock } from "@/lib/gameMouseLock";

const clamp=MathUtils.clamp;
const commands=new Set(["KeyW","KeyA","KeyS","KeyD","Space","KeyE"]);
const tankDistance=2400; // demo distance budget, not a charge or real-world unit
type Telemetry={speed:number;fuel:number;steering:number;message:string};
// The cockpit is a camera-local visual shell; real car dimensions and steering stay unchanged.
function makeDashboard(){
  const canvas=document.createElement("canvas");canvas.width=1080;canvas.height=228;
  const ctx=canvas.getContext("2d")!,texture=new CanvasTexture(canvas);texture.colorSpace=SRGBColorSpace;texture.anisotropy=4;
  return {ctx,texture};
}
function paintDashboard(ctx:CanvasRenderingContext2D,car:RentalCar,t:Telemetry){
  ctx.clearRect(0,0,1080,228);
  // Each instrument has its own recessed, bevelled housing. Centre is smallest.
  const gauge=(x:number,w:number)=>{
    const y=8,h=212,c=23;
    ctx.beginPath();ctx.moveTo(x+c,y);ctx.lineTo(x+w-c,y);ctx.lineTo(x+w,y+c);
    ctx.lineTo(x+w,y+h-c);ctx.lineTo(x+w-c,y+h);ctx.lineTo(x+c,y+h);
    ctx.lineTo(x,y+h-c);ctx.lineTo(x,y+c);ctx.closePath();
    const grad=ctx.createLinearGradient(0,y,0,y+h);
    grad.addColorStop(0,"#222b33");grad.addColorStop(1,"#090e14");
    ctx.fillStyle=grad;ctx.fill();ctx.strokeStyle="#515d66";ctx.lineWidth=8;ctx.stroke();
    ctx.strokeStyle="#141c24";ctx.lineWidth=2;ctx.stroke();
  };
  gauge(10,350);gauge(379,322);gauge(720,350);
  ctx.fillStyle="#d9e1e5";ctx.font="bold 32px Arial";ctx.textAlign="center";
  ctx.fillText("SPEED",185,52);ctx.fillText("FUEL",895,52);
  ctx.fillStyle="#b0efc2";ctx.font="bold 70px monospace";
  ctx.fillText(String(Math.round(Math.abs(t.speed)*3.6)),151,129,174);
  ctx.font="bold 27px Arial";ctx.fillText("km/h",275,125);
  ctx.font="bold 64px monospace";ctx.fillText(`${Math.ceil(t.fuel*100)}%`,895,129);
  const fuel=clamp(t.fuel,0,1);
  ctx.fillStyle="#334147";ctx.fillRect(43,168,284,15);ctx.fillRect(753,168,284,15);
  ctx.fillStyle="#77cf9b";ctx.fillRect(43,168,284*clamp(Math.abs(t.speed)/car.maxSpeed,0,1),15);
  ctx.fillStyle=fuel<.15?"#ef6960":fuel<.3?"#f3c567":"#77cf9b";ctx.fillRect(753,168,284*fuel,15);
  ctx.font="bold 28px Arial";ctx.fillStyle="#e2e8ec";ctx.fillText(car.name.toUpperCase(),540,52,290);
  ctx.font="bold 67px monospace";ctx.fillStyle="#f3cc7c";
  ctx.fillText(t.speed<-.15?"R":Math.abs(t.speed)<.15?"P":"D",540,124);
  // Keep long collision/parking notices legible in the smaller centre instrument.
  const lines=t.message.includes(" • ")?t.message.split(" • "):t.message.includes(" / ")?t.message.split(" / "):[t.message];
  ctx.font="bold 25px Arial";ctx.fillStyle="#dbe3e8";
  lines.slice(0,2).forEach((line,i)=>ctx.fillText(line,540,lines.length>1?160+i*30:177,286));
}
function makeHood(){
  const g=new BufferGeometry();
  // Taper the visible hood to 0.62 at the nose and 0.72 at the cowl.
  const p=[-.36,-.77,-1.39,.36,-.77,-1.39,-.31,-.86,-2.55,.31,-.86,-2.55,
    -.36,-.88,-1.39,.36,-.88,-1.39,-.31,-.97,-2.55,.31,-.97,-2.55];
  g.setAttribute("position",new Float32BufferAttribute(p,3));
  g.setIndex([0,1,2,1,3,2,0,4,1,1,4,5,0,2,4,2,6,4,1,5,3,3,5,7,2,3,6,3,7,6,4,6,5,5,6,7]);
  g.computeVertexNormals();return g;
}
function CabinPillar({side}:{side:number}){
  // Top runs rearward over the side of the seated driver/passenger.
  const bottom=new Vector3(side*1.10,-.65,-1.20),top=new Vector3(side*.97,.68,-.59);
  const axis=top.clone().sub(bottom),mid=bottom.clone().add(top).multiplyScalar(.5);
  const rotation=new Quaternion().setFromUnitVectors(new Vector3(0,1,0),axis.clone().normalize());
  return <mesh position={mid} quaternion={rotation}><boxGeometry args={[.095,axis.length(),.105]}/><meshStandardMaterial color="#42474c" roughness={.9}/></mesh>;
}
function canDrive(car:RentalCar,pose:CarPose){
  if(!onDriveSurface(pose.x,pose.z)||isStreetBlocked(pose.x,pose.z,car.id))return false;
  // Check the actual nose and tail against other parked rental cars, office and aircraft.
  // Road-edge checks use the centre so the limousine can navigate tight 90-degree turns.
  for(const localZ of [-car.length*.42,car.length*.42]){
    for(const localX of [-car.width*.38,car.width*.38]){
      const p=carWorld(pose,localX,localZ);
      // Keep the entire bumper/tyres on the concrete launch at the
      // water's edge, and prevent crossing other marina curbs onto the pier.
      if(pose.z>marinaLot.maxZ-car.length&&pose.x>=marinaLot.minX&&pose.x<=marinaLot.maxX&&p.z>marinaLaunch.north&&
        (Math.abs(p.x-marinaLaunch.x)>marinaLaunch.halfWidth-.18||p.z>197.92))return false;
      if(rentalSolidsBlocked(p.x,p.z,.12,car.id)||resortParkingObstacle(p.x,p.z,.12)||golfRoadEndVehicleObstacle(p.x,p.z,.12)|| (nearWestAirport(p.x,p.z,2)&&westAirportAircraftBlocked(p.x,p.z)))return false;
    }
  }
  return true;
}
export default function RentalDrivingControls(){
  const {camera,gl}=useThree();
  const id=useGameStore(s=>s.rentalCarId),car=rentalCars.find(c=>c.id===id);
  const panel=useMemo(makeDashboard,[]),hood=useMemo(makeHood,[]);
  const cockpit=useRef<Group>(null),wheel=useRef<Group>(null),keys=useRef(new Set<string>()),pose=useRef<CarPose>({x:0,z:0,yaw:0}),speed=useRef(0),fuel=useRef(1),clock=useRef(0),initialized=useRef(false),message=useRef("READY"),exitRequested=useRef(false);
  const mouseDelta=useRef(0),manualSteerSeconds=useRef(0),wheelAngle=useRef(0),touch=useRef<{id:number;x:number}|null>(null);
  useEffect(()=>()=>panel.texture.dispose(),[panel]);
  useEffect(()=>()=>hood.dispose(),[hood]);
  useEffect(()=>{
    if(!car){useGameStore.setState({mode:"street",rentalCarId:null});return;}
    pose.current={...getCarPose(car)};speed.current=0;fuel.current=1;message.current="READY";clock.current=0;exitRequested.current=false;mouseDelta.current=0;manualSteerSeconds.current=0;wheelAngle.current=0;touch.current=null;initialized.current=true;
    camera.rotation.order="YXZ";
    if(camera instanceof PerspectiveCamera){camera.fov=76;camera.near=.075;camera.far=OUTDOOR_VIEW_DISTANCE;camera.updateProjectionMatrix();}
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
    const multiplier=roadTravelMultiplier(car.id,speed.current);
    const v=speed.current*multiplier;
    if(Math.abs(v)>.08){
      if(steer)p.yaw+=steer*Math.sign(v)*Math.min(2.5,.65+Math.abs(v)*.23)/(1+Math.max(0,Math.abs(v)-25)*.015)*dt;
      else if(v>1&&p.x<-115&&manualSteerSeconds.current<=0){
        const desired=rentalHighwayHeading(p.x,p.z,p.yaw,v);
        if(desired!==null){const err=Math.atan2(Math.sin(desired-p.yaw),Math.cos(desired-p.yaw));p.yaw+=clamp(err,-2.75*dt,2.75*dt);}
      }
    }
    const steps=travelSubsteps(v,dt,.18),step=dt/steps;
    let collision=false;
    for(let i=0;i<steps;i++){
      if(Math.abs(speed.current)<.015)break;
      const next={x:p.x-Math.sin(p.yaw)*speed.current*multiplier*step,z:p.z-Math.cos(p.yaw)*speed.current*multiplier*step,yaw:p.yaw};
      if(next.x<=WEST_HIGHWAY_START_X&&wildlifeVehicleContact(next,car.width,car.length,()=>carGroundHeight(next.x,next.z),car.height)){
        // Preserve the rental, points, discoveries and fuel. Move the car back
        // to a clear westbound lane before the first roadside wildlife crossing.
        const restart=[20,12,30,8].map(d=>{const r=westRoadPose(d);return {x:r.x-r.tz*.97,z:r.z+r.tx*.97,yaw:Math.atan2(-r.tx,-r.tz)};})
          .find(q=>canDrive(car,q)&&!wildlifeVehicleContact(q,car.width,car.length,()=>carGroundHeight(q.x,q.z),car.height));
        speed.current=0;k.clear();mouseDelta.current=0;manualSteerSeconds.current=0;collision=true;
        if(restart){Object.assign(p,restart);setCarPose(car.id,p);message.current="WILDLIFE COLLISION • HIGHWAY START";}
        else message.current="WILDLIFE COLLISION • STOPPED";
        break;
      }
      if(!canDrive(car,next)){speed.current=0;collision=true;message.current="BRAKE / REVERSE & STEER";break;}
      const travel=Math.hypot(next.x-p.x,next.z-p.z);
      p.x=next.x;p.z=next.z;
      // Extended-range highway travel in the public exploration beta.
      const highway=p.x<=WEST_HIGHWAY_START_X&&westHighwayDrive(p.x,p.z);
      fuel.current=Math.max(0,fuel.current-travel/(highway?260000:tankDistance));
    }
    // Permit a slight steering correction at a standstill after contacting a road edge.
    if(steer&&Math.abs(v)<=.08&&k.has("KeyW")&&fuel.current>0)p.yaw+=steer*1.25*dt;
    if(!collision&&Math.abs(speed.current)>.5)message.current=nearWestAirport(p.x,p.z,.1)?"AIRPORT • PARK & PRESS E":(p.x>291&&p.x<355&&p.z>127&&p.z<174)?"MARINA • PARK & PRESS E":(p.x>170&&p.x<225&&p.z>-8&&p.z<31)?"CASINO • PARK & PRESS E":"DRIVING";
    if(fuel.current<=0)message.current="FUEL EMPTY • STOP & EXIT";
    if(Math.abs(movingBefore)>0||Math.abs(speed.current)>0||steer||mouseTurn)setCarPose(car.id,p);
    const ground=carGroundHeight(p.x,p.z),tilt=isOnWestBridgeDeck(p.x,p.z)?westBridgePitch(p.x,-Math.sin(p.yaw))*.7:p.x<=WEST_HIGHWAY_START_X?Math.atan2(westTerrainSurface(p.x-Math.sin(p.yaw)*2,p.z-Math.cos(p.yaw)*2)-ground,2):0;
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
    <mesh geometry={hood}><meshStandardMaterial color={car.color} metalness={.32} roughness={.36}/></mesh>
    {/* Roof canopy continues behind the viewpoint rather than floating ahead of it. */}
    <mesh position={[0,.70,-.38]}><boxGeometry args={[2.20,.13,.98]}/><meshStandardMaterial color="#30363c" roughness={.93}/></mesh>
    <mesh position={[0,-.79,-1.39]}><boxGeometry args={[2.28,.26,.37]}/><meshStandardMaterial color="#252b31" roughness={.87}/></mesh>
    <mesh position={[0,-.64,-1.24]}><boxGeometry args={[2.20,.055,.15]}/><meshStandardMaterial color="#3a4047" roughness={.86}/></mesh>
    {/* Low centre instrument cluster, approximately half of the old width. */}
    <mesh position={[0,-.681,-1.17]}><boxGeometry args={[1.07,.235,.09]}/><meshStandardMaterial color="#181e24" roughness={.9}/></mesh>
    <mesh position={[0,-.681,-1.118]}><planeGeometry args={[1.00,.211]}/><meshBasicMaterial map={panel.texture} transparent toneMapped={false}/></mesh>
    {[-1,1].map(s=><group key={s}>
      <CabinPillar side={s}/>
      {/* Side door trim attaches the pillar to the cabin, extending toward the viewer. */}
      <mesh position={[s*1.04,-.75,-.53]} rotation={[0,s*.08,0]}><boxGeometry args={[.17,.25,1.31]}/><meshStandardMaterial color="#30363c" roughness={.9}/></mesh>
      <mesh position={[s*1.18,-.43,-1.14]}><boxGeometry args={[.36,.07,.12]}/><meshStandardMaterial color="#2a3035"/></mesh>
      <group position={[s*1.34,-.36,-1.26]} rotation={[0,s*.13,0]}>
        <mesh><boxGeometry args={[.33,.17,.17]}/><meshStandardMaterial color={car.color} roughness={.5}/></mesh>
        <mesh position={[0,0,.09]}><boxGeometry args={[.29,.133,.016]}/><meshStandardMaterial color="#263039" roughness={.9}/></mesh>
        {/* Neutral rear-facing glass, not a misleading forward scene or costly second render pass. */}
        <mesh position={[0,0,.10]}><planeGeometry args={[.265,.112]}/><meshBasicMaterial color="#52626e" toneMapped={false}/></mesh>
      </group>
    </group>)}
    <group ref={wheel} position={[-.57,-.85,-.88]} scale={.72}>
      <mesh><torusGeometry args={[.23,.035,8,28]}/><meshStandardMaterial color="#171b20" roughness={.9}/></mesh>
      <mesh><boxGeometry args={[.39,.045,.035]}/><meshStandardMaterial color="#333b42"/></mesh>
      <mesh><boxGeometry args={[.13,.13,.05]}/><meshStandardMaterial color="#222a31"/></mesh>
      <mesh position={[0,-.12,0]}><boxGeometry args={[.055,.19,.035]}/><meshStandardMaterial color="#333b42"/></mesh>
    </group>
  </group>;
}
