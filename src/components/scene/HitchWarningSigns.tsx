"use client";
import {memo,useEffect,useMemo,useRef,useState} from "react";
import {useFrame} from "@react-three/fiber";
import {CanvasTexture,SRGBColorSpace} from "three";
import {nearbyHitchWarnings,type HitchWarningSign} from "@/lib/westHighwayPeople";
import {westTerrainSurface} from "@/lib/westHighway";
import {useGameStore} from "@/state/gameStore";

function warningTexture(){
 const c=document.createElement("canvas");c.width=896;c.height=640;
 const g=c.getContext("2d")!;
 g.fillStyle="#ff851c";g.fillRect(0,0,c.width,c.height);
 g.strokeStyle="#141414";g.lineWidth=14;g.strokeRect(24,24,848,592);
 g.fillStyle="#141414";g.textAlign="center";g.textBaseline="middle";
 const lines=[["WARNING",100],["HITCHHIKING IS ILLEGAL",54],["PICKING UP HITCHHIKERS",51],["IS ALSO ILLEGAL",61],["KEEP DRIVING",54]] as const;
 for(let i=0;i<lines.length;i++){const [line,px]=lines[i];g.font="900 "+px+"px Arial";g.fillText(line,448,[105,248,345,419,543][i],810);}
 g.fillRect(65,173,766,8);
 const texture=new CanvasTexture(c);texture.colorSpace=SRGBColorSpace;texture.anisotropy=8;return texture;
}
export default memo(function HitchWarningSigns(){
 const map=useMemo(warningTexture,[]),bucket=useRef<number|null>(null),[signs,setSigns]=useState<HitchWarningSign[]>([]);
 useEffect(()=>()=>map.dispose(),[map]);
 useFrame(()=>{
  const s=useGameStore.getState(),x=s.playerPosition[0];
  const next=s.mode==="drive"||s.mode==="street"?Math.floor(x/160):null;
  if(next===bucket.current)return;bucket.current=next;
  setSigns(next===null?[]:nearbyHitchWarnings((next+.5)*160,520));
 });
 return <>{signs.map(s=><group key={s.id} position={[s.x,westTerrainSurface(s.x,s.z),s.z]} rotation={[0,s.yaw,0]}>
  {[-.91,.91].map(x=><mesh key={x} position={[x,.9,-.10]}><boxGeometry args={[.13,1.8,.13]}/><meshStandardMaterial color="#747a7d"/></mesh>)}
  <mesh position={[0,2.36,0]}><boxGeometry args={[3.0,2.14,.12]}/><meshStandardMaterial color="#535a5d"/></mesh>
  <mesh position={[0,2.36,.064]}><planeGeometry args={[2.96,2.10]}/><meshBasicMaterial map={map} toneMapped={false}/></mesh>
 </group>)}</>;
});
