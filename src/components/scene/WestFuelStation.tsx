"use client";
import {useEffect,useMemo} from "react";
import {BufferGeometry,CanvasTexture,Float32BufferAttribute,SRGBColorSpace} from "three";
import {appendWestSurfacePolygon,type SurfacePoint} from "@/lib/westSurfacePatch";
import {FUEL_STATION_LAYOUT,westFuelPoint,westFuelSignLines,westTerrainSurface,type WestFuelStation as Station} from "@/lib/westHighway";
import FlightObstacleGroup from "./FlightObstacleGroup";

type V=[number,number,number];
function Box({p,size,color}:{p:V;size:V;color:string}){
 return <mesh position={p}><boxGeometry args={size}/><meshStandardMaterial color={color} roughness={.83}/></mesh>;
}
function boardTexture(lines:string[],green=false){
 const c=document.createElement("canvas");c.width=1024;c.height=512;const g=c.getContext("2d")!;
 g.fillStyle=green?"#18543c":"#f0c631";g.fillRect(0,0,1024,512);
 g.strokeStyle=green?"#f4f3df":"#25292a";g.lineWidth=12;g.strokeRect(25,25,974,462);
 g.textAlign="center";g.textBaseline="middle";g.fillStyle=green?"#fffdf1":"#22272a";
 lines.forEach((line,i)=>{g.font="bold "+(lines.length===1?96:lines.length===2?75: i===2?79:65)+"px Arial";g.fillText(line,512,256+(i-(lines.length-1)/2)*(lines.length===3?118:135),930);});
 const t=new CanvasTexture(c);t.colorSpace=SRGBColorSpace;return t;
}
function Board({lines,p,size,rotation=0,green=false}:{lines:string[];p:V;size:[number,number];rotation?:number;green?:boolean}){
 const t=useMemo(()=>boardTexture(lines,green),[lines.join("|"),green]);useEffect(()=>()=>t.dispose(),[t]);
 return <mesh position={p} rotation={[0,rotation,0]}><planeGeometry args={size}/><meshBasicMaterial map={t} toneMapped={false}/></mesh>;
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
export default function WestFuelStation({station:s}:{station:Station}){
 const surface=useMemo(()=>forecourt(s),[s]);useEffect(()=>()=>surface.dispose(),[surface]);
 const ground=(a:number,b:number)=>{const w=westFuelPoint(s,a,b);return westTerrainSurface(w.x,w.z)+.085;};
 const yaw=Math.atan2(-s.tz,s.tx),pumpB=FUEL_STATION_LAYOUT.pumpOffset;
 const canopyY=Math.max(...[-10,0,10].map(a=>ground(a,pumpB)))+4.5;
 const shopHeights=[-9,9].flatMap(a=>[25,32].map(b=>ground(a,b)));
 const shopY=Math.max(...shopHeights),shopBase=Math.min(...shopHeights);
 const signY=ground(0,FUEL_STATION_LAYOUT.signOffset);
 return <group>
  <mesh geometry={surface} raycast={()=>null}><meshStandardMaterial color="#555c60" roughness={1} polygonOffset polygonOffsetFactor={-2} polygonOffsetUnits={-2}/></mesh>
  <FlightObstacleGroup><group position={[s.x,0,s.z]} rotation={[0,yaw,0]}>
   {/* Branded canopy and two separate pumps, with unobstructed drive-through lanes. */}
   <Box p={[0,canopyY,pumpB]} size={[23,.48,8.2]} color={s.color}/>
   <Box p={[0,canopyY-.26,pumpB]} size={[23,.14,8.2]} color={s.accent}/>
   {[-10,10].map(a=>{const y=ground(a,pumpB);return <group key={a}><Box p={[a,(y+canopyY)/2,pumpB]} size={[.45,canopyY-y,.45]} color={s.accent}/><Box p={[a,y+.55,pumpB]} size={[.51,1.1,.51]} color={s.color}/></group>;})}
   {[-1,1].map(v=><group key={v}>
    <Board lines={[s.name]} p={[0,canopyY+.01,pumpB+v*4.115]} size={[19,.46]} rotation={v===1?0:Math.PI}/>
    <Board lines={[s.name]} p={[v*11.515,canopyY+.01,pumpB]} size={[7.4,.43]} rotation={v===1?Math.PI/2:-Math.PI/2}/>
   </group>)}
   {FUEL_STATION_LAYOUT.pumps.map(a=>{const y=ground(a,pumpB);return <group key={a} position={[a,y,pumpB]}>
     <Box p={[0,.07,0]} size={[1.0,.14,.83]} color="#e0ded4"/>
     <Box p={[0,.91,0]} size={[.86,1.68,.70]} color={s.color}/>
     <Box p={[0,.38,0]} size={[.87,.25,.715]} color={s.accent}/>
     <Box p={[0,1.30,0]} size={[.83,.42,.72]} color="#edf0e8"/>
     {[-1,1].map(v=><group key={v}>
      <Box p={[0,1.31,v*.367]} size={[.48,.22,.024]} color="#263a3f"/>
      <Board lines={["FREE FUEL"]} p={[0,.98,v*.37]} size={[.77,.27]} rotation={v===1?0:Math.PI}/>
     </group>)}
     <Box p={[.46,.95,0]} size={[.08,.74,.11]} color="#26292a"/>
    </group>;})}
   <Box p={[0,(shopY+shopBase)/2-.1,28.5]} size={[18,shopY-shopBase+.3,7]} color="#a7a399"/>
   <Box p={[0,shopY+1.7,28.5]} size={[18,3.6,7]} color="#e9dfbf"/>
   <Box p={[0,shopY+3.62,28.5]} size={[18.5,.38,7.4]} color={s.color}/>
   <Box p={[0,shopY+2.85,24.98]} size={[18,.65,.11]} color={s.accent}/>
   <Board lines={[s.name]} p={[0,shopY+2.85,24.91]} size={[14,.6]} rotation={Math.PI}/>
   <Box p={[0,shopY+1.12,24.94]} size={[1.8,2.24,.12]} color="#344b56"/>
   {[-5,5].map(a=><Box key={a} p={[a,shopY+1.65,24.94]} size={[5,1.65,.13]} color="#547583"/>)}
   <Board lines={["FUEL • SNACKS","Our fuel is faster than our service."]} p={[0,shopY+.69,24.86]} size={[1.6,.95]} rotation={Math.PI}/>
   {/* The sign lives directly opposite the forecourt. Each face uses its own direction. */}
   <Box p={[0,signY+1.25,FUEL_STATION_LAYOUT.signOffset]} size={[.30,2.5,.30]} color="#888d8d"/>
   <Box p={[0,signY+2.8,FUEL_STATION_LAYOUT.signOffset]} size={[.12,1.7,3.6]} color="#18543c"/>
   {[-1,1].map(v=><Board key={v} lines={westFuelSignLines(s,v===-s.side)} p={[v*.067,signY+2.8,FUEL_STATION_LAYOUT.signOffset]} size={[3.53,1.63]} rotation={v===1?Math.PI/2:-Math.PI/2} green/>)}
  </group></FlightObstacleGroup>
 </group>;
}
