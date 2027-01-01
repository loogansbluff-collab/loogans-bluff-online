"use client";

import { useFrame } from "@react-three/fiber";
import { memo, useEffect, useMemo, useRef } from "react";
import { CanvasTexture, FrontSide, Group, MathUtils, SRGBColorSpace } from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { carGroundHeight, carLocal, getCarPose, rentalCars, rentalLot, setRentalDoor, type RentalCar } from "@/lib/carRentals";
import { useGameStore } from "@/state/gameStore";

type Vec=[number,number,number];
function Block({size,position,color,rotation,metalness=.06,roughness=.65}:{size:Vec;position:Vec;color:string;rotation?:Vec;metalness?:number;roughness?:number}){
  return <mesh position={position} rotation={rotation}><boxGeometry args={size}/><meshStandardMaterial color={color} metalness={metalness} roughness={roughness}/></mesh>;
}
function ParkedHood({car,width,length,height,top,z}:{car:RentalCar;width:number;length:number;height:number;top:number;z:number}){
  const geometry=useMemo(()=>new RoundedBoxGeometry(width,height,length,2,Math.min(.09,height*.38)),[width,height,length]);
  useEffect(()=>()=>geometry.dispose(),[geometry]);
  const id=car.id;
  return <group>
    <mesh geometry={geometry} position={[0,top-height/2,z]}><meshStandardMaterial color={car.color} metalness={.5} roughness={.32}/></mesh>
    {/* Match the cockpit's decorative motifs while preserving the original exterior dimensions. */}
    {id==="CAR-05"&&[-1,1].map(side=><Block key={side} size={[width*.10,.006,length*.86]} position={[side*width*.13,top+.004,z]} color="#f5f1e6" roughness={.4}/>)}
    {id==="CAR-02"&&<Block size={[width*.018,.006,length*.80]} position={[0,top+.004,z]} color="#a8b0b4" metalness={.45}/>}
    {id==="CAR-01"&&[-1,1].map(side=><Block key={side} size={[width*.008,.004,length*.64]} position={[side*width*.29,top+.003,z]} color="#51452a"/>)}
    {(id==="CAR-03"||id==="CAR-04"||id==="CAR-05")&&[-1,1].map(side=><group key={side}>
      {Array.from({length:id==="CAR-03"?2:4},(_,i)=><Block key={i} size={[width*.10,.007,length*.035]} position={[side*width*.32,top+.005,z+length*(.06-i*.065)]} color="#20272b" roughness={.65}/>)}
    </group>)}
  </group>;
}
function Board({lines,position,width,height,rotation=[0,0,0],light=false}:{lines:string[];position:Vec;width:number;height:number;rotation?:Vec;light?:boolean}){
  const map=useMemo(()=>{
    const canvas=document.createElement("canvas");canvas.width=768;canvas.height=256;
    const ctx=canvas.getContext("2d")!;
    ctx.fillStyle=light?"#e4e8de":"#0c2533";ctx.fillRect(0,0,768,256);
    ctx.strokeStyle=light?"#263b40":"#e8b44c";ctx.lineWidth=12;ctx.strokeRect(8,8,752,240);
    ctx.textAlign="center";ctx.textBaseline="middle";
    lines.forEach((line,i)=>{
      const y=lines.length===1?128:lines.length===2?(i===0?83:178):55+i*71;
      ctx.fillStyle=light?"#1b3036":i===0?"#ffe18b":"#eef4f2";
      ctx.font=`bold ${lines.length===1?64:i===0?54:36}px Arial`;
      ctx.fillText(line,384,y,716);
    });
    const texture=new CanvasTexture(canvas);texture.colorSpace=SRGBColorSpace;texture.anisotropy=4;return texture;
  },[lines.join("|"),light]);
  useEffect(()=>()=>map.dispose(),[map]);
  return <mesh position={position} rotation={rotation}><planeGeometry args={[width,height]}/><meshBasicMaterial map={map} side={FrontSide} toneMapped={false}/></mesh>;
}
function RentalVehicle({car}:{car:RentalCar}){
  const root=useRef<Group>(null),door=useRef<Group>(null),doorAmount=useRef(0);
  const w=car.width,l=car.length,h=car.height;
  const suv=car.id==="CAR-03",limo=car.id==="CAR-02",sport=car.id==="CAR-04"||car.id==="CAR-05",supercar=car.id==="CAR-05";
  const wheelR=suv?.34:.28,base=suv?.34:.25;
  const hoodH=suv?.86:sport?.56:.69;
  const roofH=h-.07, cabinH=roofH-hoodH;
  const cabinL=l*(limo?.62:suv?.57:sport?.45:.50);
  const cabinZ=suv?.17:limo?.12:sport?.27:.12,cabinW=w*(sport?.74:.84);
  const frontZ=-l*.33,rearZ=l*.34,doorH=hoodH-base;
  useFrame((_,delta)=>{
    const state=useGameStore.getState(),pose=getCarPose(car);
    if(root.current){root.current.visible=state.rentalCarId!==car.id||state.mode!=="drive";root.current.position.set(pose.x,carGroundHeight(pose.x,pose.z),pose.z);root.current.rotation.y=pose.yaw;}
    const [px,,pz]=state.playerPosition,p=carLocal(pose,px,pz);
    const open=state.mode==="street"&&p.x<0&&Math.hypot(p.x+w*.48,p.z+l*.10)<2.8;
    doorAmount.current=MathUtils.damp(doorAmount.current,open?1:0,7,Math.min(delta,.1));
    if(door.current)door.current.rotation.y=-doorAmount.current*1.15;
    setRentalDoor(car.id,doorAmount.current);
  });
  return <group ref={root} position={[car.x,.065,car.z]} rotation={[0,car.yaw,0]}>
    <Block size={[w*.97,.27,l*.98]} position={[0,base+.11,0]} color={car.color} metalness={.42} roughness={.32}/>
    <ParkedHood car={car} width={w*.94} height={hoodH-base-.15} length={l*.32} top={hoodH} z={frontZ}/>
    <Block size={[w*.94,hoodH-base-.15,l*.31]} position={[0,(hoodH+base+.15)/2,rearZ]} color={car.color} metalness={.5} roughness={.3}/>
    <Block size={[w*.86,.12,l*.44]} position={[0,base+.19,0]} color="#22292d"/>
    <Block size={[w*.08,doorH*.8,l*.32]} position={[w*.46,(hoodH+base)/2,0]} color={car.color} metalness={.4}/>
    <Block size={[cabinW,.075,cabinL*.74]} position={[0,roofH,cabinZ]} color={car.color} metalness={.48} roughness={.3}/>
    <Block size={[cabinW*.94,cabinH*.92,.07]} position={[0,hoodH+cabinH*.46,cabinZ-cabinL*.43]} rotation={[-(sport?.49:.26),0,0]} color="#293b47" metalness={.41} roughness={.25}/>
    <Block size={[cabinW*.94,cabinH*.9,.07]} position={[0,hoodH+cabinH*.46,cabinZ+cabinL*.43]} rotation={[sport?.45:.19,0,0]} color="#263b46" metalness={.41} roughness={.26}/>
    {[-1,1].map(side=><group key={side}>
      <Block size={[.045,cabinH*.88,cabinL*.36]} position={[side*cabinW*.49,hoodH+cabinH*.47,cabinZ+cabinL*.18]} color="#233944" metalness={.38} roughness={.24}/>
      {side===1&&<Block size={[.045,cabinH*.88,cabinL*.35]} position={[side*cabinW*.49,hoodH+cabinH*.47,cabinZ-cabinL*.18]} color="#304854" metalness={.4} roughness={.24}/>}
      {[-.38,0,.38].map((r,i)=><Block key={i} size={[.07,cabinH,.055]} position={[side*cabinW*.49,hoodH+cabinH/2,cabinZ+cabinL*r]} color={car.color}/>)}
      <Block size={[.16,.095,.19]} position={[side*(w*.52),hoodH+.085,-l*.20]} color={car.color}/>
      <Block size={[w*.28,.10,.065]} position={[side*w*.29,hoodH-.08,-l*.494]} color="#f7ecc1"/>
      <Block size={[w*.25,.12,.065]} position={[side*w*.30,hoodH-.09,l*.494]} color="#bf2231"/>
      {[-l*.31,l*.31].map((z,i)=><group key={i} position={[side*w*.475,wheelR,z]} rotation={[0,0,Math.PI/2]}>
        <mesh><cylinderGeometry args={[wheelR,wheelR,.24,14]}/><meshStandardMaterial color="#171a1b" roughness={.98}/></mesh>
        <mesh position={[0,-side*.132,0]}><cylinderGeometry args={[wheelR*.59,wheelR*.59,.025,10]}/><meshStandardMaterial color={sport?"#9ca7ae":"#c4c9cb"} metalness={.7} roughness={.35}/></mesh>
      </group>)}
    </group>)}
    <group ref={door} position={[-w*.47,0,-l*.25]}>
      <Block size={[.10,doorH*.95,l*.32]} position={[0,(hoodH+base)/2,l*.16]} color={car.color} metalness={.43}/>
      <Block size={[.045,cabinH*.87,l*.26]} position={[w*.05,hoodH+cabinH*.47,l*.17]} color="#304854" metalness={.4} roughness={.25}/>
      <Block size={[.035,.04,.16]} position={[-.06,hoodH-.09,l*.26]} color="#cfd4d5"/>
    </group>
    <Block size={[w*.54,.105,.075]} position={[0,base+.27,-l*.495]} color="#202326"/>
    <Block size={[w*.84,.09,.08]} position={[0,base+.16,l*.494]} color="#202326"/>
    {supercar&&<><Block size={[w*.94,.08,.27]} position={[0,hoodH+.22,l*.39]} color="#22282c" metalness={.4}/>{[-1,1].map(s=><Block key={s} size={[.075,.25,.08]} position={[s*w*.28,hoodH+.10,l*.39]} color="#20252a"/>)}</>}
    {suv&&[-1,1].map(s=><Block key={s} size={[.045,.075,l*.42]} position={[s*cabinW*.37,h+.035,cabinZ]} color="#293338"/>)}
    {limo&&<Block size={[.22,.045,.35]} position={[0,h+.02,.36]} color="#929fab" metalness={.5}/>}
  </group>;
}
export default memo(function RentalCarLot(){
  const a=rentalLot;
  return <group>
    <Block size={[a.maxX-a.minX,.055,a.maxZ-a.minZ]} position={[(a.maxX+a.minX)/2,.035,(a.maxZ+a.minZ)/2]} color="#393f43"/>
    <Block size={[a.minX-38.0,.045,4.2]} position={[(38+a.minX)/2,.0275,a.entranceZ]} color="#393f43"/>
    <Block size={[12,.11,4.1]} position={[a.officeX,.095,a.officeZ]} color="#989e96"/>
    <Block size={[12,2.75,3.7]} position={[a.officeX,1.47,a.officeZ]} color="#b0b7b6"/>
    <Block size={[12.45,.23,4.10]} position={[a.officeX,2.92,a.officeZ]} color="#183845"/>
    <Block size={[4.3,.95,.055]} position={[a.officeX-3.4,1.45,a.officeZ+1.88]} color="#345465" roughness={.22}/>
    <Block size={[4.3,.95,.055]} position={[a.officeX+3.4,1.45,a.officeZ+1.88]} color="#345465" roughness={.22}/>
    <Block size={[1.28,2.05,.09]} position={[a.officeX,1.10,a.officeZ+1.88]} color="#263f50"/>
    <Board lines={["BLUFF CAR RENTALS","Drive it like you stole it."]} position={[a.officeX,2.7,a.officeZ+2.08]} width={10.8} height={.72}/>
    <Block size={[.16,2.3,.16]} position={[45.4,1.15,43.7]} color="#777e7d"/>
    <Block size={[.16,2.3,.16]} position={[51.4,1.15,43.7]} color="#777e7d"/>
    <Block size={[6.3,1.58,.08]} position={[48.4,2.32,43.7]} color="#0c2533"/>
    <Board lines={["BLUFF CAR RENTALS","FREE DEMO RENTALS","We know where you live."]} position={[48.4,2.32,43.75]} width={6.3} height={1.58}/>
    <Board lines={["BLUFF CAR RENTALS","FREE DEMO RENTALS","We know where you live."]} position={[48.4,2.32,43.65]} rotation={[0,Math.PI,0]} width={6.3} height={1.58}/>
    {rentalCars.map((car,i)=><group key={car.id}>
      {[-1,1].map(side=><Block key={side} size={[.085,.012,6.0]} position={[car.x+side*2.08,.07,car.z]} color="#d6d7cb"/>)}
      <Block size={[4.2,.012,.085]} position={[car.x,.07,car.z-3]} color="#d6d7cb"/>
      <Board lines={[`${i+1}. ${car.name.toUpperCase()}`,`${Math.round(car.maxSpeed*3.6)} km/h • DEMO FREE`]} position={[car.x,.088,32.0]} rotation={[-Math.PI/2,0,0]} width={3.75} height={1.15} light/>
      <RentalVehicle car={car}/>
    </group>)}
    {[[43,54.4],[57.6,69]].map(([lo,hi])=><Block key={lo} size={[hi-lo,.13,.20]} position={[(lo+hi)/2,.11,44.45]} color="#a7aaa4"/>)}
    <Block size={[.2,.13,24.5]} position={[68.9,.11,32.25]} color="#a7aaa4"/>
    <Block size={[.2,.13,16.85]} position={[43.1,.11,28.425]} color="#a7aaa4"/>
    <Block size={[.2,.13,3.35]} position={[43.1,.11,42.825]} color="#a7aaa4"/>
    <Block size={[26,.13,.2]} position={[56,.11,20.1]} color="#a7aaa4"/>
    {[-1,1].map(s=><Block key={s} size={[4.95,.012,.08]} position={[40.5,.06,39+s*1.98]} color="#ece9da"/>)}
  </group>;
});
