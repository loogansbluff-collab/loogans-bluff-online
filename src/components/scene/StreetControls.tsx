"use client";

import { WILDLIFE_COMBAT_ENABLED } from "@/lib/wildlife";
import { cameraShudder,chooseWildlifeShove,clearWildlifeContact,finishWildlifeImpact,shoveProgress,takeWildlifeImpact,wildlifeBraced,wildlifeBodyContact,bumpWildlifeBody,caveGuardianReset,SHAKE_DURATION } from "@/lib/wildlifeContact";
import { OUTDOOR_VIEW_DISTANCE } from "@/lib/outdoorView";
import { goldWalkHeight,goldCaveEyeView } from "@/lib/westGoldTrail";
import { trafficPedestrianImpact,advanceTrafficPreview } from "@/lib/westTraffic";
import { westGroundHeight } from "@/lib/westHighway";

import { benches, outsidePermittedTrail, trailLimit } from "@/lib/riverTrail";
import { ADVENTURE_END_Z, onSouthAdventure, skywalkBenches, southAdventureHeight,witchContact } from "@/lib/southAdventure";
import {atCasinoDoor,front} from "@/lib/casino";
import { gorgeHeight } from "@/lib/northGorge";
import { flightGroundHeight,remoteFootClear } from "@/lib/flightObstacles";
import { hospitalRampHeight,hospitalAirAmbulance } from "@/lib/northFacilities";
import { hospitalGroundHeight,hospitalGroundLiftTrigger,hospitalRoofWalk,hospitalRoofLiftTrigger,HOSPITAL_ROOF_Y,HOSPITAL_ROOF_ARRIVAL,HOSPITAL_GROUND_ARRIVAL,hospitalPilotBoarding } from "@/lib/hospitalInterior";
import { golfHeight } from "@/lib/golf";
import { marinaHeight } from "@/lib/marina";
import { boardingBoat } from "@/lib/boatNavigation";
import { StreetJump, binAt } from "@/lib/streetJump";
import { enterInterior } from "@/lib/enterInterior";
import { fuelStationEntryAt,fuelShopId,fuelStationDoorEye } from "@/lib/fuelStationDoors";
import { residentialEntryAt } from "@/lib/residentialDoors";
import { tryAutomaticEntry } from "@/lib/automaticDoors";
import { tryBoardGyro } from "@/lib/gyroBoarding";
import { tryBoardRental } from "@/lib/carRentals";
import { tryBoardGolfCart } from "@/lib/golfCartBoarding";
import { isStreetBlocked as isBlocked } from "@/lib/streetCollision";
import { perimeterTransitionBlocked } from "@/lib/streetLayout";
import { forestBumpAttempt } from "@/lib/forestEncounters";
import { highwayPersonTransitionBlocked } from "@/lib/westHighwayPeople";
import { pedestrianTransitionBlocked } from "@/lib/townPedestrians";
import { bridgeWalkLift } from "@/lib/bridgePedestrian";
import { onAirportFootpath } from "@/lib/airportFootpath";
import { requestGameMouseLock } from "@/lib/gameMouseLock";
import GameMouseLook from "@/components/scene/GameMouseLook";
import ThirdPersonView from "./ThirdPersonView";
import { DumpsterSearch } from "./BluffDisposal";
import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useRef, useState } from "react";
import { MathUtils, PerspectiveCamera, Vector3 } from "three";
import { townData } from "@/data/town";
import {
  getEastBridgeDeckHeight,
} from "@/lib/eastLake";
import {
  EAST_WALK_MAX_X,
  WEST_WALK_MIN_X,
  countryWestLaneAssist,
  isOnWestBridgeDeck,
  westBridgeRise,
  westBridgePitch,
  westAirportAircraftBlocked,
} from "@/lib/westWorld";
import { useGameStore, type MedicalParkedPose } from "@/state/gameStore";

const BARBER = townData.buildings.find(
  (building) => building.id === "LB-BARBER-001",
);
const SPEED = 8;
const TOUCH_LOOK_SPEED = 0.004;
const MAX_LOOK_UP = MathUtils.degToRad(80);
const MOVE_KEYS = new Set(["KeyW", "KeyA", "KeyS", "KeyD"]);

function clamp(value: number, min: number, max: number) {
  return Math.max(min, Math.min(max, value));
}



function remoteMedicalLocal(site:MedicalParkedPose,x:number,z:number){
  const c=Math.cos(site.yaw),s=Math.sin(site.yaw);
  return {x:c*(x-site.x)-s*(z-site.z),z:s*(x-site.x)+c*(z-site.z)};
}
function tryBoardRemoteMedical(site:MedicalParkedPose|null,x:number,z:number,dx:number,dz:number,groundY:number){
  if(!site?.remote||Math.abs(groundY-site.y)>1.8||useGameStore.getState().mode!=="street")return false;
  const here=remoteMedicalLocal(site,x,z);
  const inward=Math.cos(site.yaw)*dx-Math.sin(site.yaw)*dz;
  if(here.x<1.98||here.x>3.35||Math.abs(here.z-1.736)>=1.0||inward>=-.003)return false;
  useGameStore.setState({flightId:hospitalAirAmbulance.id,mode:"flight",medicalExcursion:false,selectedId:null,streetEntry:null,streetEntryYaw:null,fuelOutNotice:false,flightCrashNotice:false});
  return true;
}
function remoteMedicalBlocked(site:MedicalParkedPose|null,x:number,z:number,groundY:number){
  if(!site?.remote||Math.abs(groundY-site.y)>1.8)return false;
  const l=remoteMedicalLocal(site,x,z);
  return Math.abs(l.x)<1.95&&l.z>-6.5&&l.z<3.1;
}

export default function StreetControls() {
  const { camera, gl } = useThree();
  const walkingView = useGameStore((state) => state.walkingView);
  const setMode = useGameStore((state) => state.setMode);
  const requestFocus = useGameStore((state) => state.requestFocus);
  const setPlayerPosition = useGameStore((state) => state.setPlayerPosition);
  const setStreetEntry = useGameStore((state) => state.setStreetEntry);
  const setStreetEntryYaw = useGameStore((state) => state.setStreetEntryYaw);
  const witchNotice=useRef<HTMLDivElement|null>(null),witchNoticeTimer=useRef<number|undefined>(undefined);
  useEffect(()=>{
    const el=document.createElement("div");el.setAttribute("role","status");el.setAttribute("aria-live","polite");
    el.style.cssText="display:none;position:absolute;top:20%;left:50%;transform:translateX(-50%);width:max-content;max-width:85%;padding:12px 18px;background:#241b38eb;border:2px solid #bc9ce9;color:#fff1cd;font:bold 15px Arial;text-align:center;border-radius:10px;box-shadow:0 0 18px #8a5ac966;pointer-events:none;z-index:40";
    gl.domElement.parentElement?.appendChild(el);witchNotice.current=el;
    return()=>{if(witchNoticeTimer.current!==undefined)window.clearTimeout(witchNoticeTimer.current);el.remove();witchNotice.current=null;};
  },[gl]);
  const bridgeTilt = useRef(0);
  const caveResetUntil=useRef(0);
  const caveEye=useRef(false);
  const doorLook=useRef(new Vector3());
  const lookingIntoFuelDoor=()=>{
    if(jump.airborne||hospitalRooftop.current||Date.now()<useGameStore.getState().businessEntryLockUntil)return false;
    camera.getWorldDirection(doorLook.current);
    return fuelStationDoorEye(camera.position.x,camera.position.z,doorLook.current.x,doorLook.current.z);
  };
  const syncCaveView=()=>{
    const was=caveEye.current;
    caveEye.current=goldCaveEyeView(camera.position.x,camera.position.z,was);
    const view=useGameStore.getState().walkingView;
    if(caveEye.current&&view!=="first")
      useGameStore.setState({walkingView:"first"});
    else if(was&&!caveEye.current&&view!=="third")
      useGameStore.setState({walkingView:"third"});
  };
  const wildlifeShove=useRef<{elapsed:number;x:number;z:number;progress:number;strength:number}|null>(null);
  const savedView=useRef<{view:PerspectiveCamera["view"];aspect:number}|null>(null);
  const restoreView=()=>{
    if(camera instanceof PerspectiveCamera&&savedView.current){
      const old=savedView.current;
      if(old.view?.enabled){const v=old.view;camera.setViewOffset(v.fullWidth,v.fullHeight,v.offsetX,v.offsetY,v.width,v.height);}
      else camera.clearViewOffset();
      camera.aspect=old.aspect;camera.updateProjectionMatrix();savedView.current=null;
    }
  };
  useEffect(()=>()=>{clearWildlifeContact();restoreView();},[camera]);
  const hospitalRooftop = useRef(false);
  const medicalExcursion = useRef(false);
  const standing = useRef<Vector3 | null>(null);
  const [jump] = useState(() => new StreetJump());
  const exitButton = useRef<HTMLButtonElement | null>(null);
  const pressedKeys = useRef(new Set<string>());
  const forward = useRef(new Vector3());
  const right = useRef(new Vector3());
  const movement = useRef(new Vector3());
  // Remember parallel travel, not the final turn through a storefront door.
  const lastWalkX=useRef(0),lastWalkZ=useRef(0);
  const returningToAerial = useRef(false);
  const wasPointerLocked = useRef(false);
  const touchLook = useRef<{ id: number; x: number; y: number } | null>(null);

  useEffect(() => {
    if (!window.matchMedia("(pointer: coarse)").matches) return;
    const exit = document.createElement("button");
    exit.type = "button";
    exit.textContent = "↑";
    exit.setAttribute("aria-label", "Jump out");
    exit.style.cssText =
      "display:none;position:absolute;bottom:24%;left:50%;transform:translateX(-50%);z-index:10;background:#10232e;border:2px solid #ffc765;border-radius:9px;color:white;font:bold 16px sans-serif;padding:14px 20px;white-space:nowrap;touch-action:manipulation";
    exit.onclick = (event) => {
      event.stopPropagation();
      exit.blur();
      if (jump.inside) jump.jump();
    };
    gl.domElement.parentElement?.appendChild(exit);
    exitButton.current = exit;
    return () => {
      exit.remove();
      exitButton.current = null;
    };
  }, [gl, jump]);

  useEffect(() => {
    hospitalRooftop.current=false;
    medicalExcursion.current=useGameStore.getState().medicalExcursion&&!!useGameStore.getState().medicalParked?.remote;
    const streetY = townData.streetSpawn[1];
    const oneShotEntry = useGameStore.getState().streetEntry;
    const oneShotEntryYaw = useGameStore.getState().streetEntryYaw;
    const landedFromAerial = Math.abs(camera.position.y - streetY) < 0.05;
    const [spawnX, , spawnZ] = townData.streetSpawn;
    let entryX =
      oneShotEntry?.[0] ?? (landedFromAerial ? camera.position.x : spawnX);
    let entryZ =
      oneShotEntry?.[2] ?? (landedFromAerial ? camera.position.z : spawnZ);

    if (!oneShotEntry && outsidePermittedTrail(entryX,entryZ) && !onSouthAdventure(entryX,entryZ)) {
      entryX=spawnX; entryZ=spawnZ;
    }
    const bin = binAt(entryX, entryZ);
    if (bin) {
      entryX = bin.x + bin.nx * (bin.depth / 2 + 0.5);
      entryZ = bin.z + bin.nz * (bin.depth / 2 + 0.5);
    }
    hospitalRooftop.current=!medicalExcursion.current&&!!oneShotEntry&&oneShotEntry[1]>=HOSPITAL_ROOF_Y&&hospitalRoofWalk(entryX,entryZ,!useGameStore.getState().medicalParked?.remote);
    const entryHeight=medicalExcursion.current?streetY+flightGroundHeight(entryX,entryZ):hospitalRooftop.current?streetY+HOSPITAL_ROOF_Y:streetY+goldWalkHeight(entryX,entryZ)+westGroundHeight(entryX,entryZ)+gorgeHeight(entryX,entryZ)+southAdventureHeight(entryX,entryZ)+marinaHeight(entryX,entryZ)+hospitalRampHeight(entryX,entryZ)+hospitalGroundHeight(entryX,entryZ)+bridgeWalkLift(entryX,entryZ)+(isOnWestBridgeDeck(entryX,entryZ)?westBridgeRise(entryX):0)+getEastBridgeDeckHeight(entryX,entryZ);
    camera.position.set(entryX, entryHeight, entryZ);
    bridgeTilt.current = 0;
    camera.rotation.order = "YXZ";
    camera.rotation.set(0, oneShotEntryYaw ?? 0, 0);
    const headingX=-Math.sin(oneShotEntryYaw??0),headingZ=-Math.cos(oneShotEntryYaw??0);
    lastWalkX.current=Math.abs(headingX)>.8?Math.sign(headingX):0;
    lastWalkZ.current=Math.abs(headingZ)>.8?Math.sign(headingZ):0;
    setPlayerPosition([entryX, entryHeight, entryZ]);
    setStreetEntry(null);
    setStreetEntryYaw(null);

    if (camera instanceof PerspectiveCamera) {
      camera.fov = 70;
      camera.near = 0.1;
      camera.far = OUTDOOR_VIEW_DISTANCE;
      camera.updateProjectionMatrix();
    }

    const stand = () => {
      if (!standing.current) return;
      camera.position.copy(standing.current);
      standing.current = null;
    };
    const sit = () => {
      if (standing.current) { stand(); return; }
      if (jump.airborne || jump.locked || pressedKeys.current.size ||
          useGameStore.getState().mode !== "street") return;
      const facing = camera.getWorldDirection(new Vector3());
      for (const seat of [...benches.map(b=>({...b,y:0})),...skywalkBenches]) {
        const toSeat = new Vector3(seat.x, seat.y+0.75, seat.z).sub(camera.position);
        if (toSeat.length() > 3.6 || facing.dot(toSeat.normalize()) < 0.82) continue;
        standing.current = camera.position.clone();
        camera.position.set(seat.x, seat.y+1.27, seat.z);
        setPlayerPosition([seat.x, seat.y+1.27, seat.z]);
        camera.rotation.set(0,seat.yaw + Math.PI,0,"YXZ");
        break;
      }
    };
    const useBench = (event: MouseEvent) => {
      if (event.button === 0 && event.target === gl.domElement) sit();
    };
    const returnToAerial = () => {
      stand();
      if (returningToAerial.current) return;
      returningToAerial.current = true;
      requestFocus([camera.position.x, 0, camera.position.z]);
      if (document.pointerLockElement) document.exitPointerLock();
      setStreetEntry(null);
      setStreetEntryYaw(null);
      setMode("aerial");
    };

    let resumeMouse = false;
    // Capture before the billboard's document listener. The first click back
    // belongs to the game even if the cursor is still over the sign.
    const resumeFromSponsor = (event: MouseEvent) => {
      if (!resumeMouse || event.button !== 0 || event.target !== gl.domElement)
        return;
      event.stopImmediatePropagation();
      requestGameMouseLock();
    };

    const onKeyDown = (event: KeyboardEvent) => {
      if(document.querySelector("#casino-lobby[open]"))return;
      if (event.code === "KeyV") {
        if (event.repeat || event.ctrlKey || event.altKey || event.metaKey || event.defaultPrevented) return;
        if (event.target instanceof HTMLElement && (event.target.isContentEditable || event.target.closest("input,textarea,select,[role=dialog]"))) return;
        if (useGameStore.getState().mode !== "street") return;
        event.preventDefault();
        if(caveEye.current)return;
        useGameStore.getState().toggleWalkingView();
        return;
      }
      if (event.code === "KeyE" && !event.repeat && !event.ctrlKey && !event.altKey && !event.metaKey) {
        sit();
        return;
      }
      if (event.code === "Space") {
        if (
          event.altKey ||
          event.ctrlKey ||
          event.metaKey ||
          event.defaultPrevented
        )
          return;
        if (
          event.target instanceof HTMLElement &&
          (event.target.isContentEditable ||
            event.target.closest("input,textarea,select,button,[role=dialog]"))
        )
          return;
        event.preventDefault();
        if (standing.current) { stand(); return; }
        if (!event.repeat && !hospitalRooftop.current) jump.jump();
        return;
      }
      if (MOVE_KEYS.has(event.code)) {
        stand();
        if (!document.pointerLockElement && event.isTrusted && !event.repeat &&
            (resumeMouse || window.matchMedia("(any-pointer: fine)").matches))
          requestGameMouseLock();
        // A key held across an interior exit must be released before it moves us again.
        if (!event.repeat) pressedKeys.current.add(event.code);
        return;
      }

      if (event.code === "Escape") {
        event.preventDefault();
        returnToAerial();
      }
    };

    const onKeyUp = (event: KeyboardEvent) => {
      if (MOVE_KEYS.has(event.code)) pressedKeys.current.delete(event.code);
    };

    // Opening a sponsor page releases pointer lock without leaving Walk Around.
    const resetInput = () => {
      pressedKeys.current.clear();
      touchLook.current = null;
    };
    const onBillboard = () => {
      resetInput();
      resumeMouse = Boolean(document.pointerLockElement);
      wasPointerLocked.current = false;
      if (document.pointerLockElement) document.exitPointerLock();
    };

    const onPointerLockChange = () => {
      const locked = Boolean(document.pointerLockElement);
      if (locked) resumeMouse = false;
      if (
        wasPointerLocked.current &&
        !locked &&
        useGameStore.getState().mode === "street"
      )
        returnToAerial();
      wasPointerLocked.current = locked;
    };

    const onWheel = (event: WheelEvent) => {
      if(document.querySelector("#casino-lobby[open]"))return;
      if (event.deltaY > 0) {
        event.preventDefault();
        returnToAerial();
      }
    };

    const canvas = gl.domElement;

    const onTouchStart = (event: TouchEvent) => {
      if (event.touches.length !== 1) return;
      const touch = event.touches[0];
      touchLook.current = {
        id: touch.identifier,
        x: touch.clientX,
        y: touch.clientY,
      };
    };

    const onTouchMove = (event: TouchEvent) => {
      const active = touchLook.current;
      if (!active) return;
      const touch = Array.from(event.touches).find(
        (item) => item.identifier === active.id,
      );
      if (!touch) return;

      event.preventDefault();
      const dx = touch.clientX - active.x;
      const dy = touch.clientY - active.y;
      active.x = touch.clientX;
      active.y = touch.clientY;

      camera.rotation.y -= dx * TOUCH_LOOK_SPEED;
      camera.rotation.x -= dy * TOUCH_LOOK_SPEED;
      camera.rotation.x = MathUtils.clamp(
        camera.rotation.x,
        -MAX_LOOK_UP,
        MAX_LOOK_UP,
      );
    };

    const clearTouchLook = () => {
      touchLook.current = null;
    };

    window.addEventListener("click", resumeFromSponsor, true);
    window.addEventListener("click", useBench);
    window.addEventListener("blur", resetInput);
    window.addEventListener("loogans-billboard-open", onBillboard);
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    window.addEventListener("wheel", onWheel, { passive: false });
    wasPointerLocked.current = Boolean(document.pointerLockElement);
    document.addEventListener("pointerlockchange", onPointerLockChange);
    canvas.addEventListener("touchstart", onTouchStart, { passive: true });
    canvas.addEventListener("touchmove", onTouchMove, { passive: false });
    canvas.addEventListener("touchend", clearTouchLook);
    canvas.addEventListener("touchcancel", clearTouchLook);

    return () => {
      window.removeEventListener("click", resumeFromSponsor, true);
      window.removeEventListener("click", useBench);
      stand();
      window.removeEventListener("blur", resetInput);
      window.removeEventListener("loogans-billboard-open", onBillboard);
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      window.removeEventListener("wheel", onWheel);
      document.removeEventListener("pointerlockchange", onPointerLockChange);
      canvas.removeEventListener("touchstart", onTouchStart);
      canvas.removeEventListener("touchmove", onTouchMove);
      canvas.removeEventListener("touchend", clearTouchLook);
      canvas.removeEventListener("touchcancel", clearTouchLook);
      touchLook.current = null;
      pressedKeys.current.clear();
    };
  }, [
    jump,
    camera,
    gl,
    requestFocus,
    setMode,
    setPlayerPosition,
    setStreetEntry,
    setStreetEntryYaw,
  ]);

  useEffect(()=>{
    if(!WILDLIFE_COMBAT_ENABLED)return;
    const recover=()=>{
      const a=HOSPITAL_GROUND_ARRIVAL;
      hospitalRooftop.current=false;medicalExcursion.current=false;
      pressedKeys.current.clear();standing.current=null;
      jump.height=0;jump.velocity=0;
      camera.position.set(a.x,townData.streetSpawn[1]+hospitalGroundHeight(a.x,a.z),a.z);
      camera.rotation.set(0,a.yaw,0);
      useGameStore.setState({medicalExcursion:false,playerPosition:[camera.position.x,camera.position.y,camera.position.z]});
    };
    window.addEventListener("loogans-wildlife-respawn",recover);
    return()=>window.removeEventListener("loogans-wildlife-respawn",recover);
  },[camera,jump]);

  useFrame(({clock:sceneClock}, delta) => {
    syncCaveView();
    if(document.getElementById("casino-lobby")?.hasAttribute("open")||standing.current){restoreView();wildlifeShove.current=null;clearWildlifeContact();return;}
    // Test against the moving fleet even if the pedestrian is stationary.
    advanceTrafficPreview(delta,false);
    const footY=camera.position.y-townData.streetSpawn[1];
    if(!hospitalRooftop.current&&trafficPedestrianImpact(camera.position.x,camera.position.z,footY,sceneClock.elapsedTime,delta)){
      const a=HOSPITAL_GROUND_ARRIVAL;
      hospitalRooftop.current=false;medicalExcursion.current=false;
      pressedKeys.current.clear();standing.current=null;wildlifeShove.current=null;
      clearWildlifeContact();restoreView();jump.height=0;jump.velocity=0;
      bridgeTilt.current=0;lastWalkX.current=0;lastWalkZ.current=0;
      camera.position.set(a.x,townData.streetSpawn[1]+hospitalGroundHeight(a.x,a.z),a.z);
      camera.rotation.set(0,a.yaw,0);
      useGameStore.setState({walkingView:"third",medicalExcursion:false,streetEntry:null,streetEntryYaw:null,selectedId:null,playerPosition:[camera.position.x,camera.position.y,camera.position.z],highwayMedicalNoticeUntil:Date.now()+16000});
      return;
    }
    const impact=takeWildlifeImpact();
    const canShove=!hospitalRooftop.current&&!jump.locked&&!jump.airborne;
    const walkGround=(x:number,z:number)=>goldWalkHeight(x,z)+westGroundHeight(x,z)+gorgeHeight(x,z)+southAdventureHeight(x,z);
    const groundAtStart=impact||wildlifeShove.current?(medicalExcursion.current?flightGroundHeight(camera.position.x,camera.position.z):walkGround(camera.position.x,camera.position.z)):0;
    const clearShove=(x:number,z:number)=>{
      if(x<WEST_WALK_MIN_X||x>EAST_WALK_MAX_X||z<trailLimit||z>ADVENTURE_END_Z)return false;
      const here=camera.position,site=useGameStore.getState().medicalParked;
      if(wildlifeBodyContact(here,{x,z},here.y-townData.streetSpawn[1]))return false;
      if(medicalExcursion.current)return !remoteMedicalBlocked(site,x,z,groundAtStart)&&!westAirportAircraftBlocked(x,z)&&remoteFootClear(x,z,groundAtStart);
      return !jump.blocks(x,z)&&!isBlocked(x,z)&&!remoteMedicalBlocked(site,x,z,groundAtStart)&&
        !perimeterTransitionBlocked(here.x,here.z,x,z)&&!pedestrianTransitionBlocked(here.x,here.z,x,z)&&!highwayPersonTransitionBlocked(here.x,here.z,x,z,sceneClock.elapsedTime)&&Math.abs(walkGround(x,z)-groundAtStart)<.65;
    };
    if(impact&&canShove){
      const chosen=chooseWildlifeShove(camera.position,impact,clearShove,Math.random()<.5?-1:1,impact.strength);
      wildlifeShove.current={elapsed:0,x:chosen.x,z:chosen.z,progress:0,strength:impact.strength};
    }else if(impact)finishWildlifeImpact();
    const shove=wildlifeShove.current;
    if(shove){
      shove.elapsed+=Math.min(delta,.12);
      const progress=shoveProgress(shove.elapsed),step=progress-shove.progress;
      if(step>0&&canShove){
        const mx=shove.x*step,mz=shove.z*step,count=Math.max(1,Math.ceil(Math.hypot(mx,mz)/.08));
        for(let i=0;i<count;i++){
          const x=camera.position.x+mx/count,z=camera.position.z+mz/count;
          if(!clearShove(x,z))break;
          camera.position.x=x;camera.position.z=z;
        }
      }
      shove.progress=progress;
      if(camera instanceof PerspectiveCamera&&shove.elapsed<SHAKE_DURATION){
        if(!savedView.current)savedView.current={view:camera.view?{...camera.view}:null,aspect:camera.aspect};
        const previous=savedView.current.view,w=previous?.enabled?previous.fullWidth:Math.max(1,gl.domElement.clientWidth),h=previous?.enabled?previous.fullHeight:Math.max(1,gl.domElement.clientHeight);
        const shake=cameraShudder(shove.elapsed);
        camera.setViewOffset(w,h,(previous?.enabled?previous.offsetX:0)+shake.x*w*shove.strength,(previous?.enabled?previous.offsetY:0)+shake.y*h*shove.strength,previous?.enabled?previous.width:w,previous?.enabled?previous.height:h);
      }else{restoreView();wildlifeShove.current=null;finishWildlifeImpact();}
    }
    const wildlifeStagger=canShove&&(wildlifeBraced()||!!wildlifeShove.current);
    camera.getWorldDirection(forward.current);
    forward.current.y = 0;

    const dt = Math.min(delta, 0.12);
    const steps = Math.max(1, Math.ceil(dt * 120));
    const step = dt / steps;
    movement.current.set(0, 0, 0);
    if (forward.current.lengthSq() > 0) {
      forward.current.normalize();
      right.current.set(-forward.current.z, 0, forward.current.x);

      if (pressedKeys.current.has("KeyW"))
        movement.current.add(forward.current);
      if (pressedKeys.current.has("KeyS"))
        movement.current.sub(forward.current);
      if (pressedKeys.current.has("KeyD")) movement.current.add(right.current);
      if (pressedKeys.current.has("KeyA")) movement.current.sub(right.current);

      movement.current.normalize();
    }
    if(wildlifeStagger)movement.current.set(0,0,0);
    // Small steps keep doors, railings and the lid solid even after slow frames.
    const directionX = movement.current.x,
      directionZ = movement.current.z;
    // Remote excursions use terrain and real scenery instead of town bounds.
    if(medicalExcursion.current){
      const site=useGameStore.getState().medicalParked;
      if(!site?.remote){medicalExcursion.current=false;return;}
      for(let i=0;i<steps;i++){
        const p=camera.position,mx=directionX*SPEED*step,mz=directionZ*SPEED*step;
        const groundY=flightGroundHeight(p.x,p.z);
        if(!jump.airborne&&!jump.locked){
          if(tryBoardRemoteMedical(site,p.x,p.z,mx,mz,groundY))return;
          // A remote helicopter arrival must not bypass normal gyro boarding.
          if(Math.abs(groundY)<1.8&&tryBoardGyro(p.x,p.z,mx,mz))return;
        }
        const clear=(x:number,z:number)=>!wildlifeBodyContact(p,{x,z},p.y-townData.streetSpawn[1])&&!remoteMedicalBlocked(site,x,z,groundY)&&!westAirportAircraftBlocked(x,z)&&remoteFootClear(x,z,groundY);
        if(mx&&clear(p.x+mx,p.z))p.x+=mx;if(mz&&clear(p.x,p.z+mz))p.z+=mz;
        jump.advance(p.x,p.z,step);
      }
      camera.position.y=townData.streetSpawn[1]+flightGroundHeight(camera.position.x,camera.position.z)+jump.height;
      setPlayerPosition([camera.position.x,camera.position.y,camera.position.z]);return;
    }
    // The hospital roof is a separate walking level at the same world coordinates.
    // Keep street collisions and vehicle boarding out of this level entirely.
    if(hospitalRooftop.current){
      for(let i=0;i<steps;i++){
        if(!useGameStore.getState().medicalParked?.remote&&hospitalPilotBoarding(camera.position.x,camera.position.z,directionX*SPEED*step)){
          useGameStore.setState({flightId:hospitalAirAmbulance.id,mode:"flight",selectedId:null,streetEntry:null,streetEntryYaw:null,fuelOutNotice:false});return;
        }
        const nx=camera.position.x+directionX*SPEED*step,nz=camera.position.z+directionZ*SPEED*step;
        if(hospitalRoofWalk(nx,camera.position.z,!useGameStore.getState().medicalParked?.remote))camera.position.x=nx;
        if(hospitalRoofWalk(camera.position.x,nz,!useGameStore.getState().medicalParked?.remote))camera.position.z=nz;
        if((directionX||directionZ)&&hospitalRoofLiftTrigger(camera.position.x,camera.position.z)){
          hospitalRooftop.current=false;
          const a=HOSPITAL_GROUND_ARRIVAL;
          camera.position.set(a.x,townData.streetSpawn[1]+hospitalGroundHeight(a.x,a.z),a.z);
          camera.rotation.set(0,a.yaw,0);
          pressedKeys.current.clear();
          setPlayerPosition([camera.position.x,camera.position.y,camera.position.z]);
          return;
        }
      }
      camera.position.y=townData.streetSpawn[1]+HOSPITAL_ROOF_Y;
      setPlayerPosition([camera.position.x,camera.position.y,camera.position.z]);
      return;
    }
    const castIfWitchBump=(x:number,z:number)=>{
      const state=useGameStore.getState();
      if(jump.height>1.35||!witchContact(x,z,state.spellProtected))return false;
      const spawn=townData.streetSpawn;
      hospitalRooftop.current=false;medicalExcursion.current=false;
      pressedKeys.current.clear();standing.current=null;wildlifeShove.current=null;clearWildlifeContact();restoreView();
      jump.height=0;jump.velocity=0;jump.support=null;jump.active=null;
      camera.position.set(spawn[0],spawn[1],spawn[2]);camera.rotation.set(0,0,0);
      bridgeTilt.current=0;lastWalkX.current=0;lastWalkZ.current=0;
      useGameStore.setState({playerPosition:[...spawn],medicalExcursion:false,selectedId:null,streetEntry:null,streetEntryYaw:null});
      const el=witchNotice.current;
      if(el){
        const name=state.testCharacter[0].toUpperCase()+state.testCharacter.slice(1);
        el.textContent=name+", the witch has cast you back to town! Spell protection required.";
        el.style.display="block";
        if(witchNoticeTimer.current!==undefined)window.clearTimeout(witchNoticeTimer.current);
        witchNoticeTimer.current=window.setTimeout(()=>{el.style.display="none";},5500);
      }
      return true;
    };
    for (let i = 0; i < steps; i++) {
      if (jump.locked) {
        pressedKeys.current.clear();
        jump.moveInBin(camera.position, step);
        if (!jump.locked) break;
        continue;
      }
      if (directionX || directionZ) {
        const speed =
          SPEED * (jump.airborne && pressedKeys.current.has("KeyW") ? 1.3 : 1);
        movement.current.set(
          directionX * speed * step,
          0,
          directionZ * speed * step,
        );

        // The highway gently favours the right lane in either direction.
        // Looking around, strafing and turning back still work normally.
        if (camera.position.x < -116 && !onAirportFootpath(camera.position.x,camera.position.z)) {
          const assist = countryWestLaneAssist(camera.position.x,camera.position.z,movement.current.x,movement.current.z,step);
          if (assist) { movement.current.x += assist.x; movement.current.z += assist.z; }
        }

        if (!jump.airborne && !jump.locked && pressedKeys.current.has("KeyW")) {
          const boat=boardingBoat(camera.position.x,camera.position.z,movement.current.x,movement.current.z);
          if(boat&&useGameStore.getState().mode==="street"){
            useGameStore.setState({mode:"boat",boatId:boat.id,selectedId:null,streetEntry:null,streetEntryYaw:null});return;
          }
        }
        if (!jump.airborne && !jump.locked && tryBoardGolfCart(camera.position.x,camera.position.z,movement.current.x,movement.current.z)) return;
        if (!jump.airborne && !jump.locked && tryBoardRental(camera.position.x,camera.position.z,movement.current.x,movement.current.z)) return;
        if (!jump.airborne && !jump.locked && tryBoardGyro(camera.position.x,camera.position.z,movement.current.x,movement.current.z)) return;
        // The ambulance can still be boarded after returning from a gyro flight.
        const remoteSite=useGameStore.getState().medicalParked;
        const groundY=camera.position.y-townData.streetSpawn[1]-jump.height;
        if(!jump.airborne&&!jump.locked&&tryBoardRemoteMedical(remoteSite,camera.position.x,camera.position.z,movement.current.x,movement.current.z,groundY))return;

        if(!jump.airborne&&!jump.locked){
          const station=fuelStationEntryAt(camera.position.x,camera.position.z,movement.current.x,movement.current.z);
          if(station&&enterInterior(fuelShopId(station)))return;
        }
        if(!jump.airborne&&!jump.locked&&useGameStore.getState().residentialTestEnabled){
          const home=residentialEntryAt(camera.position.x,camera.position.z,movement.current.x,movement.current.z);
          if(home&&enterInterior(home.id))return;
        }
        // Trigger at the centered barber door before the solid wall.
        if (
          BARBER &&
          useGameStore.getState().mode === "street" &&
          movement.current.z < 0
        ) {
          const [bx, , bz] = BARBER.position;
          const threshold = bz + BARBER.size[2] / 2 + 0.75;
          const nextZ = camera.position.z + movement.current.z;
          const nextX = camera.position.x + movement.current.x;
          if (
            camera.position.z >= bz + BARBER.size[2] / 2 + 0.39 &&
            nextZ <= threshold &&
            Math.abs(nextX - bx) <= 0.55
          ) {
            if (enterInterior(BARBER.id,undefined,lastWalkX.current===0?null:lastWalkX.current>0?-Math.PI/2:Math.PI/2)) return;
          }
        }
        if (
          tryAutomaticEntry(
            camera.position.x,
            camera.position.z,
            movement.current.x,
            movement.current.z,
            lastWalkX.current,lastWalkZ.current,
          )
        )
          return;
        const prevX=camera.position.x,prevZ=camera.position.z;
        let caveReset=false;
        const wildlifeClear=(x:number,z:number)=>{
          const body=wildlifeBodyContact(camera.position,{x,z},camera.position.y-townData.streetSpawn[1]);
          if(!body)return true;
          const entry=caveGuardianReset(body,movement.current.z);
          if(entry&&performance.now()>=caveResetUntil.current){
            caveResetUntil.current=performance.now()+1200;
            pressedKeys.current.clear();wildlifeShove.current=null;clearWildlifeContact();restoreView();
            jump.height=0;jump.velocity=0;jump.support=null;jump.active=null;
            camera.position.set(entry.x,townData.streetSpawn[1]+walkGround(entry.x,entry.z),entry.z);
            camera.rotation.set(0,0,0);lastWalkX.current=0;lastWalkZ.current=0;
            syncCaveView();
            setPlayerPosition([camera.position.x,camera.position.y,camera.position.z]);
            const el=witchNotice.current;
            if(el){
              el.textContent="The "+body.kind+" sent you back to the Gold Rush Trail.";
              el.style.display="block";
              if(witchNoticeTimer.current!==undefined)window.clearTimeout(witchNoticeTimer.current);
              witchNoticeTimer.current=window.setTimeout(()=>{el.style.display="none";},4200);
            }
            caveReset=true;
          }else if(!body.guardian&&canShove){
            bumpWildlifeBody(body);
          }
          return false;
        };
        const proposedX = clamp(
          camera.position.x + movement.current.x,
          WEST_WALK_MIN_X,
          EAST_WALK_MAX_X,
        );
        if(Math.abs(proposedX-camera.position.x)>1e-6&&castIfWitchBump(proposedX,camera.position.z))return;
        const bumpX=jump.height<1.25?forestBumpAttempt(camera.position.x,camera.position.z,proposedX,camera.position.z,performance.now()/1000):{blocked:false,fresh:false};
        if(bumpX.fresh){pressedKeys.current.clear();break;}
        if (
          !bumpX.blocked && !jump.blocks(proposedX, camera.position.z) &&
          !isBlocked(proposedX, camera.position.z) &&
          !remoteMedicalBlocked(remoteSite,proposedX,camera.position.z,groundY) &&
          !perimeterTransitionBlocked(camera.position.x,camera.position.z,proposedX,camera.position.z) &&
          !pedestrianTransitionBlocked(camera.position.x,camera.position.z,proposedX,camera.position.z) &&
          !highwayPersonTransitionBlocked(camera.position.x,camera.position.z,proposedX,camera.position.z,sceneClock.elapsedTime) &&
          wildlifeClear(proposedX,camera.position.z)
        )
          camera.position.x = proposedX;

        if(caveReset)return;
        const proposedZ = clamp(
          camera.position.z + movement.current.z,
          trailLimit,
          ADVENTURE_END_Z,
        );
        if(Math.abs(proposedZ-camera.position.z)>1e-6&&castIfWitchBump(camera.position.x,proposedZ))return;
        const bumpZ=jump.height<1.25?forestBumpAttempt(camera.position.x,camera.position.z,camera.position.x,proposedZ,performance.now()/1000):{blocked:false,fresh:false};
        if(bumpZ.fresh){pressedKeys.current.clear();break;}
        if (
          !bumpZ.blocked && !jump.blocks(camera.position.x, proposedZ) &&
          !isBlocked(camera.position.x, proposedZ) &&
          !remoteMedicalBlocked(remoteSite,camera.position.x,proposedZ,groundY) &&
          !perimeterTransitionBlocked(camera.position.x,camera.position.z,camera.position.x,proposedZ) &&
          !pedestrianTransitionBlocked(camera.position.x,camera.position.z,camera.position.x,proposedZ) &&
          !highwayPersonTransitionBlocked(camera.position.x,camera.position.z,camera.position.x,proposedZ,sceneClock.elapsedTime) &&
          wildlifeClear(camera.position.x,proposedZ)
        ) {
          camera.position.z = proposedZ;
          if (movement.current.z>0 && atCasinoDoor(camera.position.x,proposedZ)) {
            window.dispatchEvent(new Event("loogans-billboard-open"));
            window.dispatchEvent(new Event("casino-enter"));
            camera.position.z=front-5;
            camera.rotation.set(0,0,0);
            break;
          }
        }
        if(caveReset)return;
        if(!jump.airborne&&!jump.locked&&hospitalGroundLiftTrigger(camera.position.x,camera.position.z)){
          hospitalRooftop.current=true;
          const a=HOSPITAL_ROOF_ARRIVAL;
          camera.position.set(a.x,townData.streetSpawn[1]+HOSPITAL_ROOF_Y,a.z);
          camera.rotation.set(0,a.yaw,0);
          pressedKeys.current.clear();
          setPlayerPosition([camera.position.x,camera.position.y,camera.position.z]);
          return;
        }
        const walkedX=camera.position.x-prevX,walkedZ=camera.position.z-prevZ;
        if(Math.abs(walkedX)>.003&&Math.abs(walkedX)>=Math.abs(walkedZ)*.8)lastWalkX.current=Math.sign(walkedX);
        if(Math.abs(walkedZ)>.003&&Math.abs(walkedZ)>=Math.abs(walkedX)*.8)lastWalkZ.current=Math.sign(walkedZ);
      }
      jump.advance(camera.position.x, camera.position.z, step);
    }

    if (exitButton.current) {
      const display = jump.inside ? "block" : "none";
      if (exitButton.current.style.display !== display)
        exitButton.current.style.display = display;
    }
    camera.position.x = clamp(
      camera.position.x,
      WEST_WALK_MIN_X,
      EAST_WALK_MAX_X,
    );
    camera.position.z = clamp(
      camera.position.z,
      trailLimit,
      ADVENTURE_END_Z,
    );
    const { x, z } = camera.position;
    const crossing = isOnWestBridgeDeck(x, z);
    // Apply only the change in slope, preserving mouse/touch look and jump height.
    const tilt = crossing ? westBridgePitch(x, forward.current.x) : 0;
    if (tilt !== bridgeTilt.current) {
      const limit = Math.PI / 2 - 0.001;
      const manual = clamp(camera.rotation.x - bridgeTilt.current, -limit, limit);
      camera.rotation.x = clamp(manual + tilt, -limit, limit);
      bridgeTilt.current = tilt;
    }
    camera.position.y =
      goldWalkHeight(x,z) +
      westGroundHeight(x,z) +
      (crossing ? westBridgeRise(x) : 0) +
      southAdventureHeight(x,z) +
      gorgeHeight(x,z) +
      townData.streetSpawn[1] +
      jump.height +
      bridgeWalkLift(x,z) +
      golfHeight(camera.position.x,camera.position.z) +
      marinaHeight(x,z) +
      hospitalRampHeight(x,z) + hospitalGroundHeight(x,z) +
      getEastBridgeDeckHeight(camera.position.x, camera.position.z);

    syncCaveView();
    setPlayerPosition([
      camera.position.x,
      camera.position.y,
      camera.position.z,
    ]);
  }, -1);

  return (
    <>
      <GameMouseLook />
      <DumpsterSearch jump={jump} />
      {walkingView === "third" && <ThirdPersonView forceEye={() => caveEye.current || jump.locked || !!standing.current || lookingIntoFuelDoor()} airborne={() => jump.airborne} />}
    </>
  );
}





