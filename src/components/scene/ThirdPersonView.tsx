"use client";

import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import { Euler, Group, MathUtils, PerspectiveCamera, Vector3 } from "three";
import { townData } from "@/data/town";
import { flightAreaBlocked } from "@/lib/flightSceneObstacles";
import { flightGroundHeight } from "@/lib/flightObstacles";
import { clearWalkBoom, compactWalkPose, needsEyeView, WALK_BOOM, OUTDOOR_WALK_PROFILE, thirdPersonVisual } from "@/lib/thirdPersonCamera";
import { hospitalCameraBlocked,hospitalCameraProfile } from "@/lib/hospitalCamera";
import { useGameStore } from "@/state/gameStore";
import PlayerAvatar from "./characters/PlayerAvatar";

type Props = {forceEye: () => boolean; airborne: () => boolean};

export default function ThirdPersonView({forceEye, airborne}: Props) {
  const body = useRef<Group>(null);
  const limbs = useRef<{leftLeg: Group|null; rightLeg: Group|null; leftArm: Group|null; rightArm: Group|null}>({leftLeg:null,rightLeg:null,leftArm:null,rightArm:null});
  const character = useGameStore(s=>s.testCharacter);
  const chase = useMemo(()=>new PerspectiveCamera(),[]);
  const angles = useMemo(()=>new Euler(0,0,0,"YXZ"),[]);
  const target = useMemo(()=>new Vector3(),[]);
  const previous = useRef<Vector3|null>(null);
  const boom = useRef(WALK_BOOM);
  const cameraOffset = useRef(0);
  const gait = useRef({phase:0,amount:0});
  const swing = useRef({side:0,elapsed:1});

  useEffect(()=>{
    const begin=(event:Event)=>{
      const side=(event as CustomEvent<{side:number}>).detail?.side;
      if(side===-1||side===1) swing.current={side,elapsed:0};
    };
    window.addEventListener("loogans-tool-swing",begin);
    return ()=>{window.removeEventListener("loogans-tool-swing",begin);thirdPersonVisual.fallback=false;};
  },[]);

  // StreetControls has priority -1; the unchanged eye camera holds the exact
  // player position and aim after that callback. Update only the visible rig.
  useFrame(({camera}, rawDelta)=>{
    if(!body.current || !(camera instanceof PerspectiveCamera)) return;
    const dt=Math.min(rawDelta,.1);
    const eye=camera.position;
    angles.setFromQuaternion(camera.quaternion,"YXZ");
    const yaw=angles.y;
    const profile=hospitalCameraProfile(eye.x,eye.y,eye.z);
    const compact=profile!==OUTDOOR_WALK_PROFILE;
    const parked=!useGameStore.getState().medicalParked?.remote;
    const blocked=(x:number,z:number,distance:number)=>{
      const y=eye.y+profile.lift*distance/profile.maxBoom;
      const padding=.24;
      return flightAreaBlocked(x,z,padding,y-padding,y+padding,true)
        || hospitalCameraBlocked(x,z,padding,y-padding,y+padding,eye.x,eye.y,eye.z,parked)
        || flightGroundHeight(x,z)>y-padding;
    };
    const pose=forceEye()?{offset:0,distance:0}:compact
      ?compactWalkPose(eye.x,eye.z,yaw,cameraOffset.current,profile,blocked)
      :{offset:0,distance:clearWalkBoom(eye.x,eye.z,yaw,blocked)};
    const available=pose.distance;
    // Contract immediately at obstacles, extend gradually to avoid snapping.
    // Changing sides requires a fresh clearance result rather than sweeping
    // the camera through a wall between two safe viewpoints.
    boom.current=Math.min(available, MathUtils.damp(boom.current,available,9,dt));
    cameraOffset.current=pose.offset;
    const fallback=compact
      ?boom.current<(thirdPersonVisual.fallback?profile.recoverBoom:profile.minBoom)
      :needsEyeView(boom.current,thirdPersonVisual.fallback);
    thirdPersonVisual.fallback=fallback;
    body.current.visible=!fallback;
    body.current.position.set(eye.x,eye.y-townData.streetSpawn[1],eye.z);
    body.current.rotation.y=yaw+Math.PI;
    const last=previous.current;
    const distance=last?Math.hypot(eye.x-last.x,eye.z-last.z):0;
    if(last) last.copy(eye);else previous.current=eye.clone();
    const speed=distance<2&&dt>0?distance/dt:0;
    gait.current.amount=MathUtils.damp(gait.current.amount,MathUtils.clamp(speed/7,0,1),11,dt);
    gait.current.phase+=Math.min(distance,.7)*5.5;
    const step=Math.sin(gait.current.phase)*gait.current.amount*.64;
    const jumping=airborne();
    const {leftLeg,rightLeg,leftArm,rightArm}=limbs.current;
    if(leftLeg) leftLeg.rotation.x=jumping?-.42:step;
    if(rightLeg) rightLeg.rotation.x=jumping?.31:-step;
    swing.current.elapsed+=dt;
    const arc=Math.sin(Math.PI*Math.min(1,swing.current.elapsed/.42))*1.25;
    if(leftArm) leftArm.rotation.x=jumping?-.37:-step*.65-(swing.current.side===-1?arc:0);
    if(rightArm) rightArm.rotation.x=jumping?-.37:step*.65-(swing.current.side===1?arc:0);
    if(fallback)return;

    chase.fov=camera.fov;chase.aspect=camera.aspect;chase.near=camera.near;chase.far=camera.far;
    const chaseYaw=yaw+cameraOffset.current;
    chase.position.set(eye.x+Math.sin(chaseYaw)*boom.current,eye.y+profile.lift*(boom.current/profile.maxBoom),eye.z+Math.cos(chaseYaw)*boom.current);
    // Keep the body in frame while permitting the player to look up/down.
    const pitch=MathUtils.clamp(angles.x,-.65,.48);
    if(compact) target.set(eye.x-Math.sin(yaw)*.42,eye.y-.65+Math.tan(pitch)*.65,eye.z-Math.cos(yaw)*.42);
    else target.set(eye.x-Math.sin(yaw)*4,eye.y+Math.tan(pitch)*4-.28,eye.z-Math.cos(yaw)*4);
    chase.lookAt(target);
    if(camera.view?.enabled) {
      const v=camera.view;chase.setViewOffset(v.fullWidth,v.fullHeight,v.offsetX,v.offsetY,v.width,v.height);
    }else if(chase.view?.enabled) chase.clearViewOffset();
    chase.updateProjectionMatrix();
  },-.5);

  // Take over the one normal render pass only when this component is mounted.
  // Existing gameplay, hit tests, pointer lock, navigation and cockpit cameras
  // keep reading the original R3F eye camera.
  useFrame(({gl,scene,camera})=>{
    const view=thirdPersonVisual.fallback?camera:chase;
    const autoClear=gl.autoClear;
    gl.autoClear=true;
    gl.render(scene,view);
    gl.autoClear=autoClear;
  },1);

  return <group ref={body} visible={false}><PlayerAvatar key={character} character={character} limbs={limbs}/></group>;
}
