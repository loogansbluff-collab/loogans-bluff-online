"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { useGameStore } from "@/state/gameStore";
import { gyroDoorWanted, setGyroDoorProgress, type GyroCraft, type GyroDoorSide } from "@/lib/gyroBoarding";
import { BoxGeometry, BufferGeometry, CanvasTexture, CylinderGeometry, Float32BufferAttribute,
  Group, Mesh, Object3D, Quaternion, SphereGeometry, SRGBColorSpace, TorusGeometry, Vector3 } from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { westAirport as a, westAirportAircraft, getWestAirportAircraftPose, airportTurnSign } from "@/lib/westWorld";
import { gyroPadAt } from "@/lib/gyroPads";

type V=[number,number,number];
// The medical aircraft uses a dedicated painted fuselage atlas. All other models retain their existing UVs.
type MedicalRegion="cabin"|"tail";
export function medicalPaintUV(z:number,y:number,side:number,region:MedicalRegion):[number,number]{
 const cabin=region==="cabin",minZ=cabin?-2.48:-6.45,maxZ=cabin?2.78:-1.60,minY=cabin?.76:1.35,maxY=cabin?2.67:3.10;
 const u=(side>0?(maxZ-z):(z-minZ))/(maxZ-minZ);
 const v=(maxY-y)/(maxY-minY);
 return [(side>0?1024:0)/2048+(8+Math.max(0,Math.min(1,u))*1008)/2048,1-((cabin?8:656)+Math.max(0,Math.min(1,v))*(cabin?624:352))/1024];
}
type Paint="body"|"glass"|"dark"|"metal"|"white"|"accent"|"rubber"|"red"|"green"|"tip";
const Y=new Vector3(0,1,0);

// Original, low-draw-call static rotorcraft; all pieces of the same finish
// are merged. Coordinates remain usable for the later boarding mechanics.
export function makeRotorcraft(kind:"gyro"|"helicopter",medical=false){
  const parts=new Map<Paint,BufferGeometry[]>(),dummy=new Object3D();
  function add(g:BufferGeometry,p:V,scale:V,paint:Paint,rotation:V=[0,0,0],q?:Quaternion,medicalRegion?:MedicalRegion){
    dummy.position.set(...p);dummy.scale.set(...scale);
    if(q)dummy.quaternion.copy(q);else dummy.rotation.set(...rotation);
    dummy.updateMatrix();g.applyMatrix4(dummy.matrix);
    const plain=g.index?g.toNonIndexed():g;
    if(plain!==g)g.dispose();
    if(medical&&paint==="body"){
      const positions=plain.getAttribute("position"),uvs=new Float32Array(positions.count*2);
      for(let i=0;i<positions.count;i+=3){
        const side=positions.getX(i)+positions.getX(i+1)+positions.getX(i+2)>=0?1:-1;
        for(let j=i;j<i+3;j++){
          const [u,v]=medicalRegion?medicalPaintUV(positions.getZ(j),positions.getY(j),side,medicalRegion):[.002,.002];
          uvs[j*2]=u;uvs[j*2+1]=v;
        }
      }
      plain.setAttribute("uv",new Float32BufferAttribute(uvs,2));
    }
    const list=parts.get(paint)??[];list.push(plain);parts.set(paint,list);
  }
  function ellipsoid(p:V,scale:V,paint:Paint,region?:MedicalRegion){add(new SphereGeometry(1,medical?64:24,medical?40:16),p,scale,paint,[0,0,0],undefined,region);}
  function box(p:V,size:V,paint:Paint,rot:V=[0,0,0]){add(new BoxGeometry(1,1,1),p,size,paint,rot);}
  function rod(from:V,to:V,r0:number,r1:number,paint:Paint,n=10,region?:MedicalRegion){
    const v=new Vector3(...from),b=new Vector3(...to),delta=b.clone().sub(v);
    const q=new Quaternion().setFromUnitVectors(Y,delta.clone().normalize());
    add(new CylinderGeometry(r1,r0,delta.length(),n),v.lerp(b,.5).toArray() as V,[1,1,1],paint,[0,0,0],q,region);
  }
  function rotor(y:number,z:number,radius:number,blades:number,phase:number){
    rod([0,y-.13,z],[0,y+.15,z],.12,.095,"metal");
    ellipsoid([0,y,z],[.33,.11,.33],"metal");
    for(let i=0;i<blades;i++){
      const angle=phase+i*Math.PI*2/blades,dx=Math.sin(angle),dz=Math.cos(angle);
      box([dx*(radius*.48),y,z+dz*(radius*.48)],[.22,.045,radius*.87],"dark",[0,angle,0]);
      box([dx*(radius*.93),y+.008,z+dz*(radius*.93)],[.23,.048,radius*.115],medical?"tip":"white",[0,angle,0]);
      box([dx*.57,y-.055,z+dz*.57],[.15,.07,.77],"metal",[0,angle,0]);
    }
  }
  if(kind==="helicopter"){
    ellipsoid([0,1.72,.15],[1.13,.88,2.55],"body",medical?"cabin":undefined);
    ellipsoid([0,1.22,.30],[1.02,.41,2.27],"dark");
    if(!medical)ellipsoid([0,1.92,1.29],[.99,.69,1.17],"glass");
    ellipsoid([0,2.46,-.54],[.74,.35,1.12],"body");
    rod([0,1.93,-1.78],[0,2.48,-6.28],.49,.115,"body",medical?48:16,medical?"tail":undefined);
    if(medical){
      // Shrouded tail rotor and upper stabilizer distinguish the rescue model.
      add(new TorusGeometry(.53,.135,10,40),[0,2.62,-6.22],[1,1,1],"body",[0,Math.PI/2,0]);
      box([0,3.37,-6.14],[.11,.46,.55],"body",[.28,0,0]);
    }else ellipsoid([0,2.50,-6.16],[.17,.63,.46],"body");
    box([0,2.49,-5.10],[1.55,.075,.64],"body");
    box([0,2.94,-6.02],[.075,.78,.40],"body",[.21,0,0]);
    for(const side of [-1,1]){
      if(!medical)ellipsoid([side*1.065,1.96,-.16],[.082,.46,.69],"glass");
      if(medical){
        box([side*1.045,1.17,.12],[.035,.105,2.65],"white");
        box([side*.97,1.06,.12],[.035,.055,2.30],"white");
      }else box([side*1.093,1.38,.12],[.035,.12,2.25],"white");
      box([side*1.105,1.67,.12],[.045,.05,.25],"metal");
      rod([side*.64,1.13,-.85],[side*1.04,.28,-.85],.065,.06,"metal");
      rod([side*.64,1.13,1.17],[side*1.04,.28,1.17],.065,.06,"metal");
      rod([side*1.04,.25,-1.83],[side*1.04,.25,1.89],.078,.078,"metal");
      rod([side*1.04,.25,1.89],[side*1.04,.49,2.22],.078,.052,"metal");
      ellipsoid([side*1.045,1.71,1.70],[.07,.09,.11],side<0?"red":"green");
    }
    // Windscreen divider, engine vents and rotor head.
    if(!medical)rod([0,1.47,2.40],[0,2.51,1.52],.031,.032,"dark");
    for(let i=0;i<5;i++)box([0,2.75,-.99+i*.17],[.58,.035,.072],"dark");
    rod([0,2.58,-.12],[0,3.42,-.12],.15,.10,"metal");
    rotor(3.43,-.12,5.25,4,.35);
    if(medical){
      rod([-.19,2.62,-6.22],[.19,2.62,-6.22],.07,.07,"metal");
      for(let i=0;i<7;i++){
        const p=i*Math.PI*2/7+.3;
        box([.065,2.62+Math.cos(p)*.23,-6.22+Math.sin(p)*.23],[.042,.34,.071],"dark",[p,0,0]);
      }
      ellipsoid([.17,2.62,-6.22],[.085,.12,.12],"metal");
      // Empty external rescue litter: tubular frame, mattress, safety straps,
      // and two brackets secured to the cabin. No patient or boarding yet.
      const sx=1.58;
      box([sx,.87,.0],[.65,.12,2.24],"dark");
      box([sx,.96,.0],[.54,.10,2.04],"accent");
      for(const side of [-1,1]){
        rod([sx+side*.34,.88,-1.20],[sx+side*.34,.88,1.20],.035,.035,"metal");
        rod([sx+side*.34,.88,-1.20],[sx+side*.34,1.12,-1.12],.033,.033,"metal");
        rod([sx+side*.34,.88,1.20],[sx+side*.34,1.12,1.12],.033,.033,"metal");
      }
      for(const z of [-1.10,1.10]){
        rod([sx-.34,1.12,z],[sx+.34,1.12,z],.032,.032,"metal");
        rod([.88,.85,z],[sx,.82,z],.05,.05,"metal");
      }
      for(const z of [-.55,.41])box([sx,1.025,z],[.56,.035,.13],"dark");
      box([sx,.99,-.76],[.43,.11,.34],"white");
    }else{
      rod([-.19,2.62,-6.22],[.35,2.62,-6.22],.08,.075,"metal");
      for(let i=0;i<3;i++){
        const p=i*Math.PI*2/3+.3;
        box([.31,2.62+Math.cos(p)*.36,-6.22+Math.sin(p)*.36],[.052,.77,.10],"dark",[p,0,0]);
      }
      ellipsoid([.39,2.62,-6.22],[.085,.11,.11],"metal");
    }
    ellipsoid([0,1.40,2.55],[.14,.11,.075],"white");
  }else{
    // Compact enclosed gyro: free main rotor, rear pusher propeller and
    // tricycle undercarriage distinguish it from the helicopters.
    ellipsoid([0,1.10,.35],[.77,.64,1.83],"body");
    ellipsoid([0,1.64,.76],[.69,.69,1.18],"glass");
    ellipsoid([0,.82,.78],[.73,.28,1.44],"body");
    ellipsoid([0,1.24,-1.31],[.60,.45,.57],"dark");
    rod([-.38,1.02,-1.25],[-.30,1.05,-3.65],.12,.075,"metal");
    rod([.38,1.02,-1.25],[.30,1.05,-3.65],.12,.075,"metal");
    box([0,1.12,-3.56],[1.62,.085,.48],"body");
    for(const side of [-1,1]){
      ellipsoid([side*.60,1.48,.35],[.095,.37,.63],"glass");
      box([side*.70,1.03,.44],[.04,.09,1.70],"white");
      box([side*.64,1.48,-.16],[.045,.06,.18],"metal");
      rod([side*.32,.71,-.2],[side*.83,.35,-.50],.055,.055,"metal");
      add(new CylinderGeometry(.34,.34,.21,20),[side*.83,.35,-.50],[1,1,1],"rubber",[0,0,Math.PI/2]);
      add(new CylinderGeometry(.16,.16,.225,14),[side*.83,.35,-.50],[1,1,1],"metal",[0,0,Math.PI/2]);
      box([side*.58,1.52,-3.57],[.065,.87,.49],"body",[.19,0,0]);
      rod([side*.38,1.43,-1.18],[side*.16,2.55,-.59],.055,.045,"metal");
    }
    rod([0,.74,1.49],[0,.27,1.57],.055,.055,"metal");
    add(new CylinderGeometry(.26,.26,.16,18),[0,.27,1.57],[1,1,1],"rubber",[0,0,Math.PI/2]);
    add(new CylinderGeometry(.12,.12,.175,12),[0,.27,1.57],[1,1,1],"metal",[0,0,Math.PI/2]);
    rod([0,2.15,-.62],[0,2.98,-.35],.115,.075,"metal");
    rotor(2.98,-.35,3.9,2,.72);
    rod([0,1.31,-1.67],[0,1.31,-2.02],.105,.095,"metal");
    for(let i=0;i<3;i++){
      const p=i*Math.PI*2/3+.31;
      box([Math.sin(p)*.43,1.31+Math.cos(p)*.43,-2.03],[.13,.83,.043],"dark",[0,0,-p]);
      box([Math.sin(p)*.84,1.31+Math.cos(p)*.84,-2.03],[.13,.14,.045],"white",[0,0,-p]);
    }
    ellipsoid([0,1.31,-2.09],[.14,.14,.11],"metal");
    rod([0,1.22,1.91],[0,2.29,.78],.025,.025,"dark");
    ellipsoid([0,.99,2.09],[.11,.09,.06],"white");
  }
  return [...parts].map(([paint,items])=>{
    const geometry=mergeGeometries(items,false);
    items.forEach(g=>g.dispose());
    if(!geometry)throw new Error("Rotorcraft geometry merge failed");
    geometry.computeBoundingSphere();return {paint,geometry};
  });
}

function gyroDoorSign(){
  const canvas=document.createElement("canvas");canvas.width=640;canvas.height=300;
  const ctx=canvas.getContext("2d")!;
  ctx.fillStyle="#2d2925";ctx.fillRect(0,0,640,300);ctx.strokeStyle="#f0bd56";ctx.lineWidth=13;ctx.strokeRect(12,12,616,276);
  ctx.textAlign="center";ctx.textBaseline="middle";ctx.fillStyle="#f0bd56";ctx.font="bold 73px Arial, sans-serif";ctx.fillText("ENTER AT",320,78,570);
  ctx.fillStyle="#fff2d6";ctx.font="bold 65px Arial, sans-serif";ctx.fillText("YOUR OWN",320,156,570);ctx.fillText("PERIL",320,235,570);
  const map=new CanvasTexture(canvas);map.colorSpace=SRGBColorSpace;map.anisotropy=4;return map;
}
function GyroDoor({craft,side}:{craft:GyroCraft;side:GyroDoorSide}){
  const hinge=useRef<Group>(null),opening=useRef<Mesh>(null),warning=useRef<Mesh>(null);
  const progress=useRef(0),map=useMemo(()=>{const texture=gyroDoorSign();if(side===1){texture.repeat.x=-1;texture.offset.x=1;}return texture;},[side]);
  useEffect(()=>()=>{map.dispose();setGyroDoorProgress(craft.id,0,side);},[map,craft.id,side]);
  useFrame(({camera},delta)=>{
    const mode=useGameStore.getState().mode;
    const wanted=mode==="street"&&gyroDoorWanted(craft,camera.position.x,camera.position.z,side)?1:0;
    progress.current+=(wanted-progress.current)*Math.min(1,delta*6);
    setGyroDoorProgress(craft.id,progress.current,side);
    if(hinge.current)hinge.current.rotation.y=progress.current*1.48;
    if(opening.current)opening.current.visible=progress.current>.14;
    if(warning.current)warning.current.visible=progress.current>.32;
  });
  return <group scale={[-side,1,1]}>
    <mesh ref={opening} visible={false} position={[-.765,1.53,.52]} rotation={[0,-Math.PI/2,0]} scale={[.64,.47,1]}>
      <circleGeometry args={[1,32]}/><meshBasicMaterial color="#182127"/>
      {/* The dark inset reads as an open cabin, while the hinged door
          preserves the original streamlined outer appearance. */}
    </mesh>
    <group ref={hinge} position={[-.72,1.47,1.16]}>
      <mesh position={[-.025,.02,-.65]} scale={[.103,.48,.65]}><sphereGeometry args={[1,24,16]}/><meshStandardMaterial color="#254554" roughness={.16} metalness={.15}/></mesh>
      <mesh position={[-.037,-.36,-.65]} scale={[.09,.17,.60]}><sphereGeometry args={[1,24,12]}/><meshStandardMaterial color={craft.color} roughness={.38} metalness={.22}/></mesh>
      <mesh position={[-.12,-.13,-1.02]}><boxGeometry args={[.045,.045,.14]}/><meshStandardMaterial color="#a4adb0" metalness={.55}/></mesh>
      <mesh ref={warning} visible={false} position={[-.135,-.02,-.63]} rotation={[0,-Math.PI/2,0]}><planeGeometry args={[.88,.415]}/><meshBasicMaterial map={map} toneMapped={false}/></mesh>
    </group>
  </group>;
}
function Rotorcraft({craft}:{craft:typeof westAirportAircraft[number]}){
  const occupied=useGameStore(state=>state.flightId===craft.id&&state.mode==="flight");
  const pose=getWestAirportAircraftPose(craft);
  const model=useMemo(()=>makeRotorcraft(craft.kind),[craft.kind]);
  useEffect(()=>()=>model.forEach(m=>m.geometry.dispose()),[model]);
  const palette:Record<Paint,string>={body:craft.color,glass:"#254554",dark:"#282e33",metal:"#89999e",white:"#e7e8df",accent:"#d9ae3d",rubber:"#202327",red:"#d3322d",green:"#20b65c",tip:"#f9d52a"};
  return <group name={craft.id} visible={!occupied} position={[pose.x,gyroPadAt(pose.x,pose.z)?.radius ? .10 : .052,pose.z]} rotation={[0,pose.yaw,0]}>
    {model.map(({paint,geometry})=><mesh key={paint} geometry={geometry}>
      <meshStandardMaterial color={palette[paint]} roughness={paint==="glass"?.16:paint==="body"?.38:paint==="metal"?.35:.73}
        metalness={paint==="metal"?.55:paint==="body"?.22:paint==="glass"?.15:0}/>
    </mesh>)}
    {craft.kind==="gyro"&&<><GyroDoor craft={getWestAirportAircraftPose(craft)} side={-1}/><GyroDoor craft={getWestAirportAircraftPose(craft)} side={1}/></>}
  </group>;
}
function apronTexture(){
  const canvas=document.createElement("canvas");canvas.width=2048;canvas.height=1600;
  const ctx=canvas.getContext("2d")!,w=canvas.width,h=canvas.height;
  const X=(x:number)=>(x-a.minX)/(a.maxX-a.minX)*w;
  const Z=(z:number)=>(z-a.minZ)/(a.maxZ-a.minZ)*h;
  ctx.fillStyle="#74787a";ctx.fillRect(0,0,w,h);
  let seed=7128;const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  for(let i=0;i<7000;i++){const x=random()*w,y=random()*h;ctx.fillStyle=random()<.5?"#ffffff08":"#00000009";ctx.fillRect(x,y,2+random()*12,1+random()*8);}
  // Large concrete sections, with darker thin expansion seams.
  for(let x=a.minX;x<a.maxX;x+=12)for(let z=a.minZ;z<a.maxZ;z+=12){
    ctx.fillStyle=random()<.5?"#ffffff06":"#00000005";ctx.fillRect(X(x),Z(z),X(x+12)-X(x),Z(z+12)-Z(z));
  }
  ctx.strokeStyle="#585c5e";ctx.lineWidth=2.8;ctx.beginPath();
  for(let x=a.minX+12;x<a.maxX;x+=12){ctx.moveTo(X(x),0);ctx.lineTo(X(x),h);}
  for(let z=a.minZ+12;z<a.maxZ;z+=12){ctx.moveTo(0,Z(z));ctx.lineTo(w,Z(z));}ctx.stroke();
  ctx.strokeStyle="#e9e9db";ctx.lineWidth=5;ctx.strokeRect(16,16,w-32,h-32);
  for(const craft of westAirportAircraft){
    const x=X(craft.x),z=Z(craft.z),r=craft.kind==="helicopter"?11:8;
    ctx.strokeStyle=craft.kind==="helicopter"?"#f4f2e7":"#eac449";ctx.lineWidth=5;
    ctx.beginPath();ctx.ellipse(x,z,X(a.minX+r)-X(a.minX),Z(a.minZ+r)-Z(a.minZ),0,0,Math.PI*2);ctx.stroke();
    ctx.fillStyle="#e9e9df";ctx.textAlign="center";ctx.textBaseline="middle";
    if(craft.kind==="helicopter"){ctx.font="bold 115px Arial, sans-serif";ctx.fillText("H",x,z);}
    ctx.font="bold 33px Arial, sans-serif";ctx.fillText(craft.id,x,Z(craft.z+r+2.5));
  }
  const t=new CanvasTexture(canvas);t.colorSpace=SRGBColorSpace;t.anisotropy=8;return t;
}
function rulesTexture(){
  const canvas=document.createElement("canvas");canvas.width=1200;canvas.height=640;
  const ctx=canvas.getContext("2d")!;ctx.fillStyle="#174b76";ctx.fillRect(0,0,1200,640);
  ctx.strokeStyle="#eaf1ef";ctx.lineWidth=12;ctx.strokeRect(17,17,1166,606);
  ctx.fillStyle="#f1cf52";ctx.fillRect(42,40,1116,126);
  ctx.textAlign="center";ctx.textBaseline="middle";ctx.fillStyle="#152b39";ctx.font="bold 90px Arial, sans-serif";ctx.fillText("BLUFF AIRPORT",600,105,1080);
  ctx.fillStyle="#fff";ctx.font="bold 78px Arial, sans-serif";ctx.fillText("SORRY.",600,220,1100);
  ctx.font="bold 59px Arial, sans-serif";ctx.fillText("Our airport is too small for planes.",600,312,1100);
  ctx.fillStyle="#f1cf52";ctx.font="bold 70px Arial, sans-serif";ctx.fillText("ONLY GYROCOPTERS",600,421,1100);
  ctx.fillStyle="#fff";ctx.font="bold 60px Arial, sans-serif";ctx.fillText("CAN LAND AND TAKE OFF.",600,513,1100);
  const t=new CanvasTexture(canvas);t.colorSpace=SRGBColorSpace;t.anisotropy=4;return t;
}
function turnTexture(){
  const canvas=document.createElement("canvas");canvas.width=720;canvas.height=310;
  const ctx=canvas.getContext("2d")!;ctx.fillStyle="#07508e";ctx.fillRect(0,0,720,310);
  ctx.strokeStyle="#fff";ctx.lineWidth=8;ctx.strokeRect(13,13,694,284);ctx.fillStyle="#fff";ctx.textAlign="center";ctx.textBaseline="middle";
  ctx.font="bold 85px Arial, sans-serif";ctx.fillText("AIRPORT",302,155,510);
  ctx.beginPath();ctx.moveTo(574,112);ctx.lineTo(626,112);ctx.lineTo(626,77);ctx.lineTo(694,155);ctx.lineTo(626,233);ctx.lineTo(626,198);ctx.lineTo(574,198);ctx.closePath();ctx.fill();
  const t=new CanvasTexture(canvas);t.colorSpace=SRGBColorSpace;t.anisotropy=4;return t;
}
function airportAccessTexture(){
  const canvas=document.createElement("canvas");canvas.width=512;canvas.height=2048;
  const ctx=canvas.getContext("2d")!,w=canvas.width,h=canvas.height;
  const minZ=a.maxZ-.2,maxZ=a.junctionZ+.2;
  const X=(x:number)=>(x+3.3)/6.6*w;
  const Z=(z:number)=>(z-minZ)/(maxZ-minZ)*h;
  ctx.fillStyle="#53575a";ctx.fillRect(0,0,w,h);
  // Paint is part of the asphalt texture, not another 3D surface competing
  // for the same depth pixels at long viewing distances.
  ctx.strokeStyle="#fff3d5";ctx.lineWidth=4.8;ctx.lineJoin="round";
  const edges=[[a.junctionZ-2.7,2.72],[a.junctionZ-5.1,2.10],[a.maxZ+6,2.10],[a.maxZ+.05,3.30]];
  for(const side of [-1,1]){
    ctx.beginPath();edges.forEach(([z,half],i)=>{const x=X(side*(half-.12)),y=Z(z);if(i===0)ctx.moveTo(x,y);else ctx.lineTo(x,y);});ctx.stroke();
  }
  const z0=a.junctionZ-5.1,z1=a.maxZ+4;
  ctx.fillStyle="#ffc548";
  for(let z=z0-1.2;z- .9>=z1;z-=3.4)ctx.fillRect(X(-.045),Z(z-.9),X(.045)-X(-.045),Z(z+.9)-Z(z-.9));
  ctx.fillStyle="#fff3d5";
  ctx.fillRect(X(-1.84),Z(a.junctionZ-3.05),X(1.84)-X(-1.84),Z(a.junctionZ-2.95)-Z(a.junctionZ-3.05));
  const map=new CanvasTexture(canvas);map.colorSpace=SRGBColorSpace;map.anisotropy=8;return map;
}
function AirportAccess(){
  const geometry=useMemo(()=>{
    const p:number[]=[],uv:number[]=[],indices:number[]=[];
    const minZ=a.maxZ-.2,maxZ=a.junctionZ+.2;
    const sections=[[a.junctionZ+.2,3.15],[a.junctionZ-2.5,2.75],[a.junctionZ-5.1,2.1],[a.maxZ+6,2.1],[a.maxZ+.05,3.3],[a.maxZ-.2,3.3]];
    for(let i=0;i<sections.length;i++){
      const [z,half]=sections[i];p.push(a.junctionX-half,.057,z,a.junctionX+half,.057,z);
      const v=1-(z-minZ)/(maxZ-minZ);uv.push((3.3-half)/6.6,v,(3.3+half)/6.6,v);
      if(i){const k=(i-1)*2;indices.push(k,k+1,k+2,k+1,k+3,k+2);}
    }
    const g=new BufferGeometry();g.setAttribute("position",new Float32BufferAttribute(p,3));g.setAttribute("uv",new Float32BufferAttribute(uv,2));g.setIndex(indices);g.computeVertexNormals();return g;
  },[]);
  const map=useMemo(airportAccessTexture,[]);
  useEffect(()=>()=>{geometry.dispose();map.dispose();},[geometry,map]);
  return <mesh geometry={geometry}><meshStandardMaterial map={map} roughness={.95} polygonOffset polygonOffsetFactor={-1} polygonOffsetUnits={-2}/></mesh>;
}
export default function WestAirport(){
  const maps=useMemo(()=>({apron:apronTexture(),rules:rulesTexture(),turn:turnTexture()}),[]);
  useEffect(()=>()=>Object.values(maps).forEach(t=>t.dispose()),[maps]);
  const cx=(a.minX+a.maxX)/2,cz=(a.minZ+a.maxZ)/2;
  return <group>
    <AirportAccess/>
    <group>
      <mesh position={[cx,.064,cz]} rotation={[-Math.PI/2,0,0]}><planeGeometry args={[a.maxX-a.minX,a.maxZ-a.minZ]}/><meshStandardMaterial map={maps.apron} roughness={.96} polygonOffset polygonOffsetFactor={-1}/></mesh>
      {westAirportAircraft.map(craft=><Rotorcraft key={craft.id} craft={craft}/>)}
    </group>
    <group position={[a.junctionX+8,0,a.maxZ+2.5]}>
      {[-2,2].map(x=><mesh key={x} position={[x,1.8,0]}><boxGeometry args={[.14,3.6,.14]}/><meshStandardMaterial color="#777e80"/></mesh>)}
      <mesh position={[0,2.5,0]}><boxGeometry args={[5.2,2.77,.13]}/><meshStandardMaterial color="#536067"/></mesh>
      <mesh position={[0,2.5,.088]}><planeGeometry args={[5.2,2.77]}/><meshBasicMaterial map={maps.rules} toneMapped={false}/></mesh>
    </group>
    <group position={[airportTurnSign.x,0,airportTurnSign.z]} rotation={[0,airportTurnSign.yaw,0]}>
      <mesh position={[0,1.5,0]}><boxGeometry args={[.10,3,.10]}/><meshStandardMaterial color="#788184"/></mesh>
      <mesh position={[0,2.36,.10]}><boxGeometry args={[1.85,.80,.07]}/><meshStandardMaterial color="#536067"/></mesh>
      <mesh position={[0,2.36,.15]}><planeGeometry args={[1.85,.80]}/><meshBasicMaterial map={maps.turn} toneMapped={false}/></mesh>
    </group>
  </group>;
}
