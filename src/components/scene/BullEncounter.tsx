"use client";
import { useEffect,useRef } from "react";
import { useWorldFrame } from "@/lib/useWorldFrame";
import { Group } from "three";
import { BullModel,type BullMotion } from "./BullHighwaySign";
import { bullSignPoses,countryWestRoadPose,nearestCountryWestRoad } from "@/lib/westWorld";
import { useGameStore } from "@/state/gameStore";

// A short, self-contained wildlife event. No collision, damage, rewards,
// physics allocations, or state-store writes during animation.
const midpoint=(bullSignPoses[0].distance+bullSignPoses[1].distance)/2;
const {point,tangent}=countryWestRoadPose(midpoint);
const nx=-tangent.z,nz=tangent.x;
const startSide=15.5,shoulder=6.0,farSide=-18.5;
const scale=.53;
type Stage="ready"|"approach"|"wait"|"snort"|"run"|"cooldown";
type Encounter={
  stage:Stage;elapsed:number;offset:number;alongOffset:number;fromSign:number;
  lastAlong:number|null;speed:number;cooldown:number;
};
const fresh=():Encounter=>({stage:"ready",elapsed:0,offset:startSide,alongOffset:0,fromSign:1,lastAlong:null,speed:0,cooldown:0});
const clamp=(v:number,min:number,max:number)=>Math.max(min,Math.min(max,v));
const smooth=(v:number)=>v*v*(3-2*v);
// The animal travels along its local negative X axis.
const yawFor=(dx:number,dz:number)=>Math.atan2(dz,-dx);
const runYaw=yawFor(-nx,-nz);

export default function BullEncounter(){
  const root=useRef<Group>(null),state=useRef<Encounter>(fresh()),motion=useRef<BullMotion>({phase:"idle",time:0});
  const sound=useRef<HTMLAudioElement|null>(null);
  const audioReady=useRef(false);
  useEffect(()=>{
    // Preload a tiny isolated snort/bellow asset. Playback starts only
    // as a consequence of a player entering the encounter zone.
    const clip=new Audio("/sounds/bull-snort.mp3");clip.preload="auto";sound.current=clip;
    const unlock=()=>{audioReady.current=true;};
    window.addEventListener("pointerdown",unlock);window.addEventListener("keydown",unlock);
    return ()=>{clip.pause();sound.current=null;window.removeEventListener("pointerdown",unlock);window.removeEventListener("keydown",unlock);};
  },[]);
  useWorldFrame((_,delta)=>{
    const group=root.current;if(!group)return;
    const s=state.current,{mode,playerPosition}=useGameStore.getState();
    const [px,,pz]=playerPosition,dt=Math.min(delta,.10),radius=Math.hypot(px-point.x,pz-point.z);
    const travel=mode==="street"||mode==="drive";
    const clip=sound.current;
    if(!travel){
      group.visible=false;motion.current.phase="idle";
      if(s.stage!=="ready"&&s.stage!=="cooldown"){s.stage="cooldown";s.cooldown=0;}
      s.lastAlong=null;s.speed=0;
      if(clip&&!clip.paused)clip.pause();
      return;
    }
    if(s.stage==="cooldown"){
      group.visible=false;s.cooldown+=dt;
      // Re-arm only after the player leaves the entire local zone. No
      // repeated bull spawns for a player parked in front of the encounter.
      if(radius>115&&s.cooldown>12){state.current=fresh();}
      return;
    }
    const hit=radius<135?nearestCountryWestRoad(px,pz,12):null;
    let approaching=false;
    if(hit){
      if(s.lastAlong!==null&&dt>0){
        const change=hit.along-s.lastAlong;
        s.speed+=(Math.min(48,Math.abs(change)/dt)-s.speed)*Math.min(1,dt*6);
        approaching=change*(midpoint-hit.along)>.005;
      }
      s.lastAlong=hit.along;
    }else{s.lastAlong=null;s.speed=0;}
    if(s.stage==="ready"){
      group.visible=false;
      if(!hit||!approaching)return;
      const ahead=Math.abs(midpoint-hit.along),lead=clamp(s.speed*2.7+14,28,110);
      if(ahead>lead||ahead<3.5)return;
      s.stage="approach";s.elapsed=0;s.offset=startSide;s.alongOffset=0;s.fromSign=hit.along<midpoint?1:-1;
      group.rotation.y=runYaw;group.visible=true;
    }
    group.visible=true;s.elapsed+=dt;
    let bob=0,pitch=0,targetYaw=runYaw;
    if(s.stage==="approach"){
      const t=clamp(s.elapsed/.88,0,1);
      s.offset=startSide+(shoulder-startSide)*t;
      motion.current={phase:"run",time:s.elapsed};bob=.22*Math.abs(Math.sin(s.elapsed*13.5));pitch=.055*Math.sin(s.elapsed*13.5);
      if(t>=1){s.stage="wait";s.elapsed=0;}
    }else if(s.stage==="wait"){
      motion.current={phase:"idle",time:s.elapsed};
      const ahead=hit?Math.abs(midpoint-hit.along):radius;
      targetYaw=yawFor(px-(point.x+nx*s.offset),pz-(point.z+nz*s.offset));
      const snortDistance=clamp(s.speed*1.75+10,23,82);
      if(ahead<=snortDistance||s.elapsed>5){
        s.stage="snort";s.elapsed=0;
        if(clip&&audioReady.current){clip.currentTime=0;clip.volume=clamp(1.10-radius/115,.24,.94);void clip.play().catch(()=>{});}
      }
    }else if(s.stage==="snort"){
      motion.current={phase:"snort",time:s.elapsed};
      targetYaw=yawFor(px-(point.x+nx*s.offset),pz-(point.z+nz*s.offset));
      bob=.04*Math.abs(Math.sin(s.elapsed*13));
      if(s.elapsed>=.92){s.stage="run";s.elapsed=0;}
    }else if(s.stage==="run"){
      const u=clamp(s.elapsed/2.65,0,1);
      s.offset=shoulder+(farSide-shoulder)*u;
      // Bend into the woodland on the far shoulder, never stop on asphalt.
      const bend=smooth(clamp((u-.30)/.70,0,1));
      s.alongOffset=s.fromSign*6.4*bend;
      const a=-24.5/2.65,b=s.fromSign*6.4*(u>.30?1.7*Math.sin(Math.PI*clamp((u-.30)/.7,0,1)):0);
      targetYaw=yawFor(nx*a+tangent.x*b,nz*a+tangent.z*b);
      motion.current={phase:"run",time:s.elapsed};bob=.37*Math.abs(Math.sin(s.elapsed*13.5));pitch=.115*Math.sin(s.elapsed*13.5);
      if(u>=1){s.stage="cooldown";s.cooldown=0;group.visible=false;motion.current.phase="idle";return;}
    }
    const bx=point.x+nx*s.offset+tangent.x*s.alongOffset,bz=point.z+nz*s.offset+tangent.z*s.alongOffset;
    group.position.set(bx,.055+bob,bz);
    group.rotation.y+=Math.atan2(Math.sin(targetYaw-group.rotation.y),Math.cos(targetYaw-group.rotation.y))*Math.min(1,dt*10);
    group.rotation.z=pitch;
    if(clip&&!clip.paused)clip.volume=clamp(1.05-Math.hypot(px-bx,pz-bz)/100,.05,.95);
    if(radius>160){s.stage="cooldown";s.cooldown=0;group.visible=false;if(clip&&!clip.paused)clip.pause();}
  });
  return <group ref={root} scale={scale} visible={false}><BullModel motion={motion}/></group>;
}
