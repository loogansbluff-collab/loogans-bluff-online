"use client";
import {formatFuelPercent} from "@/lib/fuelDisplay";

import { OUTDOOR_VIEW_DISTANCE } from "@/lib/outdoorView";

import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import { BufferGeometry, CanvasTexture, Float32BufferAttribute, Group, MathUtils, PerspectiveCamera, Quaternion, SRGBColorSpace, Vector3 } from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { townData } from "@/data/town";
import { useGameStore } from "@/state/gameStore";
import { carGroundHeight, carWorld, exitCandidates, getCarPose, onDriveSurface, onRentalLot, rentalCars, rentalSolidsBlocked, setCarPose, type CarPose, type RentalCar } from "@/lib/carRentals";
import { isStreetBlocked } from "@/lib/streetCollision";
import { marinaLaunch,marinaLot } from "@/lib/marina";
import { resortParkingObstacle,golfRoadEndVehicleObstacle } from "@/lib/resortHighway";
import { nearWestAirport, westBridgePitch, isOnWestBridgeDeck, westAirportAircraftBlocked } from "@/lib/westWorld";
import { WEST_HIGHWAY_START_X,WEST_UNITS_PER_KM,westTerrainSurface,westFuelSolid,westFuelPumpNearby,westHighwayVehicleFootprint } from "@/lib/westHighway";
import { roadTravelMultiplier,travelSubsteps } from "@/lib/vehicleTravel";
import {wildlifeVehicleContact} from "@/lib/wildlifeContact";
import {chooseWildlifeRecovery,wildlifeRecoveryMessage} from "@/lib/wildlifeRecovery";
import {chooseFuelRecovery,FUEL_TOW_MESSAGE} from "@/lib/fuelRecovery";
import {getRentalFuel,setRentalFuel,resetRentalFuel,consumeRentalFuel,refillRentalFuel,RENTAL_HIGHWAY_RANGE_KM} from "@/lib/rentalFuel";
import {nearbyTraffic,trafficImpact,TRAFFIC_HOSPITAL,TRAFFIC_CRASH_MESSAGE,TRAFFIC_SPEED,advanceTrafficPreview,trafficScrapeClearance} from "@/lib/westTraffic";
import {nearbyHighwayPeople,highwayPersonImpact,advanceHighwayPeoplePreview,HIGHWAY_PERSON_MAX_SPEED,HIGHWAY_ARREST_ROOM,highwayArrestMessage,stoppedBesideHitchhiker,HITCH_PICKUP_MESSAGE,HITCH_STOP_SPEED} from "@/lib/westHighwayPeople";
import { requestGameMouseLock } from "@/lib/gameMouseLock";

const clamp=MathUtils.clamp;
const commands=new Set(["KeyW","KeyA","KeyS","KeyD","Space","KeyE"]);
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
  ctx.font="bold 64px monospace";ctx.fillText(formatFuelPercent(t.fuel),895,129,198);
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
// A distinct camera-local hood for each rental, wide enough to help judge the lane
// while accounting for the SUV's higher eye position. Real vehicle bounds are untouched.
const hoodStyles={
  "CAR-01":{rear:-.79,front:-.91,length:2.50,round:.11,crown:.055,nose:.87,shoulder:.018,crease:.55},
  "CAR-02":{rear:-.80,front:-.88,length:2.83,round:.07,crown:.038,nose:.94,shoulder:.012,crease:.64},
  "CAR-03":{rear:-.78,front:-.90,length:2.58,round:.055,crown:.075,nose:.96,shoulder:.025,crease:.62},
  "CAR-04":{rear:-.79,front:-.96,length:2.47,round:.16,crown:.043,nose:.82,shoulder:.058,crease:.66},
  "CAR-05":{rear:-.80,front:-.98,length:2.62,round:.19,crown:.025,nose:.86,shoulder:.045,crease:.71},
} as const;
function hoodPoint(id:RentalCar["id"],u:number,t:number,lift=0){
  const k=hoodStyles[id],eye=id==="CAR-03"?1.74:1.37;
  const edgeY=MathUtils.lerp(k.rear,k.front,t)-.035*Math.pow(t,10);
  const plan=MathUtils.lerp(.92,1,Math.sin(Math.PI*t*.85));
  const width=.91*(-edgeY)/eye*MathUtils.lerp(plan,k.nose,Math.pow(t,5));
  const center=1-u*u,shoulder=Math.exp(-Math.pow((Math.abs(u)-k.crease)/.18,2))*center;
  const taper=1-.38*Math.pow(t,5);
  const crown=(k.crown*center+k.shoulder*shoulder)*taper;
  const z=MathUtils.lerp(-1.39,-k.length,t)+k.round*Math.pow(Math.abs(u),3)*Math.pow(t,4);
  return new Vector3(width*u,edgeY+crown+lift,z);
}
type HoodPatch={u0:number;u1:number;t0:number;t1:number;rows?:number;cols?:number};
function hoodSurface(id:RentalCar["id"],patches:HoodPatch[],lift=0,skirt=false){
  const positions:number[]=[],indices:number[]=[];
  const vertex=(p:Vector3)=>{const i=positions.length/3;positions.push(p.x,p.y,p.z);return i;};
  for(const patch of patches){
    const rows=patch.rows??18,cols=patch.cols??14,offset=positions.length/3;
    for(let row=0;row<=rows;row++)for(let col=0;col<=cols;col++){
      vertex(hoodPoint(id,MathUtils.lerp(patch.u0,patch.u1,col/cols),MathUtils.lerp(patch.t0,patch.t1,row/rows),lift));
    }
    for(let row=0;row<rows;row++)for(let col=0;col<cols;col++){
      const a=offset+row*(cols+1)+col,b=a+1,c=a+cols+1,d=c+1;
      indices.push(a,b,c,b,d,c);
    }
  }
  if(skirt){
    // Rounded nose rolls down into the painted front fascia instead of ending at a flat slab.
    const boundary:Vector3[]=[];
    for(let i=0;i<=18;i++)boundary.push(hoodPoint(id,-1,i/18));
    for(let i=1;i<=14;i++)boundary.push(hoodPoint(id,-1+2*i/14,1));
    for(let i=17;i>=0;i--)boundary.push(hoodPoint(id,1,i/18));
    for(let i=13;i>0;i--)boundary.push(hoodPoint(id,-1+2*i/14,0));
    for(let i=0;i<boundary.length;i++){
      const a=boundary[i],b=boundary[(i+1)%boundary.length],bottom=(p:Vector3)=>new Vector3(p.x*.97,p.y-.085,p.z+.015);
      const j=vertex(a);vertex(b);vertex(bottom(a));vertex(bottom(b));
      indices.push(j,j+1,j+2,j+1,j+3,j+2);
    }
  }
  const g=new BufferGeometry();g.setAttribute("position",new Float32BufferAttribute(positions,3));g.setIndex(indices);g.computeVertexNormals();return g;
}
function RentalHood({car}:{car:RentalCar}){
  const {id}=car;
  const parts=useMemo(()=>{
    const full={u0:-1,u1:1,t0:0,t1:1,rows:24,cols:28};
    const pair=(u:number,w:number,t0:number,t1:number):HoodPatch[]=>[
      {u0:u-w/2,u1:u+w/2,t0,t1},{u0:-u-w/2,u1:-u+w/2,t0,t1},
    ];
    const seams=[...pair(.84,.012,.07,.87),{u0:-.77,u1:.77,t0:.89,t1:.897,rows:1,cols:28}];
    const details:HoodPatch[]=[],highlights:HoodPatch[]=[];
    if(id==="CAR-01")seams.push(...pair(.53,.009,.18,.76));
    if(id==="CAR-02"){seams.push(...pair(.68,.012,.06,.91));highlights.push({u0:-.018,u1:.018,t0:.14,t1:.91});}
    if(id==="CAR-03"){seams.push(...pair(.60,.018,.14,.72));details.push(...pair(.63,.15,.55,.76));for(let i=0;i<3;i++)highlights.push(...pair(.63,.13,.57+i*.055,.579+i*.055));}
    if(id==="CAR-04"){for(let i=0;i<4;i++)details.push(...pair(.56,.23,.54+i*.065,.573+i*.065));}
    if(id==="CAR-05"){
      // Twin ivory racing stripes taper naturally with the body; dark vents sit outside them.
      highlights.push(...pair(.25,.20,.07,.97));
      for(let i=0;i<4;i++)details.push(...pair(.65,.18,.57+i*.057,.599+i*.057));
    }
    return {body:hoodSurface(id,[full],0,true),seam:hoodSurface(id,seams,.003),detail:hoodSurface(id,details,.004),highlight:hoodSurface(id,highlights,.006)};
  },[id]);
  useEffect(()=>()=>Object.values(parts).forEach(g=>g.dispose()),[parts]);
  return <group>
    <mesh geometry={parts.body}><meshStandardMaterial color={car.color} metalness={.28} roughness={.35}/></mesh>
    <mesh geometry={parts.seam}><meshStandardMaterial color="#252b2e" metalness={.10} roughness={.88}/></mesh>
    <mesh geometry={parts.detail}><meshStandardMaterial color="#20272b" roughness={.65}/></mesh>
    <mesh geometry={parts.highlight}><meshStandardMaterial color={id==="CAR-05"?"#f5f1e6":"#a8b0b4"} metalness={id==="CAR-05"?.10:.45} roughness={.42}/></mesh>
  </group>;
}
type CabinVec=[number,number,number];
function RoundedCabinPart({size,position,color,radius=.05,curve=0,rotation,quaternion}:{size:CabinVec;position:CabinVec|Vector3;color:string;radius?:number;curve?:number;rotation?:CabinVec;quaternion?:Quaternion}){
  const [w,h,d]=size;
  const geometry=useMemo(()=>{
    const g=new RoundedBoxGeometry(w,h,d,3,radius);
    if(curve){
      const p=g.attributes.position;
      for(let i=0;i<p.count;i++){
        const x=p.getX(i),edge=Math.pow(Math.abs(x)/(w/2),2);
        p.setXYZ(i,x,p.getY(i)-edge*.035,p.getZ(i)+edge*curve);
      }
      p.needsUpdate=true;g.computeVertexNormals();
    }
    return g;
  },[w,h,d,radius,curve]);
  useEffect(()=>()=>geometry.dispose(),[geometry]);
  return <mesh geometry={geometry} position={position} rotation={rotation} quaternion={quaternion}><meshStandardMaterial color={color} roughness={.87}/></mesh>;
}
function CabinPillar({side}:{side:number}){
  const bottom=new Vector3(side*1.10,-.65,-1.20),top=new Vector3(side*.97,.68,-.59);
  const axis=top.clone().sub(bottom),mid=bottom.clone().add(top).multiplyScalar(.5);
  const rotation=new Quaternion().setFromUnitVectors(new Vector3(0,1,0),axis.clone().normalize());
  return <RoundedCabinPart position={mid} quaternion={rotation} size={[.115,axis.length(),.13]} color="#42474c" radius={.045}/>;
}
function canDrive(car:RentalCar,pose:CarPose){
  if(!westHighwayVehicleFootprint(pose,car.width,car.length)||!onDriveSurface(pose.x,pose.z)||isStreetBlocked(pose.x,pose.z,car.id))return false;
  // Check the actual nose and tail against other parked rental cars, office and aircraft.
  // Road-edge checks use the centre so the limousine can navigate tight 90-degree turns.
  for(const localZ of [-car.length*.42,car.length*.42]){
    for(const localX of [-car.width*.38,car.width*.38]){
      const p=carWorld(pose,localX,localZ);
      // Keep the entire bumper/tyres on the concrete launch at the
      // water's edge, and prevent crossing other marina curbs onto the pier.
      if(pose.z>marinaLot.maxZ-car.length&&pose.x>=marinaLot.minX&&pose.x<=marinaLot.maxX&&p.z>marinaLaunch.north&&
        (Math.abs(p.x-marinaLaunch.x)>marinaLaunch.halfWidth-.18||p.z>197.92))return false;
      if(westFuelSolid(p.x,p.z,.12)||rentalSolidsBlocked(p.x,p.z,.12,car.id)||resortParkingObstacle(p.x,p.z,.12)||golfRoadEndVehicleObstacle(p.x,p.z,.12)|| (nearWestAirport(p.x,p.z,2)&&westAirportAircraftBlocked(p.x,p.z)))return false;
    }
  }
  return true;
}
export default function RentalDrivingControls(){
  const {camera,gl}=useThree();
  const id=useGameStore(s=>s.rentalCarId),car=rentalCars.find(c=>c.id===id);
  const panel=useMemo(makeDashboard,[]);
  const cockpit=useRef<Group>(null),wheel=useRef<Group>(null),keys=useRef(new Set<string>()),pose=useRef<CarPose>({x:0,z:0,yaw:0}),speed=useRef(0),fuel=useRef(1),clock=useRef(0),initialized=useRef(false),message=useRef("READY"),exitRequested=useRef(false);
  const recoveryHold=useRef(0),trafficShake=useRef(0),scrapeNotice=useRef(0),scrapeContacts=useRef(new Map<string,number>());
  const mouseDelta=useRef(0),wheelAngle=useRef(0),touch=useRef<{id:number;x:number}|null>(null);
  useEffect(()=>()=>panel.texture.dispose(),[panel]);
  useEffect(()=>{
    if(!car){useGameStore.setState({mode:"street",rentalCarId:null});return;}
    pose.current={...getCarPose(car)};recoveryHold.current=0;trafficShake.current=0;scrapeNotice.current=0;scrapeContacts.current.clear();speed.current=0;fuel.current=getRentalFuel(car.id);message.current=fuel.current<=0?"FUEL EMPTY • STOP & EXIT":"READY";clock.current=0;exitRequested.current=false;mouseDelta.current=0;wheelAngle.current=0;touch.current=null;initialized.current=true;
    camera.rotation.order="YXZ";
    if(camera instanceof PerspectiveCamera){camera.fov=76;camera.near=.075;camera.far=OUTDOOR_VIEW_DISTANCE;camera.updateProjectionMatrix();}
    paintDashboard(panel.ctx,car,{speed:0,fuel:fuel.current,steering:0,message:message.current});panel.texture.needsUpdate=true;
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
  useFrame(({clock:sceneClock},delta)=>{
    if(!car||!initialized.current)return;
    const dt=Math.min(delta,.09),p=pose.current,k=keys.current;
    if(recoveryHold.current>0){
      recoveryHold.current=Math.max(0,recoveryHold.current-dt);
      k.clear();mouseDelta.current=0;exitRequested.current=false;
    }
    const arrest=(notice:string)=>{
      setCarPose(car.id,{x:car.x,z:car.z,yaw:car.yaw});resetRentalFuel(car.id);
      speed.current=0;k.clear();mouseDelta.current=0;exitRequested.current=false;touch.current=null;
      if(document.pointerLockElement&&document.pointerLockElement.id!=="loogans-game-root")document.exitPointerLock();
      useGameStore.setState({mode:"interior",interiorId:HIGHWAY_ARREST_ROOM,interiorUnit:undefined,interiorExitYaw:null,walkingView:"third",rentalCarId:null,selectedId:null,streetEntry:null,streetEntryYaw:null,rentalRecoveryNotice:{reason:"arrest",station:"Police custody • booking",message:notice,until:Date.now()+11000}});
    };
    if(exitRequested.current){
      if(fuel.current>0&&recoveryHold.current<=0&&Math.abs(speed.current)<=HITCH_STOP_SPEED&&stoppedBesideHitchhiker(p,car.length,speed.current,nearbyHighwayPeople(p.x,p.z,sceneClock.elapsedTime,15))){
        arrest(HITCH_PICKUP_MESSAGE);return;
      }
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
          if(returning)resetRentalFuel(car.id);else setRentalFuel(car.id,fuel.current);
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
    if(mouseTurn!==0)p.yaw+=mouseTurn;
    wheelAngle.current=MathUtils.damp(wheelAngle.current,clamp(steer*.8+mouseTurn*8,-.9,.9),10,dt);
    const accelerate=k.has("KeyW")&&!k.has("KeyS")&&fuel.current>0;
    advanceTrafficPreview(dt,accelerate);
    advanceHighwayPeoplePreview(dt,accelerate);
    trafficShake.current=Math.max(0,trafficShake.current-dt);
    scrapeNotice.current=Math.max(0,scrapeNotice.current-dt);
    for(const [id,until] of scrapeContacts.current)if(until<=sceneClock.elapsedTime)scrapeContacts.current.delete(id);
    const brake=k.has("KeyS")&&!k.has("KeyW");
    const hardBrake=k.has("Space")||fuel.current<=0;
    const target=hardBrake?0:accelerate?car.maxSpeed:brake?(speed.current>.35?0:-4.8):0;
    const rate=hardBrake?31:accelerate?(speed.current<target?car.accel:19):brake?(speed.current>.35?27:7):30;
    speed.current+=clamp(target-speed.current,-rate*dt,rate*dt);
    // Only explicit mouse, touch or keyboard input changes driving yaw.
    const multiplier=roadTravelMultiplier(car.id,speed.current);
    const v=speed.current*multiplier;
    if(Math.abs(v)>.08){
      if(steer)p.yaw+=steer*Math.sign(v)*Math.min(2.5,.65+Math.abs(v)*.23)/(1+Math.max(0,Math.abs(v)-25)*.015)*dt;
    }
    const traffic=nearbyTraffic(p.x,p.z,sceneClock.elapsedTime,20+Math.abs(v)*dt);
    const people=nearbyHighwayPeople(p.x,p.z,sceneClock.elapsedTime,20+Math.abs(v)*dt);
    // Also sample a moving cruiser against a stopped rental. Relative-motion
    // substeps prevent a high-speed head-on impact tunnelling through either car.
    const steps=traffic.length?travelSubsteps(Math.abs(v)+TRAFFIC_SPEED,dt,.18):travelSubsteps(Math.abs(v)+(people.length?HIGHWAY_PERSON_MAX_SPEED:0),dt,.18),step=dt/steps;
    let collision=false;
    for(let i=0;i<steps;i++){
      if((Math.abs(speed.current)<.015||fuel.current<=0)&&!traffic.length)break;
      let next={x:p.x-Math.sin(p.yaw)*speed.current*multiplier*step,z:p.z-Math.cos(p.yaw)*speed.current*multiplier*step,yaw:p.yaw};
      const impact=trafficImpact(next,car.width,car.length,traffic,dt-(i+1)*step);
      if(impact?.kind==="crash"){
        setCarPose(car.id,{x:car.x,z:car.z,yaw:car.yaw});resetRentalFuel(car.id);
        speed.current=0;k.clear();mouseDelta.current=0;exitRequested.current=false;
        useGameStore.setState({mode:"street",walkingView:"third",rentalCarId:null,selectedId:null,streetEntry:[TRAFFIC_HOSPITAL.x,townData.streetSpawn[1],TRAFFIC_HOSPITAL.z],streetEntryYaw:TRAFFIC_HOSPITAL.yaw,rentalRecoveryNotice:{reason:"traffic",station:"Hospital",message:TRAFFIC_CRASH_MESSAGE,until:Date.now()+11000}});
        return;
      }
      if(impact?.kind==="scrape"){
        const touched=scrapeContacts.current.has(impact.car.id);
        if(!touched){
          trafficShake.current=.48;scrapeNotice.current=1.8;speed.current*=.45;
        }
        scrapeContacts.current.set(impact.car.id,sceneClock.elapsedTime+.8);
        collision=true;message.current="SIDESWIPE • DRIVE CAREFULLY";
        // Resolve penetration laterally, not by teleporting or repeatedly
        // braking. Do not let the passing car shove the rental off the road.
        const clear=trafficScrapeClearance(next,car.width,car.length,impact.pose);
        if(canDrive(car,clear)){next=clear;if(Math.abs(speed.current)<.015||fuel.current<=0){Object.assign(p,next);setCarPose(car.id,p);continue;}}
        else{speed.current=0;break;}
      }
      if(Math.abs(speed.current)<.015||fuel.current<=0)continue;
      // Only a moving vehicle with actual contact arrests the driver.
      // No damage, gore, points loss or changes to the collected inventory.
      const person=highwayPersonImpact(next,car.width,car.length,people,sceneClock.elapsedTime,dt-(i+1)*step);
      if(person){
        arrest(highwayArrestMessage(person.kind));
        return;
      }
      const animal=next.x<=WEST_HIGHWAY_START_X?wildlifeVehicleContact(next,car.width,car.length,()=>carGroundHeight(next.x,next.z),car.height):null;
      if(animal){
        // Keep the same rental and all earned progress. The nearest station
        // is always the destination, regardless of other parked rentals.
        const recovery=chooseWildlifeRecovery(next,q=>canDrive(car,q)&&!wildlifeVehicleContact(q,car.width,car.length,()=>carGroundHeight(q.x,q.z),car.height));
        speed.current=0;k.clear();mouseDelta.current=0;wheelAngle.current=0;touch.current=null;recoveryHold.current=.8;collision=true;
        if(recovery){
          Object.assign(p,recovery.pose);setCarPose(car.id,p);message.current="WILDLIFE COLLISION • TOWED TO SERVICE";
          useGameStore.setState({rentalRecoveryNotice:{reason:"wildlife",animal:animal.kind,station:recovery.station.name,message:wildlifeRecoveryMessage(animal.kind),until:Date.now()+8500}});
        }else{
          message.current="WILDLIFE COLLISION • STOPPED";
          useGameStore.setState({rentalRecoveryNotice:{reason:"wildlife",animal:animal.kind,station:"Recovery unavailable",message:"No service station is configured. Reverse carefully and watch for wildlife.",until:Date.now()+8500}});
        }
        break;
      }
      if(!canDrive(car,next)){speed.current=0;collision=true;message.current="BRAKE / REVERSE & STEER";break;}
      const travel=Math.hypot(next.x-p.x,next.z-p.z);
      p.x=next.x;p.z=next.z;
      // The complete tested fuel network is now active in every environment.
      const budget=RENTAL_HIGHWAY_RANGE_KM[car.id]*WEST_UNITS_PER_KM;
      fuel.current=consumeRentalFuel(fuel.current,travel,budget);
    }
    // A stopped driver alongside the hitchhiker is booked immediately,
    // including lane-side pickups and a stop between simulation frames.
    // Check the final pose and current person positions, not just one frame.
    const pickupSpeed=movingBefore*speed.current<0?0:speed.current;
    if((!accelerate||hardBrake)&&fuel.current>0&&recoveryHold.current<=0&&Math.abs(pickupSpeed)<=HITCH_STOP_SPEED&&stoppedBesideHitchhiker(p,car.length,pickupSpeed,nearbyHighwayPeople(p.x,p.z,sceneClock.elapsedTime,15))){
      arrest(HITCH_PICKUP_MESSAGE);return;
    }
    // The tank reached zero through ordinary movement (or an empty rental
    // was boarded). A single free tow restores the tank and keeps the player
    // in the same car. No points or inventory operations occur.
    if(fuel.current<=0){
      const recovery=chooseFuelRecovery(p,car,q=>canDrive(car,q)&&!wildlifeVehicleContact(q,car.width,car.length,()=>carGroundHeight(q.x,q.z),car.height));
      Object.assign(p,recovery.pose);setCarPose(car.id,p);
      speed.current=0;k.clear();mouseDelta.current=0;wheelAngle.current=0;touch.current=null;recoveryHold.current=.8;collision=true;
      fuel.current=1;setRentalFuel(car.id,1);
      message.current="FUEL EMPTY • TOWED & REFUELED";
      useGameStore.setState({rentalRecoveryNotice:{reason:"fuel",station:recovery.name,message:FUEL_TOW_MESSAGE,until:Date.now()+8500}});
    }
    // Permit a slight steering correction at a standstill after contacting a road edge.
    if(steer&&Math.abs(v)<=.08&&k.has("KeyW")&&fuel.current>0)p.yaw+=steer*1.25*dt;
    if(!collision&&scrapeNotice.current<=0&&Math.abs(speed.current)>.5)message.current=nearWestAirport(p.x,p.z,.1)?"AIRPORT • PARK & PRESS E":(p.x>291&&p.x<355&&p.z>127&&p.z<174)?"MARINA • PARK & PRESS E":(p.x>170&&p.x<225&&p.z>-8&&p.z<31)?"CASINO • PARK & PRESS E":"DRIVING";
    const atPump=!!westFuelPumpNearby(p.x,p.z),stopped=Math.abs(speed.current)<.15;
    if(atPump&&stopped&&!k.has("KeyW")&&!k.has("KeyS")){
      fuel.current=refillRentalFuel(fuel.current,dt,true,true,false);
      message.current=fuel.current>=1?"FUEL FULL":"REFUELLING • PLEASE WAIT";
    }else if(fuel.current<=0)message.current="FUEL EMPTY • STOP & EXIT";
    setRentalFuel(car.id,fuel.current);
    if(Math.abs(movingBefore)>0||Math.abs(speed.current)>0||steer||mouseTurn)setCarPose(car.id,p);
    const ground=carGroundHeight(p.x,p.z),tilt=isOnWestBridgeDeck(p.x,p.z)?westBridgePitch(p.x,-Math.sin(p.yaw))*.7:p.x<=WEST_HIGHWAY_START_X?Math.atan2(westTerrainSurface(p.x-Math.sin(p.yaw)*2,p.z-Math.cos(p.yaw)*2)-ground,2):0;
    camera.position.set(p.x,ground+(car.id==="CAR-03"?1.74:1.37),p.z);
    const shake=trafficShake.current/.48;
    camera.rotation.set(tilt+Math.sin(trafficShake.current*43)*shake*.018,p.yaw,Math.sin(trafficShake.current*59)*shake*.025,"YXZ");camera.updateMatrixWorld();
    if(cockpit.current){cockpit.current.position.copy(camera.position);cockpit.current.quaternion.copy(camera.quaternion);}
    if(wheel.current)wheel.current.rotation.z=wheelAngle.current;
    clock.current+=dt;
    if(clock.current>.09){clock.current=0;paintDashboard(panel.ctx,car,{speed:speed.current,fuel:fuel.current,steering:steer,message:message.current});panel.texture.needsUpdate=true;}
    useGameStore.getState().setPlayerPosition([p.x,camera.position.y,p.z]);
  },-1);
  if(!car)return null;
  return <group ref={cockpit}>
    <RentalHood key={car.id} car={car}/>
    {/* Roof canopy continues behind the viewpoint rather than floating ahead of it. */}
    <RoundedCabinPart position={[0,.70,-.38]} size={[2.20,.13,.98]} color="#30363c" radius={.06}/>
    <RoundedCabinPart position={[0,-.85,-1.42]} size={[2.28,.28,.34]} color="#252b31" radius={.115} curve={.06}/>
    <RoundedCabinPart position={[0,-.718,-1.40]} size={[2.20,.09,.23]} color="#424950" radius={.043} curve={.06}/>
    {/* The instrument pod sits on a sculpted support continuous with the dash. */}
    <RoundedCabinPart position={[0,-.76,-1.30]} size={[1.15,.22,.25]} color="#252b31" radius={.09}/>
    {/* Low centre instrument cluster, approximately half of the old width. */}
    <RoundedCabinPart position={[0,-.681,-1.17]} size={[1.07,.235,.09]} color="#181e24" radius={.037}/>
    <mesh position={[0,-.681,-1.118]}><planeGeometry args={[1.00,.211]}/><meshBasicMaterial map={panel.texture} transparent toneMapped={false}/></mesh>
    {[-1,1].map(s=><group key={s}>
      <CabinPillar side={s}/>
      {/* Side door trim attaches the pillar to the cabin, extending toward the viewer. */}
      <RoundedCabinPart position={[s*1.04,-.75,-.53]} rotation={[0,s*.08,0]} size={[.22,.29,1.31]} color="#30363c" radius={.09}/>
      <mesh position={[s*1.18,-.43,-1.14]}><boxGeometry args={[.36,.07,.12]}/><meshStandardMaterial color="#2a3035"/></mesh>
      <group position={[s*1.34,-.36,-1.26]} rotation={[0,s*.13,0]}>
        <RoundedCabinPart position={[0,0,0]} size={[.33,.17,.17]} color={car.color} radius={.064}/>
        <RoundedCabinPart position={[0,0,.082]} size={[.29,.133,.025]} color="#263039" radius={.012}/>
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
