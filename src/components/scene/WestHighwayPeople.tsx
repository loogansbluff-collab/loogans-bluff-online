"use client";
import {memo,useRef,useState} from "react";
import {useFrame} from "@react-three/fiber";
import {Group} from "three";
import HitchWarningSigns from "./HitchWarningSigns";
import BackgroundResidentBody from "./BackgroundResidentBody";
import {useGameStore} from "@/state/gameStore";
import {nearbyHighwayPeople,highwayPersonGround,highwayPeoplePreviewMoving,HIGHWAY_PERSON_SPECS,type HighwayPerson} from "@/lib/westHighwayPeople";

// Only mount the nearest models. They share the town's original geometry and
// materials; the town resident positions and animation clocks remain untouched.
function RoadUser({personRef,model}:{personRef:{current:HighwayPerson|null};model:HighwayPerson}){
 const root=useRef<Group>(null),body=useRef<Group>(null),leftLeg=useRef<Group>(null),rightLeg=useRef<Group>(null),leftArm=useRef<Group>(null),rightArm=useRef<Group>(null),speed=useRef(0);
 useFrame(({clock})=>{
  const p=personRef.current;
  if(!root.current||!body.current||!leftLeg.current||!rightLeg.current||!leftArm.current||!rightArm.current)return;
  root.current.visible=!!p&&p.id===model.id;
  if(!p||p.id!==model.id){speed.current=0;return;}
  const cyclist=p.kind==="cyclist",jogger=p.kind==="jogger",hitch=p.kind==="hitchhiker";
  const moving=highwayPeoplePreviewMoving();
  speed.current=moving?HIGHWAY_PERSON_SPECS[p.kind].speed:0;
  const phase=clock.elapsedTime*(cyclist?8.5:jogger?11.5:hitch?-7.1:7.1),swing=moving?Math.sin(phase)*(cyclist?.53:jogger?.76:.43):0;
  root.current.position.set(p.x,highwayPersonGround(p),p.z);root.current.rotation.y=p.yaw;
  leftLeg.current.rotation.x=swing;rightLeg.current.rotation.x=-swing;
  leftArm.current.rotation.set((cyclist?-1.06:jogger?-.64:0)-swing*(cyclist?0:.7),0,-.14);
  rightArm.current.rotation.set((cyclist?-1.06:jogger?-.64:0)+swing*(cyclist?0:.7),0,.14);
  if(hitch){
   // Extend the arm toward the road, independent of which way they walk.
   const left=p.side===p.direction;
   const arm=left?leftArm.current:rightArm.current;
   arm.rotation.set(-.30,0,left?-1.32:1.32);
  }
  body.current.position.y=cyclist?0:Math.abs(Math.sin(phase))*(jogger?.045:.016)*Number(moving);
 });
 const id=model.kind==="cyclist"?"cyclist":model.kind==="jogger"?"jogger":"shopper";
 return <group ref={root} visible={false}><group ref={body}>
  <BackgroundResidentBody id={id} leftLeg={leftLeg} rightLeg={rightLeg} leftArm={leftArm} rightArm={rightArm} highway={{shirt:model.shirt,speed,plain:true,hitchhiker:model.kind==="hitchhiker"}}/>
 </group></group>;
}
export default memo(function WestHighwayPeople(){
 const slots=useRef(Array.from({length:6},()=>({current:null as HighwayPerson|null})));
 const [models,setModels]=useState<(HighwayPerson|null)[]>(()=>Array(6).fill(null));
 const assignment=useRef<string[]>(Array(6).fill(""));
 useFrame(({clock})=>{
  const state=useGameStore.getState(),p=state.playerPosition;
  const visible=state.mode==="street"||state.mode==="drive"?nearbyHighwayPeople(p[0],p[2],clock.elapsedTime):[];
  const next=visible.slice(0,6);const ids=slots.current.map((slot,i)=>{slot.current=next[i]??null;return next[i]?.id??"";});
  if(ids.some((id,i)=>id!==assignment.current[i])){assignment.current=ids;setModels(slots.current.map(slot=>slot.current));}
 });
 return <><HitchWarningSigns/>{models.map((p,i)=>p&&<RoadUser key={i+":"+p.id} personRef={slots.current[i]} model={p}/>)}</>;
});
