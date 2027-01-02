"use client";
import {useEffect,useMemo,useRef,useState} from "react";
import {useFrame} from "@react-three/fiber";
import {useGameStore} from "@/state/gameStore";
import {FUEL_SHOP_DOOR,nextFuelDoorJoke,fuelStationDoorOpen,fuelStationSignJoke} from "@/lib/fuelStationDoors";
import DoorwayMessage from "./DoorwayMessage";
import {BufferGeometry,CanvasTexture,Float32BufferAttribute,SRGBColorSpace,MathUtils,type Group} from "three";
import {appendWestSurfacePolygon,type SurfacePoint} from "@/lib/westSurfacePatch";
import {FUEL_STATION_LAYOUT,FUEL_GARAGE_LAYOUT,westFuelGarageEnabled,westFuelGarageSign,westFuelPoint,westFuelLocal,westFuelSignLines,westTerrainSurface,type WestFuelStation as Station} from "@/lib/westHighway";
import FlightObstacleGroup from "./FlightObstacleGroup";

type V=[number,number,number];
function Box({p,size,color}:{p:V;size:V;color:string}){
 return <mesh position={p}><boxGeometry args={size}/><meshStandardMaterial color={color} roughness={.83}/></mesh>;
}
// Match the canvas aspect ratio to the physical sign. A square texture on a
// very wide fascia used to flatten the letters into near-invisible streaks.
function surfaceCanvas(size:[number,number]){
 const c=document.createElement("canvas");
 const scale=Math.min(320,2048/Math.max(...size));
 c.width=Math.max(64,Math.round(size[0]*scale));c.height=Math.max(64,Math.round(size[1]*scale));
 return c;
}
function canvasTexture(c:HTMLCanvasElement){
 const t=new CanvasTexture(c);t.colorSpace=SRGBColorSpace;t.anisotropy=8;return t;
}
function boardTexture(lines:string[],size:[number,number],green=false,brand="#f0c631"){
 const c=surfaceCanvas(size),g=c.getContext("2d")!,w=c.width,h=c.height;
 const bg=green?"#18543c":brand;
 const rgb=parseInt(brand.slice(1),16),luma=((rgb>>16)*.2126+((rgb>>8)&255)*.7152+(rgb&255)*.0722);
 const fg=green||luma<125?"#fffdf1":"#172026";
 g.fillStyle=bg;g.fillRect(0,0,w,h);
 const inset=h*.065;
 g.strokeStyle=fg;g.lineWidth=Math.max(1,h*.025);g.strokeRect(inset,inset,w-2*inset,h-2*inset);
 g.textAlign="center";g.textBaseline="middle";g.fillStyle=fg;
 const row=h*.80/lines.length;
 lines.forEach((line,i)=>{
  let px=Math.floor(row*(lines.length===1?.90:.70));
  g.font="bold "+px+"px Arial";
  const measured=g.measureText(line).width;
  px=Math.max(8,Math.floor(px*Math.min(1,(w-2*inset-h*.12)/measured)));
  g.font="bold "+px+"px Arial";
  g.fillText(line,w/2,h/2+(i-(lines.length-1)/2)*row);
 });
 return canvasTexture(c);
}
function Board({lines,p,size,rotation=0,green=false,brand="#f0c631"}:{lines:string[];p:V;size:[number,number];rotation?:number;green?:boolean;brand?:string}){
 const t=useMemo(()=>boardTexture(lines,size,green,brand),[lines.join("|"),size[0],size[1],green,brand]);useEffect(()=>()=>t.dispose(),[t]);
 return <mesh position={p} rotation={[0,rotation,0]}><planeGeometry args={size}/><meshBasicMaterial map={t} toneMapped={false}/></mesh>;
}
// Lightweight painted interiors: one textured quad per window, not dozens of
// shelf meshes or additional light sources. Real walk-in interior comes later.
function shopWindowTexture(kind:number,brand:string){
 const c=document.createElement("canvas");c.width=1024;c.height=384;
 const g=c.getContext("2d")!;
 const wall=g.createLinearGradient(0,0,0,384);wall.addColorStop(0,"#cfc4a3");wall.addColorStop(.7,"#a69b80");wall.addColorStop(1,"#5e5345");
 g.fillStyle=wall;g.fillRect(0,0,1024,384);
 g.fillStyle="#e9dbb9";g.fillRect(0,0,1024,28);
 g.fillStyle="#f9efce";for(const x of [100,430,760])g.fillRect(x,12,160,15);
 g.fillStyle="#756550";g.fillRect(0,322,1024,62);
 const shelf=(x:number,y:number,w:number,seed:number)=>{
  g.fillStyle="#4b443b";g.fillRect(x,y,w,220);
  for(let r=0;r<4;r++){
   const yy=y+48+r*51;
   for(let i=0;i<Math.floor(w/25);i++){
    const v=(i*17+r*23+seed*7)%7,hh=20+(i*11+r*7)%22;
    g.fillStyle=["#ce4e35","#b9a347","#e2d8b9","#48816c","#527994","#c7824b","#b7b5a2"][v];
    g.fillRect(x+5+i*25,yy-hh,18,hh);
    g.fillStyle="#f4e6c8";g.fillRect(x+7+i*25,yy-hh+5,14,5);
   }
   g.fillStyle="#b29a77";g.fillRect(x,yy,w,6);
  }
 };
 if(kind===0){
  shelf(65,53,372,1);shelf(495,53,460,3);
  g.fillStyle="#c9cfd0";g.fillRect(25,292,974,12);
  g.fillStyle="#5d5145";g.fillRect(25,304,974,42);
 }else{
  shelf(72,55,330,4);shelf(460,55,250,6);
  g.fillStyle="#34474a";g.fillRect(740,48,206,244);
  for(let r=0;r<4;r++)for(let i=0;i<6;i++){
   g.fillStyle=["#c44d37","#42948a","#d9bc4a"][(r+i)%3];g.fillRect(753+i*28,72+r*49,17,33);
   g.fillStyle="#e4ddd0";g.fillRect(753+i*28,82+r*49,17,8);
  }
  g.fillStyle="#b2c4c4";g.fillRect(835,48,5,244);
  g.fillStyle=brand;g.fillRect(45,300,560,45);g.fillStyle="#b9aa90";g.fillRect(40,288,570,14);
  g.fillStyle="#33363b";g.fillRect(125,248,62,40);
 }
 // Subtle tinted glass and reflection, not an opaque blue panel.
 g.fillStyle="rgba(48,86,106,.13)";g.fillRect(0,0,1024,384);
 g.fillStyle="rgba(232,248,250,.12)";g.beginPath();g.moveTo(0,0);g.lineTo(240,0);g.lineTo(85,384);g.lineTo(0,384);g.fill();
 return canvasTexture(c);
}
function ShopWindow({a,y,kind,brand}:{a:number;y:number;kind:number;brand:string}){
 const t=useMemo(()=>shopWindowTexture(kind,brand),[kind,brand]);useEffect(()=>()=>t.dispose(),[t]);
 return <group>
  <Box p={[a,y,24.92]} size={[5.2,1.85,.17]} color="#28373b"/>
  <mesh position={[a,y,24.825]} rotation={[0,Math.PI,0]}><planeGeometry args={[5,1.65]}/><meshBasicMaterial map={t} toneMapped={false}/></mesh>
  <Box p={[a,y,24.80]} size={[.065,1.65,.055]} color="#28373b"/>
  <Box p={[a,y-.88,24.83]} size={[5.25,.12,.30]} color="#b6b1a5"/>
 </group>;
}
function FuelShopEntrance({station,y}:{station:Station;y:number}){
 const hinge=useRef<Group>(null),message=useRef<Group>(null),wasOpen=useRef(false);
 const [joke,setJoke]=useState<readonly string[]>([]);
 const d=FUEL_SHOP_DOOR;
 useFrame((_,dt)=>{
   const state=useGameStore.getState(),p=westFuelLocal(station,state.playerPosition[0],state.playerPosition[2]);
   const open=state.mode==="street"&&Date.now()>=state.businessEntryLockUntil&&fuelStationDoorOpen(p.a,p.b);
   if(open&&!wasOpen.current)setJoke(nextFuelDoorJoke("entrance",station.id));
   wasOpen.current=open;
   if(hinge.current)hinge.current.rotation.y=MathUtils.damp(hinge.current.rotation.y,open?-Math.PI/2:0,18,dt);
   if(message.current)message.current.visible=open&&!!hinge.current&&hinge.current.rotation.y<-1.46;
 });
 return <group position={[0,y,d.b]}>
   <mesh position={[0,d.height/2,1.72]} rotation={[0,Math.PI,0]}><planeGeometry args={[d.width,d.height]}/><meshBasicMaterial color="#10191d" toneMapped={false}/></mesh>
   <group ref={message} visible={false}>
     {/* Front-facing black portal, with text safely inset from both jambs.
         It is visual only; walking through still triggers the existing entry. */}
     <mesh position={[0,d.height/2,.12]} rotation={[0,Math.PI,0]} raycast={()=>null}><planeGeometry args={[d.width-.12,d.height]}/><meshBasicMaterial color="#080e1b" toneMapped={false}/></mesh>
     {joke.length>0&&<DoorwayMessage kind="entrance" customLines={joke} position={[0,1.40,.10]} rotation={[0,Math.PI,0]} width={1.45}/>}
   </group>
   <group ref={hinge} position={[-d.width/2,0,-.04]}>
     <Box p={[d.width/2,d.height/2,0]} size={[d.width,d.height,.1]} color="#344b56"/>
     <Box p={[d.width/2,1.32,-.061]} size={[1.55,1.60,.022]} color="#69838b"/>
     <Box p={[d.width-.22,.98,-.10]} size={[.08,.33,.08]} color="#cfd2cc"/>
     <Board lines={["FUEL • SNACKS"]} p={[d.width/2,2.04,-.085]} size={[1.48,.23]} brand={station.color} rotation={Math.PI}/>
   </group>
 </group>;
}
function forecourt(s:Station){
 const p:number[]=[],idx:number[]=[];
 const rect=(r:readonly [number,number,number,number],lift:number)=>{
  const corners=[[r[0],r[2]],[r[1],r[2]],[r[1],r[3]],[r[0],r[3]]].map(([a,b])=>{const q=westFuelPoint(s,a,b);return [q.x,q.z] as SurfacePoint;});
  appendWestSurfacePolygon(corners,lift,p,idx);
 };
 rect(FUEL_STATION_LAYOUT.pad,.075);
 FUEL_STATION_LAYOUT.driveways.forEach(r=>rect([r[0],r[1],r[2],7],.074));
 const g=new BufferGeometry();g.setAttribute("position",new Float32BufferAttribute(p,3));g.setIndex(idx);g.computeVertexNormals();return g;
}
function RecoveryGarage({station:s,detail=true}:{station:Station;detail?:boolean}){
 const layout=FUEL_GARAGE_LAYOUT,[left,right,front,back]=layout.floor;
 const [title,joke]=westFuelGarageSign(s);
 const ground=(a:number,b:number)=>{const p=westFuelPoint(s,a,b);return westTerrainSurface(p.x,p.z)+.085;};
 const floorY=Math.max(...[left,right].flatMap(a=>[front,back].map(b=>ground(a,b))));
 const baseY=Math.min(...[left,right].flatMap(a=>[front,back].map(b=>ground(a,b))))-.08;
 const center=(left+right)/2,depth=(front+back)/2,roofY=floorY+3.8;
 const surface=useMemo(()=>{
  const p:number[]=[],idx:number[]=[];
  const rect=(a:number,b:number,c:number,d:number,lift:number)=>{
   const corners=[[a,c],[b,c],[b,d],[a,d]].map(([x,z])=>{const q=westFuelPoint(s,x,z);return [q.x,q.z] as SurfacePoint;});
   appendWestSurfacePolygon(corners,lift,p,idx);
  };
  rect(left,right,front,back,.105);
  const g=new BufferGeometry();g.setAttribute("position",new Float32BufferAttribute(p,3));g.setIndex(idx);g.computeVertexNormals();return g;
 },[s,left,right,front,back]);
 useEffect(()=>()=>surface.dispose(),[surface]);
 // Distant garages keep the same roof, walls and terrain-following floor.
 // Avoid signs, equipment, collision registration and light meshes at this range.
 if(!detail)return <>
  <mesh geometry={surface} raycast={()=>null}><meshStandardMaterial color="#a6a6a0" roughness={.95} polygonOffset polygonOffsetFactor={-3} polygonOffsetUnits={-3}/></mesh>
  <group position={[s.x,0,s.z]} rotation={[0,Math.atan2(-s.tz,s.tx),0]}>
   {layout.walls.map(([a,b,c,d],i)=><Box key={i} p={[(a+b)/2,(baseY+roofY)/2,(c+d)/2]} size={[b-a,roofY-baseY,d-c]} color="#e1dbc8"/>)}
   <Box p={[center,roofY+.12,depth]} size={[right-left+.30,.28,back-front+.30]} color={s.color}/>
  </group>
 </>;
 // floor is world-space; all upright pieces use the surveyed station frame.
 return <>
  <mesh geometry={surface} raycast={()=>null}><meshStandardMaterial color="#a6a6a0" roughness={.95} polygonOffset polygonOffsetFactor={-3} polygonOffsetUnits={-3}/></mesh>
  <FlightObstacleGroup><group position={[s.x,0,s.z]} rotation={[0,Math.atan2(-s.tz,s.tx),0]}>
   {layout.walls.map(([a,b,c,d],i)=><Box key={i} p={[(a+b)/2,(baseY+roofY)/2,(c+d)/2]} size={[b-a,roofY-baseY,d-c]} color="#e1dbc8"/>)}
   <Box p={[center,roofY+.12,depth]} size={[right-left+.30,.28,back-front+.30]} color={s.color}/>
   <Box p={[center,floorY+3.47,front-.06]} size={[right-left,.70,.26]} color={s.accent}/>
   <Board lines={[title]} p={[center,floorY+3.60,front-.20]} size={[8.2,.34]} brand={s.color} rotation={Math.PI}/>
   <Board lines={[joke]} p={[center,floorY+3.27,front-.20]} size={[8.2,.25]} brand={s.color} rotation={Math.PI}/>
   {[-1,1].map(n=><Box key={n} p={[center+n*(right-left-.36)/2,floorY+1.5,front-.015]} size={[.27,3.0,.20]} color={s.color}/>)}
   <Board lines={["WILDLIFE COLLISION RECOVERY","PLEASE DRIVE CAREFULLY"]} p={[center,floorY+2.25,back-.36]} size={[5.5,.85]} brand={s.color} rotation={Math.PI}/>
   {/* All equipment lies in the shared side-wall collision footprint. */}
   <group position={[10.65,floorY,27.25]}>
    <Box p={[0,.45,0]} size={[.87,.90,2.05]} color="#b72e30"/>
    <Box p={[0,.94,0]} size={[.91,.08,2.13]} color="#363d41"/>
    {[.20,.40,.60,.80].map(y=><group key={y}>
      <Box p={[.444,y,0]} size={[.018,.014,1.92]} color="#431f23"/>
      <Box p={[.47,y+.05,0]} size={[.035,.035,.66]} color="#d3d7d8"/>
    </group>)}
    <Box p={[0,1.18,-.6]} size={[.60,.40,.58]} color="#c83d36"/>
    <Box p={[0,1.40,-.6]} size={[.23,.06,.08]} color="#272e31"/>
   </group>
   <group position={[10.65,floorY,29.55]}>
    <mesh position={[0,.40,0]} rotation={[Math.PI/2,0,0]}><cylinderGeometry args={[.35,.35,1.38,18]}/><meshStandardMaterial color="#317da7" roughness={.65}/></mesh>
    {[-.56,.56].map(z=><mesh key={z} position={[0,.40,z]}><sphereGeometry args={[.35,14,10]}/><meshStandardMaterial color="#317da7"/></mesh>)}
    <Box p={[0,.80,0]} size={[.58,.30,.62]} color="#222a2e"/>
    <Box p={[0,.13,0]} size={[.76,.18,1.45]} color="#343a3d"/>
    <mesh position={[.34,.97,.12]} rotation={[0,0,-Math.PI/2]}><cylinderGeometry args={[.10,.10,.05,16]}/><meshStandardMaterial color="#dbe1de"/></mesh>
   </group>
   <group position={[10.65,floorY,31.4]}>
    {[.18,.50,.82].map(y=><mesh key={y} position={[0,y,0]} rotation={[Math.PI/2,0,0]}><torusGeometry args={[.29,.115,10,20]}/><meshStandardMaterial color="#242729" roughness={.95}/></mesh>)}
    <Box p={[0,.12,.48]} size={[.48,.18,.43]} color="#b73526"/>
   </group>
   {[-2,2].map(a=><mesh key={a} position={[center+a,roofY-.10,depth]}><boxGeometry args={[.23,.06,3.4]}/><meshBasicMaterial color="#fff3d4"/></mesh>)}
  </group></FlightObstacleGroup>
 </>;
}
export default function WestFuelStation({station:s,detail=true}:{station:Station;detail?:boolean}){
 const surface=useMemo(()=>forecourt(s),[s]);useEffect(()=>()=>surface.dispose(),[surface]);
 const ground=(a:number,b:number)=>{const w=westFuelPoint(s,a,b);return westTerrainSurface(w.x,w.z)+.085;};
 const yaw=Math.atan2(-s.tz,s.tx),pumpB=FUEL_STATION_LAYOUT.pumpOffset;
 const canopyY=Math.max(...[-10,0,10].map(a=>ground(a,pumpB)))+4.5;
 const shopHeights=[-9,9].flatMap(a=>[25,32].map(b=>ground(a,b)));
 const shopY=Math.max(...shopHeights),shopBase=Math.min(...shopHeights);
 const signY=ground(0,FUEL_STATION_LAYOUT.signOffset);
 // The canopy, pumps, branded roof, building and apron remain recognizable
 // from both aircraft (and from the road) outside the detailed chunk radius.
 if(!detail)return <group>
  <mesh geometry={surface} raycast={()=>null}><meshStandardMaterial color="#555c60" roughness={1} polygonOffset polygonOffsetFactor={-2} polygonOffsetUnits={-2}/></mesh>
  <group position={[s.x,0,s.z]} rotation={[0,yaw,0]}>
   <Box p={[0,canopyY+.13,pumpB]} size={[23,.74,8.2]} color={s.color}/>
   <Box p={[0,canopyY-.26,pumpB]} size={[23,.14,8.2]} color={s.accent}/>
   {[-10,10].map(a=>{const y=ground(a,pumpB);return <Box key={a} p={[a,(y+canopyY)/2,pumpB]} size={[.45,canopyY-y,.45]} color={s.accent}/>;})}
   {FUEL_STATION_LAYOUT.pumps.map(a=><Box key={a} p={[a,ground(a,pumpB)+.91,pumpB]} size={[.86,1.68,.70]} color={s.color}/>)}
   <Box p={[0,(shopY+shopBase)/2-.1,28.5]} size={[18,shopY-shopBase+.3,7]} color="#a7a399"/>
   <Box p={[0,shopY+1.7,28.5]} size={[18,3.6,7]} color="#e9dfbf"/>
   <Box p={[0,shopY+3.62,28.5]} size={[18.5,.38,7.4]} color={s.color}/>
   <Box p={[0,shopY+2.85,24.98]} size={[18,.65,.11]} color={s.accent}/>
   <Box p={[0,signY+.975,FUEL_STATION_LAYOUT.signOffset]} size={[.30,1.95,.30]} color="#888d8d"/>
   <Box p={[0,signY+2.8,FUEL_STATION_LAYOUT.signOffset]} size={[.12,1.7,3.6]} color="#18543c"/>
  </group>
  {westFuelGarageEnabled(s)&&<RecoveryGarage station={s} detail={false}/>}
 </group>;
 return <group>
  <mesh geometry={surface} raycast={()=>null}><meshStandardMaterial color="#555c60" roughness={1} polygonOffset polygonOffsetFactor={-2} polygonOffsetUnits={-2}/></mesh>
  <FlightObstacleGroup><group position={[s.x,0,s.z]} rotation={[0,yaw,0]}>
   {/* Branded canopy and two separate pumps, with unobstructed drive-through lanes. */}
   <Box p={[0,canopyY+.13,pumpB]} size={[23,.74,8.2]} color={s.color}/>
   <Box p={[0,canopyY-.26,pumpB]} size={[23,.14,8.2]} color={s.accent}/>
   {[-10,10].map(a=>{const y=ground(a,pumpB);return <group key={a}><Box p={[a,(y+canopyY)/2,pumpB]} size={[.45,canopyY-y,.45]} color={s.accent}/><Box p={[a,y+.55,pumpB]} size={[.51,1.1,.51]} color={s.color}/></group>;})}
   {[-1,1].map(v=><group key={v}>
    <Board lines={[s.name]} p={[0,canopyY+.13,pumpB+v*4.13]} size={[10.5,.65]} brand={s.color} rotation={v===1?0:Math.PI}/>
    <Board lines={[s.name]} p={[v*11.53,canopyY+.13,pumpB]} size={[7.6,.65]} brand={s.color} rotation={v===1?Math.PI/2:-Math.PI/2}/>
   </group>)}
   {FUEL_STATION_LAYOUT.pumps.map(a=>{const y=ground(a,pumpB);return <group key={a} position={[a,y,pumpB]}>
     <Box p={[0,.07,0]} size={[1.0,.14,.83]} color="#e0ded4"/>
     <Box p={[0,.91,0]} size={[.86,1.68,.70]} color={s.color}/>
     <Box p={[0,.38,0]} size={[.87,.25,.715]} color={s.accent}/>
     <Box p={[0,1.30,0]} size={[.83,.42,.72]} color="#edf0e8"/>
     {[-1,1].map(v=><group key={v}>
      <Box p={[0,1.31,v*.367]} size={[.48,.22,.024]} color="#263a3f"/>
      <Board lines={["FREE FUEL"]} p={[0,.98,v*.37]} size={[.77,.27]} brand={s.color} rotation={v===1?0:Math.PI}/>
     </group>)}
     <Box p={[.46,.95,0]} size={[.08,.74,.11]} color="#26292a"/>
    </group>;})}
   <Box p={[0,(shopY+shopBase)/2-.1,28.5]} size={[18,shopY-shopBase+.3,7]} color="#a7a399"/>
   {/* Same exterior footprint and roof, with a recessed doorway instead of a solid painted door. */}
   {[-1,1].map(n=><Box key={n} p={[n*4.95,shopY+1.7,28.5]} size={[8.1,3.6,7]} color="#e9dfbf"/>)}
   <Box p={[0,shopY+1.7,29.4]} size={[1.8,3.6,5.2]} color="#e9dfbf"/>
   <Box p={[0,shopY+2.9,25.9]} size={[1.8,1.2,1.8]} color="#e9dfbf"/>
   <Box p={[0,shopY+3.62,28.5]} size={[18.5,.38,7.4]} color={s.color}/>
   <Box p={[0,shopY+2.85,24.98]} size={[18,.65,.11]} color={s.accent}/>
   <Board lines={[s.name]} p={[0,shopY+2.85,24.91]} size={[9.5,.59]} brand={s.color} rotation={Math.PI}/>
   <FuelShopEntrance station={s} y={shopY}/>
   {[-5,5].map((a,i)=><ShopWindow key={a} a={a} y={shopY+1.65} kind={i} brand={s.color}/>)}
   <Board lines={[...fuelStationSignJoke(s.id)]} p={[1.76,shopY+1.28,24.965]} size={[1.22,.64]} brand={s.color} rotation={Math.PI}/>
   {/* The sign lives directly opposite the forecourt. Each face uses its own direction. */}
   <Box p={[0,signY+.975,FUEL_STATION_LAYOUT.signOffset]} size={[.30,1.95,.30]} color="#888d8d"/>
   <Box p={[0,signY+2.8,FUEL_STATION_LAYOUT.signOffset]} size={[.12,1.7,3.6]} color="#18543c"/>
   {[-1,1].map(v=><Board key={v} lines={westFuelSignLines(s,v===-s.side)} p={[v*.075,signY+2.8,FUEL_STATION_LAYOUT.signOffset]} size={[3.53,1.63]} rotation={v===1?Math.PI/2:-Math.PI/2} green/>)}
  </group></FlightObstacleGroup>
  {westFuelGarageEnabled(s)&&<RecoveryGarage station={s}/>}
 </group>;
}
