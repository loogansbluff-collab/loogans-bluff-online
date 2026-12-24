"use client";

import { useFrame } from "@react-three/fiber";
import { useEffect,useMemo,useRef,type RefObject } from "react";
import { BufferAttribute,BufferGeometry,Group,MathUtils,ShaderMaterial } from "three";
import { OCEAN_LEVEL } from "@/lib/ocean";
import type { BoatPose } from "@/lib/boatNavigation";

// One draw call for both arcs. No per-particle objects or React state updates.
function createSpray(intensity:number){
  const count=Math.round(192*intensity);
  const positions=new Float32Array(count*3), seeds=new Float32Array(count*4), sides=new Float32Array(count);
  let randomState=728341;
  const random=()=>{randomState=(Math.imul(randomState,1664525)+1013904223)>>>0;return randomState/4294967296;};
  for(let i=0;i<count;i++){
    sides[i]=i%2===0?-1:1;
    for(let j=0;j<4;j++)seeds[i*4+j]=random();
  }
  const geometry=new BufferGeometry();
  geometry.setAttribute("position",new BufferAttribute(positions,3));
  geometry.setAttribute("aSeed",new BufferAttribute(seeds,4));
  geometry.setAttribute("aSide",new BufferAttribute(sides,1));
  const material=new ShaderMaterial({
    transparent:true,depthWrite:false,toneMapped:false,
    uniforms:{uPower:{value:0},uFlow:{value:0},uPixelScale:{value:650},uMaxSize:{value:24},uIntensity:{value:intensity}},
    vertexShader:`
      attribute vec4 aSeed;
      attribute float aSide;
      uniform float uPower,uFlow,uPixelScale,uMaxSize,uIntensity;
      varying float vAlpha;
      void main(){
        float t=fract(aSeed.x+uFlow*(.78+.48*aSeed.y));
        float power=uPower;
        float extra=1.+(uIntensity-1.)*power;
        float density=smoothstep(aSeed.w-.07,aSeed.w+.035,power);
        float life=smoothstep(0.,.10,t)*(1.-smoothstep(.52,1.,t));
        // Begin immediately beside the tapered bow and sweep out and aft.
        float x=aSide*(.60+.29*aSeed.y+(.45+1.67*power*extra)*t);
        float z=-3.25+.45*(aSeed.z-.5)+(.65+1.25*power)*t;
        float y=.065+(.12+(.42+.77*aSeed.z)*power*(1.+.72*(extra-1.)))*sin(3.14159265*t);
        vec4 view=modelViewMatrix*vec4(x,y,z,1.);
        gl_Position=projectionMatrix*view;
        gl_PointSize=clamp(uPixelScale*(.045+.095*aSeed.y)*(1.+.65*t)*(1.+.25*(extra-1.))/max(-view.z,.45),1.,uMaxSize);
        vAlpha=density*life*smoothstep(.005,.18,power)*(.55+.34*aSeed.z);
      }`,
    fragmentShader:`
      varying float vAlpha;
      void main(){
        float r=length(gl_PointCoord-.5);
        float alpha=(1.-smoothstep(.12,.5,r))*vAlpha;
        if(alpha<.012)discard;
        gl_FragColor=vec4(.96,.985,1.,alpha);
      }`,
  });
  return {geometry,material};
}
export default function BoatBowSpray({pose,speed,maxSpeed,intensity=1}:{pose:RefObject<BoatPose>;speed:RefObject<number>;maxSpeed:number;intensity?:number}){
  const group=useRef<Group>(null);
  const {geometry,material}=useMemo(()=>createSpray(intensity),[intensity]);
  useEffect(()=>()=>{geometry.dispose();material.dispose();},[geometry,material]);
  useFrame(({size,gl},delta)=>{
    if(!group.current)return;
    const p=pose.current,dt=Math.min(delta,.075),u=material.uniforms;
    const fraction=MathUtils.clamp((speed.current-.8)/Math.max(1,maxSpeed-.8),0,1);
    const target=Math.pow(fraction,.72);
    u.uPower.value=MathUtils.damp(u.uPower.value,target,8,dt);
    group.current.visible=u.uPower.value>.008;
    if(!group.current.visible)return;
    group.current.position.set(p.x,OCEAN_LEVEL,p.z);
    group.current.rotation.y=p.yaw;
    u.uFlow.value=(u.uFlow.value+dt*(.55+3.1*u.uPower.value*(1.+.55*(intensity-1.))))%4096;
    const pixelRatio=gl.getPixelRatio();
    u.uPixelScale.value=size.height*pixelRatio/(2*Math.tan(75*Math.PI/360));
    u.uMaxSize.value=24*pixelRatio*(1.+.25*(intensity-1.)*u.uPower.value);
  });
  return <group ref={group} visible={false}><points geometry={geometry} material={material} frustumCulled={false} raycast={()=>null}/></group>;
}
