"use client";
import {formatFuelPercent} from "@/lib/fuelDisplay";

import { useMemo,useEffect } from "react";
import { CanvasTexture,CatmullRomCurve3,ExtrudeGeometry,Group,PlaneGeometry,Shape,TubeGeometry,Vector3 } from "three";
import type { RefObject } from "react";
import { compassPoint,COMPASS_LABELS,headingDegreesText,headingLabel } from "@/lib/compass";

type Instruments={speed:number;heading:number;altitude:number;fuelSeconds:number;stage:string;padLabel:string;padRestricted:boolean;obstacleWarning:boolean;measuredKmPerMinute?:number};
const clamp=(x:number,a=0,b=1)=>Math.max(a,Math.min(b,x));

// One live instrument atlas feeds two separate gauge clusters and the message strip.
export function drawMedicalPanel(ctx:CanvasRenderingContext2D,t:Instruments,time:number,capacity:number){
  ctx.clearRect(0,0,1200,390);
  ctx.textAlign="center";ctx.textBaseline="middle";
  const y=155,r=119;
  function bezel(x:number){
    ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fillStyle="#0d1216";ctx.fill();
    ctx.lineWidth=9;ctx.strokeStyle="#626b70";ctx.stroke();
    ctx.beginPath();ctx.arc(x,y,r-7,0,Math.PI*2);ctx.lineWidth=3;ctx.strokeStyle="#30383d";ctx.stroke();
  }
  function gauge(x:number,label:string,value:number,max:number,unit:string,step:number){
    bezel(x);
    const a0=Math.PI*.75,range=Math.PI*1.5;
    for(let i=0;i<=step;i++){
      const a=a0+range*i/step,major=i%2===0;
      ctx.beginPath();ctx.moveTo(x+Math.cos(a)*(r-(major?24:17)),y+Math.sin(a)*(r-(major?24:17)));
      ctx.lineTo(x+Math.cos(a)*(r-9),y+Math.sin(a)*(r-9));ctx.lineWidth=major?3:2;ctx.strokeStyle="#f0f2ec";ctx.stroke();
      if(major){ctx.font="bold 17px Arial";ctx.fillStyle="#e1e6e7";ctx.fillText(String(Math.round(max*i/step)),x+Math.cos(a)*(r-39),y+Math.sin(a)*(r-39));}
    }
    const a=a0+range*clamp(value/max);
    ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+Math.cos(a)*(r-24),y+Math.sin(a)*(r-24));ctx.lineWidth=5;ctx.strokeStyle="#f6d764";ctx.stroke();
    ctx.beginPath();ctx.arc(x,y,8,0,Math.PI*2);ctx.fillStyle="#a2abb0";ctx.fill();
    ctx.font="bold 20px Arial";ctx.fillStyle="#e5ecee";ctx.fillText(label,x,y-27);
    ctx.font="bold 24px monospace";ctx.fillStyle="#f3f5f4";ctx.fillText(unit==="%"?formatFuelPercent(value/max):Math.round(value)+" "+unit,x,y+53);
  }
  gauge(165,"SPEED",clamp(t.speed*3.6,0,280),280,"km/h",14);
  const cx=455;
  bezel(cx);
  for(let degree=0;degree<360;degree+=5){
    const major=degree%30===0,theta=degree-t.heading;
    const a=compassPoint(cx,y,r-(major?23:15),theta),b=compassPoint(cx,y,r-9,theta);
    ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.lineWidth=major?3:1.5;ctx.strokeStyle="#e3e7e5";ctx.stroke();
  }
  COMPASS_LABELS.forEach((label,i)=>{
    const p=compassPoint(cx,y,r-42,i*45-t.heading);
    ctx.font=i%2===0?"bold 26px Arial":"bold 19px Arial";ctx.fillStyle=i===0?"#fa6961":"#e7e9e8";ctx.fillText(label,p.x,p.y);
  });
  ctx.beginPath();ctx.moveTo(cx,y-r+12);ctx.lineTo(cx-10,y-r+34);ctx.lineTo(cx+10,y-r+34);ctx.closePath();ctx.fillStyle="#f34d45";ctx.fill();
  ctx.font="bold 22px monospace";ctx.fillStyle="#b5e9bf";ctx.fillText(headingDegreesText(t.heading)+" "+headingLabel(t.heading),cx,y+27);
  gauge(745,"ALT AGL",Math.max(0,t.altitude),400,"m",8);
  gauge(1035,"FUEL",100*clamp(t.fuelSeconds/capacity),100,"%",10);
  const remaining=Math.ceil(Math.max(0,t.fuelSeconds)),min=Math.floor(remaining/60),sec=remaining%60;
  const timeText=String(min).padStart(2,"0")+":"+String(sec).padStart(2,"0");
  ctx.font="bold 23px monospace";ctx.fillStyle="#d2e8d7";ctx.fillText(timeText,1035,294);
  const warning=t.obstacleWarning&&t.stage==="airborne";
  const status=warning?"CRASH WARNING • PULL UP / TURN AWAY":
    t.stage==="parked"?"REFUELED • W TAKE OFF • E EXIT":
    t.stage==="takeoff"?"LIFTING OFF":t.stage==="recovery"?"FUEL EMPTY • AUTO RETURN":
    t.stage==="landing"?"LANDING • W TO ABORT":t.padRestricted?"LANDING AREA NOT CLEAR":
    t.padLabel?t.padLabel+" • HOLD S TO LAND":t.fuelSeconds<capacity*.1?"CRITICAL FUEL • FIND CLEAR GROUND":
    t.fuelSeconds<capacity*.25?"LOW FUEL":t.measuredKmPerMinute!==undefined?"FLIGHT MODE  •  "+t.measuredKmPerMinute.toFixed(1)+" virtual km/min":"FLIGHT MODE";
  ctx.fillStyle=warning?(Math.floor(time*4)%2?"#721a22":"#b82b32"):"#10171a";
  ctx.beginPath();ctx.roundRect(70,320,1060,50,11);ctx.fill();
  ctx.font="bold 25px Arial";ctx.fillStyle=warning?"#fff":"#bfdbca";ctx.fillText(status,600,345,1000);
}

export default function MedicalCockpit({panel,rotor,stick}:{panel:CanvasTexture;rotor:RefObject<Group|null>;stick:RefObject<Group|null>}){
  // Continuous curved supports. Their endpoints are shared with the
  // overhead crossbar and lower sill, not floating in the windshield.
  const parts=useMemo(()=>{
    const left=[new Vector3(-.98,-1.0,-.84),new Vector3(-1.28,-.52,-1.12),new Vector3(-1.32,.27,-1.34),new Vector3(-1.11,.79,-1.45)];
    const right=left.map(p=>new Vector3(-p.x,p.y,p.z));
    const top=[left[3],new Vector3(-.58,.91,-1.53),new Vector3(0,.94,-1.55),new Vector3(.58,.91,-1.53),right[3]];
    const bottom=[left[0],new Vector3(-.45,-1.16,-1.2),new Vector3(0,-1.20,-1.3),new Vector3(.45,-1.16,-1.2),right[0]];
    const rails=[left,right,top,bottom].map(points=>new TubeGeometry(new CatmullRomCurve3(points),24,.032,8,false));
    // Thin, rounded carriers for the two pairs and an independent message bar.
    function carrier(w:number,h:number,r:number){
      const x=w/2,y=h/2,shape=new Shape();
      shape.moveTo(-x+r,-y);shape.lineTo(x-r,-y);
      shape.quadraticCurveTo(x,-y,x,-y+r);shape.lineTo(x,y-r);
      shape.quadraticCurveTo(x,y,x-r,y);shape.lineTo(-x+r,y);
      shape.quadraticCurveTo(-x,y,-x,y-r);shape.lineTo(-x,-y+r);
      shape.quadraticCurveTo(-x,-y,-x+r,-y);shape.closePath();
      const geometry=new ExtrudeGeometry(shape,{depth:.021,bevelEnabled:true,bevelThickness:.004,bevelSize:.004,bevelSegments:3,steps:1,curveSegments:12});
      geometry.translate(0,0,-.04);
      return geometry;
    }
    // Crop the existing shared canvas texture without copying or mutating it.
    // The gauge scale and the live telemetry remain identical.
    function atlasPlane(x0:number,y0:number,x1:number,y1:number,w:number,h:number){
      const geometry=new PlaneGeometry(w,h),uv=geometry.attributes.uv;
      for(let i=0;i<uv.count;i++){
        uv.setXY(i,(x0+(x1-x0)*uv.getX(i))/1200,1-(y1-(y1-y0)*uv.getY(i))/390);
      }
      uv.needsUpdate=true;
      return geometry;
    }
    const cluster=carrier(.652,.319,.058);
    const message=carrier(1.37,.065,.017);
    const leftFace=atlasPlane(0,0,600,315,.68,.315);
    const rightFace=atlasPlane(600,0,1200,315,.68,.315);
    const messageFace=atlasPlane(70,320,1130,370,1.32,.05);
    return {rails,cluster,message,leftFace,rightFace,messageFace};
  },[]);
  useEffect(()=>()=>{[parts.cluster,parts.message,parts.leftFace,parts.rightFace,parts.messageFace,...parts.rails].forEach(g=>g.dispose());},[parts]);
  return <>
    {/* Rounded red exterior nose, visible only near the lower windshield. */}
    <mesh position={[0,-1.56,-1.80]} scale={[.22,.16,.42]}>
      <sphereGeometry args={[1,32,20]}/><meshStandardMaterial color="#b71d24" metalness={.18} roughness={.36}/>
    </mesh>
    {([-1,1] as const).map(side=><group key={side} position={[side*.67,-.8325,-1.28]}>
      <mesh position={[side*.12,-.21,-.017]} rotation={[.16,0,side*-.15]}><boxGeometry args={[.085,.16,.07]}/><meshStandardMaterial color="#252a2e" roughness={.85}/></mesh>
      <mesh geometry={parts.cluster}><meshStandardMaterial color="#252a2e" roughness={.85}/></mesh>
      <mesh position={[0,0,-.008]} geometry={side===-1?parts.leftFace:parts.rightFace}><meshBasicMaterial map={panel} alphaTest={.2} toneMapped={false}/></mesh>
    </group>)}
    <group position={[0,-1.021,-1.28]}>
      <mesh geometry={parts.message}><meshStandardMaterial color="#252a2e" roughness={.85}/></mesh>
      <mesh position={[0,0,-.008]} geometry={parts.messageFace}><meshBasicMaterial map={panel} alphaTest={.2} toneMapped={false}/></mesh>
    </group>
    {parts.rails.map((g,i)=><mesh key={i} geometry={g}><meshStandardMaterial color="#282e32" metalness={.15} roughness={.64}/></mesh>)}
    <group ref={stick} position={[0,-.97,-.88]} scale={[.75,.40,.75]}>
      <mesh position={[0,.17,0]}><cylinderGeometry args={[.025,.042,.34,12]}/><meshStandardMaterial color="#788185" metalness={.45}/></mesh>
      <mesh position={[0,.36,0]}><capsuleGeometry args={[.055,.10,4,12]}/><meshStandardMaterial color="#25282a"/></mesh>
      <mesh position={[0,.43,.018]}><sphereGeometry args={[.023,12,8]}/><meshBasicMaterial color="#d33736"/></mesh>
    </group>
    {/* Rotor hub and the engine are behind the pilot and deliberately not
        rendered in this camera-facing cockpit. Only actual blade spans/tips
        pass overhead. A faint annulus conveys their yellow tip motion. */}
    <group position={[0,1.75,1.6]}>
      <mesh rotation={[-Math.PI/2,0,0]}><ringGeometry args={[4.19,4.37,96]}/><meshBasicMaterial color="#ffe03a" transparent opacity={.16} depthWrite={false} side={2}/></mesh>
      <group ref={rotor}>
        {[0,1,2,3].map(i=><group key={i} rotation={[0,i*Math.PI/2,0]}>
          <mesh position={[2.53,0,0]}><boxGeometry args={[3.22,.025,.17]}/><meshBasicMaterial color="#293237" transparent opacity={.70} depthWrite={false}/></mesh>
          <mesh position={[4.25,0,0]}><boxGeometry args={[.22,.028,.17]}/><meshBasicMaterial color="#ffdb27" transparent opacity={.96} depthWrite={false}/></mesh>
        </group>)}
      </group>
    </group>
  </>;
}
