"use client";
import { Text } from "@react-three/drei";
import HospitalAirAmbulance from "./HospitalAirAmbulance";
import type { ThreeEvent } from "@react-three/fiber";
import type { BuildingData } from "@/data/town";
import { BufferGeometry,Float32BufferAttribute,DoubleSide } from "three";
import { useMemo,useEffect } from "react";
import { northFacilityLots,hospitalEntrances,hospitalRoofPad,hospitalRampHeight } from "@/lib/northFacilities";
type V=[number,number,number];
type Handler=(event:ThreeEvent<PointerEvent>)=>void;
function Block({at,size,color,rough=.8}:{at:V;size:V;color:string;rough?:number}){
  return <mesh position={at}><boxGeometry args={size}/><meshStandardMaterial color={color} roughness={rough}/></mesh>;
}
function Sign({at,w,h,lines,bg="#243b50",ink="#f5f6f4",font=.35,depth=.075,spacing=1.35}:{at:V;w:number;h:number;lines:string[];bg?:string;ink?:string;font?:number;depth?:number;spacing?:number}){
  return <group position={at}>
    <Block at={[0,0,0]} size={[w,h,depth]} color={bg}/>
    {lines.map((line,i)=><Text key={i} position={[0,((lines.length-1)/2-i)*font*spacing,depth/2+.0085]} fontSize={font} maxWidth={w-.2} whiteSpace="nowrap" color={ink} anchorX="center" anchorY="middle" textAlign="center">{line}</Text>)}
  </group>;
}
function Window({at,w=1.65,h=1.55,side=false}:{at:V;w?:number;h?:number;side?:boolean}){
  return <group position={at} rotation={[0,side?Math.PI/2:0,0]}>
    <Block at={[0,0,0]} size={[w+.15,h+.15,.10]} color="#adb7ba"/>
    <Block at={[0,0,.066]} size={[w,h,.055]} color="#749aa9" rough={.23}/>
    <Block at={[0,0,.105]} size={[.048,h,.035]} color="#e1e5e3"/>
    <Block at={[0,-.18,.105]} size={[w,.048,.035]} color="#e1e5e3"/>
  </group>;
}
function ParkedServiceVehicle({hospital}:{hospital:boolean}){
  const l=northFacilityLots[hospital?0:1],w=l.vehicleWidth,len=l.vehicleLength;
  return <group position={[l.vehicleX,0,l.vehicleZ]}>
    <Block at={[0,.63,0]} size={[w,.68,len]} color={hospital?"#f1f1eb":"#77888f"}/>
    <Block at={[0,1.42,-.50]} size={[w,1.40,len-1.0]} color={hospital?"#f4f5f0":"#a7b2b1"}/>
    <Block at={[0,1.28,len/2-.65]} size={[w-.13,.98,1.25]} color={hospital?"#f7f7f0":"#526d78"}/>
    <Block at={[0,1.55,len/2-.015]} size={[w-.18,.56,.035]} color="#375360" rough={.25}/>
    {[-1,1].map(side=><group key={side}>
      <Block at={[side*(w/2+.012),1.10,-.35]} size={[.035,.25,len-1.28]} color={hospital?"#c94139":"#354b56"}/>
      {hospital?<Text position={[side*(w/2+.04),1.49,-.45]} rotation={[0,side*Math.PI/2,0]} fontSize={.18} color="#203c50" anchorX="center" anchorY="middle">BLUFF MEDICAL</Text>:null}
      {[-1,1].map(end=><mesh key={end} position={[side*(w/2-.12),.35,end*(len/2-.79)]} rotation={[0,0,Math.PI/2]}><cylinderGeometry args={[.34,.34,.25,18]}/><meshStandardMaterial color="#282c2c"/></mesh>)}
      <Block at={[side*(w/2-.28),.68,len/2+.02]} size={[.38,.25,.05]} color="#f9eed0"/>
      <Block at={[side*(w/2-.28),.68,-len/2-.02]} size={[.28,.24,.05]} color="#b83c36"/>
    </group>)}
    {hospital&&<><Block at={[0,2.17,.45]} size={[1.45,.13,.27]} color="#2c4353"/>{[-1,1].map(side=><Block key={side} at={[side*.48,2.27,.45]} size={[.39,.15,.26]} color={side<0?"#c63235":"#216faa"}/>)}</>}
  </group>;
}
function Parking({hospital}:{hospital:boolean}){
  const l=northFacilityLots[hospital?0:1],x=l.x,z=(l.minZ+l.maxZ)/2;
  const count=Math.floor((l.maxX-l.minX-4)/3.5);
  const xs=Array.from({length:count+1},(_,i)=>l.minX+2+i*3.5);
  return <group>
    <Block at={[x,.030,z]} size={[l.maxX-l.minX,.060,l.maxZ-l.minZ]} color="#555b5e"/>
    {[l.minZ+3.4,l.maxZ-3.4].map((row,i)=><group key={row}>
      {xs.filter(px=>Math.abs(px-x)>4.5&&(!hospital||i!==0||hospitalEntrances.every(e=>Math.abs(px-e.x)>e.halfWidth+1.4))).map(px=><Block key={px} at={[px,.071,row]} size={[.09,.012,5.6]} color="#e6e6d8"/>)}
      {hospital&&i===0
        ?xs.slice(0,-1).filter(px=>hospitalEntrances.every(e=>Math.abs(px+1.75-e.x)>e.halfWidth+1.75)).map(px=><Block key={px} at={[px+1.75,.071,row-2.8]} size={[3.5,.012,.10]} color="#e6e6d8"/>)
        :[-1,1].map(side=><Block key={side} at={[x+side*((l.maxX-l.minX)/4+2),.071,row+(i===0?-2.8:2.8)]} size={[(l.maxX-l.minX)/2-8,.012,.10]} color="#e6e6d8"/>)}
    </group>)}
    {hospital?<HospitalApproaches/>:<Block at={[x,.05,(l.doorZ+l.minZ)/2]} size={[4,.10,l.minZ-l.doorZ]} color="#b5b7b2"/>}
    <ParkedServiceVehicle hospital={hospital}/>
  </group>;
}
// Actual door thresholds match the three independent approaches. All remain
// closed until the hospital interiors are released.
function GlassDoor({x,w,h,bottom=0,double=false}:{x:number;w:number;h:number;bottom?:number;double?:boolean}){
  return <group position={[x,bottom,5.12]}>
    <Block at={[0,h/2,0]} size={[w,h,.14]} color="#c9d2d1"/>
    {(double?[-1,1]:[0]).map(side=><group key={side} position={[double?side*w/4:0,0,0]}>
      <Block at={[0,h/2,.092]} size={[double?w/2-.13:w-.15,h-.16,.06]} color="#3e626e" rough={.22}/>
      <Block at={[0,.68,.13]} size={[double?w/2-.13:w-.15,.065,.045]} color="#c6d4d5"/>
      <Block at={[double?-side*(w/4-.19):w/2-.18,h*.50,.16]} size={[.055,.38,.10]} color="#d6dfe0"/>
    </group>)}
    <Block at={[0,.045,.125]} size={[w,.09,.05]} color="#a7b1b2"/>
  </group>;
}
function HospitalApproaches(){
  const l=northFacilityLots[0],e=hospitalEntrances[2];
  const ramp=useMemo(()=>{
    const a=l.doorZ,b=l.minZ,x=e.x,w=e.halfWidth;
    const top=hospitalRampHeight(x,a),bottom=hospitalRampHeight(x,b);
    const vertices=[x-w,top,a,x+w,top,a,x-w,bottom,b,x+w,bottom,b,x-w,0,a,x+w,0,a,x-w,0,b,x+w,0,b];
    const g=new BufferGeometry();g.setAttribute("position",new Float32BufferAttribute(vertices,3));
    g.setIndex([0,2,1,1,2,3,0,4,2,2,4,6,1,3,5,3,7,5,0,1,4,1,5,4,2,6,3,3,6,7]);g.computeVertexNormals();return g;
  },[l,e]);
  useEffect(()=>()=>ramp.dispose(),[ramp]);
  const length=l.minZ-l.doorZ;
  return <>
    {hospitalEntrances.filter(e=>e.kind!=="emergency").map(e=><Block key={e.kind} at={[e.x,.05,(l.doorZ+l.minZ)/2]} size={[e.halfWidth*2,.10,length]} color="#b5b7b2"/>)}
    <mesh geometry={ramp}><meshStandardMaterial color="#c2c4bf" roughness={.96} side={DoubleSide}/></mesh>
    {[-1,1].map(side=><group key={side}>
      {Array.from({length:4},(_,i)=>{
        const z=l.doorZ+.6+i*(length-1.2)/3;
        return <Block key={i} at={[e.x+side*(e.halfWidth-.10),hospitalRampHeight(e.x,z)+.45,z]} size={[.07,.90,.07]} color="#a4aeb0"/>;
      })}
      <mesh position={[e.x+side*(e.halfWidth-.10),(.35+.06)/2+.90,(l.doorZ+l.minZ)/2]} rotation={[Math.atan2(.29,length),0,0]}>
        <boxGeometry args={[.07,.07,length]}/><meshStandardMaterial color="#a4aeb0"/>
      </mesh>
    </group>)}
  </>;
}
function HospitalRoofLanding(){
  const p=hospitalRoofPad;
  return <group position={[p.x,p.y+.015,p.z]}>
    <mesh rotation={[-Math.PI/2,0,0]}><circleGeometry args={[p.radius,64]}/><meshStandardMaterial color="#484e51" roughness={.94}/></mesh>
    <mesh position={[0,.012,0]} rotation={[-Math.PI/2,0,0]}><ringGeometry args={[p.radius-.50,p.radius-.18,64]}/><meshBasicMaterial color="#f5eddd"/></mesh>
    <mesh position={[0,.014,0]} rotation={[-Math.PI/2,0,0]}><ringGeometry args={[p.radius-.77,p.radius-.58,64]}/><meshBasicMaterial color="#b93c36"/></mesh>
    <Text position={[0,.023,0]} rotation={[-Math.PI/2,0,0]} fontSize={6.5} color="#f6f5ed" anchorX="center" anchorY="middle">H</Text>
    <Text position={[0,.023,-4.8]} rotation={[-Math.PI/2,0,0]} fontSize={.85} color="#f6f5ed" anchorX="center" anchorY="middle">EMERGENCY</Text>
    <Text position={[0,.023,4.8]} rotation={[-Math.PI/2,0,0]} fontSize={.82} color="#f6f5ed" anchorX="center" anchorY="middle">AMBULANCE ONLY</Text>
  </group>;
}
// Raised versions of the two original roof blocks. Elevator access and
// patient transport will be enabled later alongside the hospital interiors.
function HospitalRoofElevators(){
  const p=hospitalRoofPad,buildingX=northFacilityLots[0].x;
  const buildingZ=northFacilityLots[0].doorZ-9;
  return <group>
    {[
      {z:buildingZ+6.57,emergency:true,label:["EMERGENCY ELEVATOR","For the living."],color:"#a72f33"},
      {z:buildingZ-6.57,emergency:false,label:["NON-EMERGENCY","ELEVATOR","For those no longer","in a hurry."],color:"#283d50"},
    ].map(e=><group key={e.z} position={[buildingX-14.20,p.y,e.z]}>
      <Block at={[0,1.75,0]} size={[2.2,3.5,3.05]} color="#a1aaa9"/>
      <Block at={[0,3.51,0]} size={[2.28,.12,3.12]} color="#58666b"/>
      {/* Both future sliding elevator doors face the helipad, not the roof edge. */}
      <group position={[1.11,0,0]} rotation={[0,Math.PI/2,0]}>
        <Block at={[0,1.145,0]} size={[2.27,2.29,.12]} color="#d2d8d7"/>
        {[-1,1].map(side=><group key={side}>
          <Block at={[side*.52,1.14,.078]} size={[1.0,2.14,.055]} color="#60727a" rough={.42}/>
          <Block at={[side*.52,1.65,.115]} size={[.73,.60,.025]} color="#233b46" rough={.24}/>
        </group>)}
        <Block at={[0,.035,.15]} size={[2.35,.07,.36]} color="#b8c2c2"/>
        <Block at={[1.31,1.20,.08]} size={[.15,.38,.09]} color="#394b54"/>
        <Block at={[1.31,1.25,.135]} size={[.06,.07,.02]} color="#d6c475"/>
        <Sign at={[0,2.86,.10]} w={2.88} h={1.09} font={e.emergency?.21:.17} depth={.10} spacing={1.4} bg={e.color} lines={e.label}/>
      </group>
      <group position={[0,3.0,1.535]}>
        <Sign at={[0,0,.035]} w={2.08} h={.54} font={.16} bg={e.color} lines={e.emergency?["EMERGENCY","ELEVATOR"]:["NON-EMERGENCY","ELEVATOR"]}/>
      </group>
    </group>)}
  </group>;
}
function Hospital(){
  return <>
    <Block at={[0,5.15,0]} size={[16,10.3,10]} color="#d9dedb"/>
    <Block at={[0,1.35,5.035]} size={[16,2.7,.12]} color="#b8b0a6"/>
    {[3.55,6.7,9.95].map(y=><Block key={y} at={[0,y,0]} size={[16.16,.18,10.16]} color="#a1aaac"/>)}
    {[-6.15,-3.9,-1.65,1.65,3.9,6.15].flatMap(x=>[4.9,7.9].map(y=><Window key={x+":"+y} at={[x,y,5.11]}/>))}
    {/* Widen the two ground-floor window pairs to accommodate service doors. */}
    {[-7.05,-3.05,3.05,7.05].map(x=><Window key={x} at={[x,1.65,5.11]} w={1.15} h={1.45}/>)}
    {[-3.1,0,3.1].flatMap(z=>[2.0,4.9,7.9].map(y=><Window key={z+":"+y} side at={[8.06,y,z]}/>))}
    <Block at={[0,10.44,0]} size={[16.15,.28,10.15]} color="#61727b"/>
    <Sign at={[0,9.53,5.15]} w={14.7} h={.85} font={.48} lines={["BLUFF GENERAL HOSPITAL"]}/>
    <GlassDoor x={0} w={3.0} h={2.98} double/>
    <GlassDoor x={-5} w={1.6} h={2.65}/>
    <GlassDoor x={5} w={2.35} h={2.50} bottom={.28} double/>
    <Sign at={[0,1.68,5.38]} w={2.76} h={1.35} font={.19} depth={.13} spacing={1.65} bg="#f5df80" ink="#272b2c" lines={["UNDER CONSTRUCTION","Check back if you're","still living in a few","days."]}/>
    <Block at={[0,3.30,5.60]} size={[4.6,.22,1.15]} color="#3d5663"/>
    <Sign at={[0,3.48,6.21]} w={4.4} h={.42} font={.23} lines={["MAIN ENTRANCE"]}/>
    <Sign at={[5,3.10,5.15]} w={4.3} h={.54} font={.33} bg="#aa3736" lines={["EMERGENCY"]}/>
    <Sign at={[-5,3.10,5.15]} w={4.3} h={.48} font={.24} lines={["OUTPATIENT SERVICES"]}/>
  </>;
}
function Factory(){
  return <>
    <Block at={[0,3.55,0]} size={[16,7.1,10]} color="#a0aaaa"/>
    <Block at={[0,1.18,5.055]} size={[16,2.36,.13]} color="#766d63"/>
    {Array.from({length:31},(_,i)=><Block key={i} at={[-7.5+i*.5,4.65,5.06]} size={[.065,4.5,.075]} color="#778486"/>)}
    <Block at={[0,7.23,0]} size={[16.3,.26,10.3]} color="#536066"/>
    {[-5.0,3.5].map(x=><group key={x} position={[x,7.35,-1.5]}>
      <mesh position={[0,1.75,0]}><cylinderGeometry args={[.42,.53,3.5,16]}/><meshStandardMaterial color="#6a7577"/></mesh>
      <mesh position={[0,3.42,0]}><cylinderGeometry args={[.51,.51,.22,16]}/><meshStandardMaterial color="#404c50"/></mesh>
    </group>)}
    <Sign at={[0,6.30,5.18]} w={14.8} h={1.02} font={.54} bg="#243c47" lines={["BLUFF SOCK FACTORY"]}/>
    <Sign at={[0,5.32,5.16]} w={12.6} h={.53} font={.27} bg="#e4dfce" ink="#34474e" lines={["Keeping the Town on Its Feet."]}/>
    {[-4.9,4.9].map(x=><group key={x}>
      <Block at={[x,1.45,5.15]} size={[3.45,2.9,.13]} color="#596368"/>
      {Array.from({length:10},(_,i)=><Block key={i} at={[x,.16+i*.28,5.24]} size={[3.43,.055,.045]} color="#929c9e"/>)}
      <Sign at={[x,3.26,5.16]} w={3.3} h={.45} font={.23} lines={["LOADING BAY"]}/>
    </group>)}
    <Block at={[0,1.22,5.14]} size={[1.6,2.44,.12]} color="#35515b"/>
    <Sign at={[0,1.60,5.28]} w={1.48} h={1.24} font={.155} depth={.13} spacing={1.62} bg="#f2d98b" ink="#273238" lines={["COMING SOON","Minimum Wage.","Maximum Foot","Odour."]}/>
    {[-5.6,-2.8,2.8,5.6].map(x=><Window key={x} at={[x,4.20,5.12]} w={1.5} h={.75}/>)}
  </>;
}
export default function NorthFacilityBuilding({building,onPointerDown,onPointerUp}:{building:BuildingData;onPointerDown:Handler;onPointerUp:Handler}){
  const hospital=building.id==="LB-HOSPITAL-001",x=building.position[0],z=building.position[2];
  return <group>
    <group position={[x,0,z]} scale={hospital?[2,1.25,1.8]:[1.625,1.2,1.6]} onPointerDown={onPointerDown} onPointerUp={onPointerUp}>
      {hospital?<Hospital/>:<Factory/>}
    </group>
    {hospital&&<><HospitalRoofLanding/><HospitalAirAmbulance/><HospitalRoofElevators/></>}
    <Parking hospital={hospital}/>
  </group>;
}
