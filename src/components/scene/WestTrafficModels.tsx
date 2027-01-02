"use client";
import {CanvasTexture,MeshBasicMaterial} from "three";
import {TRAFFIC_FLEET,type TrafficKind} from "@/lib/trafficFleet";
type Vec=[number,number,number];
export type FleetLights={red:MeshBasicMaterial;blue:MeshBasicMaterial;green:MeshBasicMaterial;white:MeshBasicMaterial};
export function Part({at,size,color,rotation}:{at:Vec;size:Vec;color:string;rotation?:Vec}){
 return <mesh position={at} rotation={rotation}><boxGeometry args={size}/><meshStandardMaterial color={color} roughness={.55}/></mesh>;
}
function Label({map,side,at,w,h}:{map:CanvasTexture;side:number;at:Vec;w:number;h:number}){
 return <mesh position={at} rotation={[0,side*Math.PI/2,0]}><planeGeometry args={[w,h]}/><meshBasicMaterial map={map} toneMapped={false}/></mesh>;
}
function Beacon({at,left,right}:{at:Vec;left:MeshBasicMaterial;right:MeshBasicMaterial}){
 return <group position={at}><Part at={[0,0,0]} size={[1.0,.08,.23]} color="#242c35"/>
 <mesh position={[-.245,.105,0]} material={left}><boxGeometry args={[.46,.13,.22]}/></mesh>
 <mesh position={[.245,.105,0]} material={right}><boxGeometry args={[.46,.13,.22]}/></mesh></group>;
}
function Wheels({w,l,r,axles=2}:{w:number;l:number;r:number;axles?:number}){
 const positions=axles===3?[-l*.31,l*.22,l*.36]:[-l*.30,l*.30];
 return <>{[-1,1].flatMap(side=>positions.map(z=><group key={side+":"+z} position={[side*(w/2-.115),r,z]} rotation={[0,0,Math.PI/2]}>
 <mesh><cylinderGeometry args={[r,r,.22,12]}/><meshStandardMaterial color="#17191a"/></mesh>
 <mesh position={[0,-side*.12,0]}><cylinderGeometry args={[r*.57,r*.57,.025,10]}/><meshStandardMaterial color="#a3acb3"/></mesh>
 </group>))}</>;
}
function Lamps({w,l,y=.61,headlight}:{w:number;l:number;y?:number;headlight:MeshBasicMaterial}){
 return <>{[-1,1].map(s=><group key={s}>
 <mesh position={[s*w*.32,y,-l/2-.009]} material={headlight}><boxGeometry args={[w*.23,.15,.025]}/></mesh>
 <Part at={[s*w*.32,y,l/2+.009]} size={[w*.20,.14,.025]} color="#ad2630"/>
 </group>)}<Part at={[0,y-.10,-l/2-.014]} size={[w*.45,.18,.035]} color="#182026"/></>;
}
// Preserve the police cruiser that was already visually approved.
function ApprovedCruiser({lights,label,headlight}:{lights:FleetLights;label?:CanvasTexture;headlight:MeshBasicMaterial}){
 const w=TRAFFIC_FLEET.police.width,l=TRAFFIC_FLEET.police.length;
 return <group>
  <Part at={[0,.47,0]} size={[w,.45,l]} color="#18232b"/>
  <Part at={[0,.73,-1.28]} size={[w*.96,.20,1.27]} color="#19252d"/>
  <Part at={[0,.73,1.36]} size={[w*.96,.19,1.15]} color="#19252d"/>
  <Part at={[0,.88,.05]} size={[w*.88,.49,1.88]} color="#344d60"/>
  <Part at={[0,1.15,.08]} size={[w*.83,.09,1.52]} color="#19252d"/>
  {[-1,1].map(side=><group key={side}>
   <Part at={[side*(w/2+.003),.66,.02]} size={[.025,.36,1.83]} color="#f4f1e9"/>
   {label&&<Label map={label} side={side} at={[side*(w/2+.018),.66,.02]} w={1.72} h={.32}/>}
   <Part at={[side*(w*.438),.97,.06]} size={[.06,.34,.075]} color="#19252d"/>
   <mesh position={[side*.55,.57,-l/2-.009]} material={headlight}><boxGeometry args={[.43,.15,.025]}/></mesh>
   <Part at={[side*.55,.58,l/2+.009]} size={[.35,.14,.025]} color="#ad2630"/>
   {[-1.19,1.19].map(z=><group key={z} position={[side*(w/2-.12),.29,z]} rotation={[0,0,Math.PI/2]}>
    <mesh><cylinderGeometry args={[.29,.29,.22,12]}/><meshStandardMaterial color="#17191a"/></mesh>
    <mesh position={[0,side===1?-.12:.12,0]}><cylinderGeometry args={[.17,.17,.025,10]}/><meshStandardMaterial color="#a3acb3"/></mesh>
   </group>)}
  </group>)}
  <Part at={[0,.46,-l/2-.01]} size={[.72,.20,.035]} color="#11191d"/>
  <Beacon at={[0,1.23,.04]} left={lights.red} right={lights.blue}/>
 </group>;
}
// Low-poly, original bodywork at actual game scale. Negative Z is forward.
export default function TrafficModel({kind,color,lights,label,headlight}:{kind:TrafficKind;color:string;lights:FleetLights;label?:CanvasTexture;headlight:MeshBasicMaterial}){
 if(kind==="police")return <ApprovedCruiser lights={lights} label={label} headlight={headlight}/>;
 const spec=TRAFFIC_FLEET[kind],w=spec.width,l=spec.length,h=spec.height;
 const sedan=kind==="sedan",suv=kind==="suv",pickup=kind==="farmer",tow=kind==="tow";
 const bus=kind==="bus",ambulance=kind==="ambulance",delivery=kind==="delivery",logging=kind==="logging",livestock=kind==="livestock";
 const truck=logging||livestock||tow,car=sedan||suv||pickup;
 const r=truck||bus?.36:suv||pickup?.32:.29;
 const bodyY=truck||bus?.63:.47,cabZ=truck?-l*.32:pickup?-l*.15:ambulance||delivery?-l*.27:0;
 const cabL=truck?l*.29:pickup?l*.45:ambulance||delivery?l*.36:suv?l*.63:l*.48;
 const cabTop=truck?h*.82:pickup||suv?h*.93:ambulance||delivery?h*.89:1.15;
 const hood=.73+(suv||pickup?.14:truck?.25:0);
 return <group>
  <Part at={[0,bodyY,0]} size={[w,.45,l]} color={color}/>
  <Wheels w={w} l={l} r={r} axles={logging||livestock||bus?3:2}/>
  <Lamps w={w} l={l} y={bodyY+.12} headlight={headlight}/>
  {car||truck||ambulance||delivery?<group>
   <Part at={[0,hood-.10,-l*.36]} size={[w*.96,.20,l*.25]} color={color}/>
   <Part at={[0,(hood+cabTop)/2,cabZ]} size={[w*.88,Math.max(.27,cabTop-hood),cabL]} color="#344b58"/>
   <Part at={[0,cabTop+.015,cabZ]} size={[w*.90,.09,cabL]} color={color}/>
   {[-1,1].map(s=><group key={s}>
    <Part at={[s*w*.442,(hood+cabTop)/2,cabZ]} size={[.055,Math.max(.23,cabTop-hood),.075]} color={color}/>
    <Part at={[s*(w*.47),hood-.08,cabZ]} size={[.06,.19,cabL*.92]} color={color}/>
   </group>)}
  </group>:null}
  {sedan&&<Part at={[0,.64,l*.35]} size={[w*.96,.20,l*.29]} color={color}/>}
  {suv&&<><Part at={[0,.72,l*.32]} size={[w*.92,.56,l*.34]} color={color}/><Part at={[0,1.29,l*.39]} size={[w*.79,.27,.04]} color="#354d58"/>{[-1,1].map(s=><Part key={s} at={[s*w*.30,cabTop+.10,.05]} size={[.05,.075,l*.49]} color="#282f35"/>)}</>}
  {pickup&&<group>
   {[-1,1].map(s=><Part key={s} at={[s*(w*.45),.78,l*.26]} size={[.12,.37,l*.43]} color={color}/>)}
   <Part at={[0,.78,l*.48]} size={[w,.36,.11]} color={color}/>
   {[.10,.29].map((z,i)=><group key={i} position={[0,1.08,l*z]} rotation={[0,0,Math.PI/2]}>
    <mesh><cylinderGeometry args={[.34,.34,w*.73,12]}/><meshStandardMaterial color="#cda447" roughness={1}/></mesh>
    <mesh position={[0,w*.32,0]} rotation={[Math.PI/2,0,0]}><torusGeometry args={[.22,.018,5,16]}/><meshStandardMaterial color="#8a6c31"/></mesh>
   </group>)}
  </group>}
  {(ambulance||delivery)&&<group>
   <Part at={[0,(h+.70)/2,l*.18]} size={[w*.99,h-.70,l*.60]} color={color}/>
   <Part at={[0,h+.015,l*.18]} size={[w*.98,.055,l*.61]} color={ambulance?"#e6e8e1":"#d8d6cd"}/>
   <Part at={[0,1.4,l*.485]} size={[w*.015,h*.47,.025]} color="#70787b"/>
   {[-1,1].map(s=><group key={s}>
    <Part at={[s*w*.501,1.06,l*.18]} size={[.012,.14,l*.56]} color={ambulance?"#ca303c":"#287b70"}/>
    {label&&<Label map={label} side={s} at={[s*w*.507,1.49,l*.18]} w={l*.52} h={.58}/>}
   </group>)}
   {ambulance&&<><Beacon at={[0,h+.06,-l*.045]} left={lights.red} right={lights.white}/><Beacon at={[0,h+.06,l*.39]} left={lights.white} right={lights.red}/></>}
  </group>}
  {tow&&<group>
   <Part at={[0,.82,l*.19]} size={[w*.97,.17,l*.55]} color="#434a4d"/>
   <Part at={[0,1.0,l*.04]} size={[w*.48,.37,.54]} color="#e9bc47"/>
   <Part at={[0,1.49,l*.17]} size={[.18,.21,1.55]} rotation={[.45,0,0]} color="#d9a326"/>
   <Part at={[0,1.28,l*.35]} size={[.065,.64,.065]} color="#222b2f"/>
   <Part at={[0,1.03,l*.38]} size={[.27,.11,.12]} color="#333a3d"/>
   <Beacon at={[0,cabTop+.09,cabZ]} left={lights.blue} right={lights.green}/>
  </group>}
  {bus&&<group>
   <Part at={[0,(h+.65)/2,0]} size={[w*.99,h-.65,l*.99]} color={color}/>
   <Part at={[0,h-.10,0]} size={[w*.98,.11,l*.98]} color="#f1e6cc"/>
   <Part at={[0,1.75,-l*.496]} size={[w*.82,.70,.035]} color="#314553"/>
   <Part at={[0,2.23,-l*.496]} size={[w*.72,.18,.045]} color="#17252d"/>
   {[-1,1].map(s=><group key={s}>
    {Array.from({length:7},(_,i)=><Part key={i} at={[s*w*.499,1.69,-l*.39+i*l*.129]} size={[.018,.64,l*.104]} color="#344f60"/>)}
    <Part at={[s*w*.502,1.21,0]} size={[.015,.13,l*.94]} color="#2e6a7b"/>
    {label&&<Label map={label} side={s} at={[s*w*.504,1.00,0]} w={l*.52} h={.32}/>}
   </group>)}
  </group>}
  {logging&&<group>
   <Part at={[0,.86,l*.17]} size={[w*.98,.17,l*.61]} color="#46494a"/>
   {[-1,1].map(s=>[-.06,.26,.44].map(z=><Part key={s+":"+z} at={[s*w*.46,1.53,l*z]} size={[.10,1.37,.12]} color="#52595a"/>))}
   {[[-.49,1.15],[0,1.15],[.49,1.15],[-.25,1.58],[.25,1.58],[0,2.0]].map(([x,y],i)=><group key={i} position={[x,y,l*.18]} rotation={[Math.PI/2,0,0]}>
    <mesh><cylinderGeometry args={[.235,.235,l*.56,10]}/><meshStandardMaterial color={i%2?"#704a2d":"#82603b"} roughness={1}/></mesh>
    {[-1,1].map(s=><mesh key={s} position={[0,s*l*.281,0]}><cylinderGeometry args={[.207,.207,.018,10]}/><meshStandardMaterial color="#b89260"/></mesh>)}
   </group>)}
   {[-.05,.33].map(z=><Part key={z} at={[0,2.22,l*z]} size={[w*.82,.04,.09]} color="#33383a"/>)}
  </group>}
  {livestock&&<group>
   <Part at={[0,(h+.83)/2,l*.17]} size={[w*.98,h-.83,l*.60]} color="#aeb1a7"/>
   <Part at={[0,h+.01,l*.17]} size={[w*.98,.08,l*.61]} color="#d4d5c9"/>
   {[-1,1].map(s=><group key={s}>{[1.24,1.66,2.08].flatMap(y=>Array.from({length:7},(_,i)=><Part key={y+":"+i} at={[s*w*.495,y,l*(-.08+i*.077)]} size={[.02,.17,l*.056]} color="#414c49"/>))}
    {label&&<Label map={label} side={s} at={[s*w*.502,.98,l*.18]} w={l*.49} h={.22}/>}
   </group>)}
  </group>}
 </group>;
}
