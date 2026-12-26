"use client";

import { facilitySceneryClear,hospitalJunction,nearFacilityRoad } from "@/lib/northFacilities";
import { EDGE_INSET } from "@/lib/streetDimensions";
import { useEffect, useMemo } from "react";
import TreeScenery, {type TreePlacement} from "./TreeScenery";
import WestAirport from "./WestAirport";
import AirportFootpath from "./AirportFootpath";
import BullHighwaySign from "./BullHighwaySign";
import BullEncounter from "./BullEncounter";
import { nearAirportFootpath, airportPathCrossings } from "@/lib/airportFootpath";
import {
  BufferGeometry,
  CanvasTexture,
  Float32BufferAttribute,
  SRGBColorSpace,
  Vector3,
} from "three";
import {
  COUNTRY_WEST_ROAD_SAMPLE_COUNT,
  COUNTRY_WEST_ROAD_WIDTH,
  countryWestRoadLength,
  countryWestRoadPose,
  nearCountryWestRoad,
  nearWestAirport,
  WEST_AIRPORT_JUNCTION_DISTANCE,
  airportTurnSign,
  bullSignPoses,
  hospitalTurnSign,
  westHighwayClosurePose,
  riverSamples,
  WEST_EXIT_Z,
  WEST_FAR_TRAIL_END_X,
  WEST_BRIDGE_EAST_X,
  WEST_FAR_TRAIL_WIDTH,
  WEST_GROUND_MIN_X,
  WEST_RIVER_BANK_WIDTH,
} from "@/lib/westWorld";

type TreeSpec = {
  x: number;
  z: number;
  scaleX: number;
  scaleY: number;
  rotation: number;
};

const ROAD_CLEARANCE = COUNTRY_WEST_ROAD_WIDTH / 2 + 2.75;
const FAR_TRAIL_CLEARANCE = WEST_FAR_TRAIL_WIDTH / 2 + 2.75;
const RIVER_TREE_CLEARANCE = 2.25;
const FOREST_MIN_X = -555;
const FOREST_MAX_X = -88;
const FOREST_MIN_Z = -195;
const FOREST_MAX_Z = 195;
const FOREST_STEP_X = 6.15;
const FOREST_STEP_Z = 6.05;

function seededRandom(seed: number) {
  let value = seed >>> 0;
  return () => {
    value = (value * 1664525 + 1013904223) >>> 0;
    return value / 4294967296;
  };
}

function distanceToFarTrail(x: number, z: number) {
  const closestX = Math.max(WEST_FAR_TRAIL_END_X, Math.min(WEST_BRIDGE_EAST_X, x));
  return Math.hypot(x - closestX, z - WEST_EXIT_Z);
}

function isSafelyWestOfRiver(x: number, z: number) {
  // Only the original south reach borders this forest.
  let point = riverSamples[riverSamples.length - 1];
  for (let i = riverSamples.length - 2; i >= 0; i--) {
    const next = riverSamples[i];
    if (Math.abs(next.z - z) > Math.abs(point.z - z)) break;
    point = next;
  }
  return x <= point.x - point.radius - WEST_RIVER_BANK_WIDTH - RIVER_TREE_CLEARANCE;
}

function makeTreeSpecs() {
  const random = seededRandom(0x10_0a_6a_6e);
  const trees: TreeSpec[] = [];
  let rowIndex = 0;

  for (let baseZ = FOREST_MIN_Z; baseZ <= FOREST_MAX_Z; baseZ += FOREST_STEP_Z) {
    const rowOffset = rowIndex % 2 === 0 ? 0 : FOREST_STEP_X * 0.5;

    for (let baseX = FOREST_MIN_X + rowOffset; baseX <= FOREST_MAX_X; baseX += FOREST_STEP_X) {
      if (random() < 0.08) continue;

      const x = baseX + (random() - 0.5) * 3.1;
      const z = baseZ + (random() - 0.5) * 3.0;

      if (facilitySceneryClear(x,z,3.5)||!isSafelyWestOfRiver(x, z)) continue;
      if (distanceToFarTrail(x, z) < FAR_TRAIL_CLEARANCE || nearAirportFootpath(x,z,2.75)) continue;
      if (nearCountryWestRoad(x,z,ROAD_CLEARANCE-COUNTRY_WEST_ROAD_WIDTH/2)||nearWestAirport(x,z,4.3)) continue;
      // Preserve dense original woodland, with a thinner background beyond
      // the old boundary. Keep the new highway corridor richly forested.
      if(x<WEST_GROUND_MIN_X && !nearCountryWestRoad(x,z,31) && !nearFacilityRoad(x,z,26) && random()<.84)continue;
      if(highwaySigns.some(sign=>Math.hypot(x-sign.x,z-sign.z)<4.0)||Math.hypot(x-airportTurnSign.x,z-airportTurnSign.z)<5.0||Math.hypot(x-hospitalTurnSign.x,z-hospitalTurnSign.z)<5.0)continue;

      const scaleX = 0.7 + random() * 0.62;
      const scaleY = 0.75 + random() * 0.78;
      trees.push({
        x,
        z,
        scaleX,
        scaleY,
        rotation: random() * Math.PI * 2,
      });
    }

    rowIndex += 1;
  }

  const extensionRandom=seededRandom(0x1b227af5);
  for(let z=-201;z>=-218;z-=6.05)for(let x=-246;x<=-195;x+=6.15){
    const px=x+(extensionRandom()-.5)*2.6,pz=z+(extensionRandom()-.5)*2.6;
    if(!nearFacilityRoad(px,pz,12)||facilitySceneryClear(px,pz,3.5)||nearAirportFootpath(px,pz,2.75)||!isSafelyWestOfRiver(px,pz))continue;
    trees.push({x:px,z:pz,scaleX:.8+extensionRandom()*.5,scaleY:1+extensionRandom()*.65,rotation:extensionRandom()*Math.PI*2});
  }
  return trees;
}

// Survey a short viewing fan from the approaching return lane and footpath
// to both edges and the centre of its warning board. Remove only trees
// whose canopies overlap these sightlines (the surrounding forest is intact).
const returnBullSign=bullSignPoses[1];
const returnSignSightlines=[8,16,24,32,42].flatMap(distance=>{
  const {point,tangent}=countryWestRoadPose(returnBullSign.distance+distance);
  return [-4.4,-1.0,0].flatMap(lane=>{
    const x=point.x-tangent.z*lane,z=point.z+tangent.x*lane;
    return [-4.65,0,4.65].map(edge=>({
      x,z,tx:returnBullSign.x+Math.cos(returnBullSign.yaw)*edge,
      tz:returnBullSign.z-Math.sin(returnBullSign.yaw)*edge,
    }));
  });
});
function obstructsReturnSign(tree:TreeSpec){
  if(Math.hypot(tree.x-returnBullSign.x,tree.z-returnBullSign.z)>54)return false;
  const canopy=tree.scaleX*1.45+1.05;
  return returnSignSightlines.some(({x,z,tx,tz})=>{
    const dx=tx-x,dz=tz-z,lengthSq=dx*dx+dz*dz;
    const t=Math.max(0,Math.min(1,((tree.x-x)*dx+(tree.z-z)*dz)/lengthSq));
    return Math.hypot(tree.x-x-t*dx,tree.z-z-t*dz)<canopy;
  });
}

function makeRoadGeometry(width: number, y: number, offset = 0) {
  const positions: number[] = [];
  const indices: number[] = [];

  for (let i = 0; i <= COUNTRY_WEST_ROAD_SAMPLE_COUNT; i += 1) {
    const t = i / COUNTRY_WEST_ROAD_SAMPLE_COUNT;
    const {point,tangent} = countryWestRoadPose(t*countryWestRoadLength);
    // Meet the end of the straight approach squarely without a triangular gap.
    const normal = i === 0 ? new Vector3(0, 0, -1) : new Vector3(-tangent.z, 0, tangent.x).normalize();
    const left = point.clone().addScaledVector(normal, offset + width / 2);
    const right = point.clone().addScaledVector(normal, offset - width / 2);

    positions.push(left.x, y, left.z, right.x, y, right.z);

    if (i < COUNTRY_WEST_ROAD_SAMPLE_COUNT && !(offset>0 && (Math.abs(t*countryWestRoadLength-WEST_AIRPORT_JUNCTION_DISTANCE)<3.35||Math.hypot(point.x-hospitalJunction.x,point.z-hospitalJunction.z)<4.5))) {
      const a = i * 2;
      const b = a + 1;
      const c = a + 2;
      const d = a + 3;
      indices.push(a, c, b, b, c, d);
    }
  }

  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute(positions, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

// Dashed centreline on the approach; double solid yellow throughout the
// tight bends to match the repeated no-passing signs.
function makeHighwayMarkings() {
  const positions:number[]=[],indices:number[]=[];
  function stripe(start:number,end:number,offset:number){
    const count=Math.max(1,Math.ceil((end-start)/.72));
    let last=-1;
    for(let i=0;i<=count;i++){
      const {point,tangent}=countryWestRoadPose(start+(end-start)*i/count);
      if(Math.hypot(point.x-hospitalJunction.x,point.z-hospitalJunction.z)<4.5||airportPathCrossings.some(c=>Math.abs(start+(end-start)*i/count-c.distance)<1.05)){last=-1;continue;}
      const nx=-tangent.z,nz=tangent.x,base=positions.length/3;
      positions.push(point.x+nx*(offset+.045),.073,point.z+nz*(offset+.045),
        point.x+nx*(offset-.045),.073,point.z+nz*(offset-.045));
      if(last>=0)indices.push(last,base,last+1,last+1,base,base+1);
      last=base;
    }
  }
  const noPassingStart=91;
  for(let d=1;d<noPassingStart-2;d+=3.5)stripe(d,Math.min(d+1.95,noPassingStart),0);
  for(const offset of [-.115,.115]){
    stripe(noPassingStart,WEST_AIRPORT_JUNCTION_DISTANCE-3.15,offset);
    stripe(WEST_AIRPORT_JUNCTION_DISTANCE+3.15,countryWestRoadLength,offset);
  }
  const geometry=new BufferGeometry();
  geometry.setAttribute("position",new Float32BufferAttribute(positions,3));
  geometry.setIndex(indices);geometry.computeVertexNormals();return geometry;
}

type HighwaySign={x:number;z:number;yaw:number;turn?:number;airport?:boolean};
function atShoulder(distance:number,heading:number,turn?:number,airport=false):HighwaySign{
  const {point,tangent}=countryWestRoadPose(distance);
  const dx=tangent.x*heading,dz=tangent.z*heading;
  const setback=heading<0?6.7:airport?4.6:3.55;
  return {x:point.x-dz*setback,z:point.z+dx*setback,
    yaw:Math.atan2(-dx,-dz),turn,airport};
}
function surveySigns(){
  const result:HighwaySign[]=[atShoulder(77,1,undefined,true)];
  const candidates:{d:number;angle:number}[]=[];
  const angleAt=(d:number)=>{
    const a=countryWestRoadPose(d-10).tangent,b=countryWestRoadPose(d+10).tangent;
    return Math.atan2(a.x*b.z-a.z*b.x,a.x*b.x+a.z*b.z);
  };
  for(let d=103;d<countryWestRoadLength-20;d+=2){
    const a=angleAt(d);
    if(Math.abs(a)>.49 && Math.abs(a)>=Math.abs(angleAt(d-2)) && Math.abs(a)>=Math.abs(angleAt(d+2)))
      candidates.push({d,angle:a});
  }
  const chosen:typeof candidates=[];
  for(const c of candidates.sort((a,b)=>Math.abs(b.angle)-Math.abs(a.angle))){
    if(chosen.every(p=>Math.abs(p.d-c.d)>30))chosen.push(c);
  }
  for(const {d,angle} of chosen.sort((a,b)=>a.d-b.d)){
    result.push(atShoulder(d-12,1,Math.sign(angle)));
    result.push(atShoulder(d+12,-1,-Math.sign(angle)));
  }
  return result;
}
const highwaySigns=surveySigns();

function signMap(kind:"airport"|"fine"|"left"|"right"){
  const canvas=document.createElement("canvas");
  canvas.width=kind==="airport"?960:640;
  canvas.height=kind==="airport"?480:kind==="fine"?360:640;
  const ctx=canvas.getContext("2d")!,w=canvas.width,h=canvas.height;
  if(kind==="left"||kind==="right"){
    // Standard yellow diamond with only a black sharp-turn symbol.
    ctx.fillStyle="#efba30";ctx.strokeStyle="#201c16";ctx.lineWidth=14;
    ctx.beginPath();ctx.moveTo(w/2,14);ctx.lineTo(w-14,h/2);ctx.lineTo(w/2,h-14);ctx.lineTo(14,h/2);ctx.closePath();ctx.fill();ctx.stroke();
    ctx.save();ctx.translate(w/2,h/2);ctx.scale(kind==="right"?1:-1,1);
    ctx.strokeStyle="#191815";ctx.lineWidth=52;ctx.lineJoin="round";
    ctx.beginPath();ctx.moveTo(-72,172);ctx.lineTo(-72,-62);ctx.lineTo(105,-62);ctx.stroke();
    ctx.fillStyle="#191815";ctx.beginPath();ctx.moveTo(174,-62);ctx.lineTo(61,-152);ctx.lineTo(61,28);ctx.closePath();ctx.fill();ctx.restore();
  }else{
    ctx.fillStyle=kind==="airport"?"#07508e":"#fffdf4";ctx.fillRect(0,0,w,h);
    const ink=kind==="airport"?"#fff":"#171a18";
    ctx.strokeStyle=ink;ctx.lineWidth=10;ctx.strokeRect(15,15,w-30,h-30);
    ctx.fillStyle=ink;ctx.textAlign="center";ctx.textBaseline="middle";
    if(kind==="airport"){
      ctx.save();ctx.translate(190,232);ctx.scale(1.1,1.1);
      ctx.beginPath();ctx.moveTo(0,-128);ctx.quadraticCurveTo(15,-128,16,-96);ctx.lineTo(16,-30);
      ctx.lineTo(130,33);ctx.lineTo(130,54);ctx.lineTo(16,14);ctx.lineTo(16,78);
      ctx.lineTo(47,98);ctx.lineTo(47,111);ctx.lineTo(0,99);ctx.lineTo(-47,111);ctx.lineTo(-47,98);
      ctx.lineTo(-16,78);ctx.lineTo(-16,14);ctx.lineTo(-130,54);ctx.lineTo(-130,33);ctx.lineTo(-16,-30);
      ctx.lineTo(-16,-96);ctx.quadraticCurveTo(-15,-128,0,-128);ctx.closePath();ctx.fill();ctx.restore();
      ctx.font="bold 112px Arial, sans-serif";ctx.fillText("AIRPORT",600,154,650);
      ctx.font="bold 110px Arial, sans-serif";ctx.fillText("2.5 km",600,310,650);
    }else{
      ctx.font="bold 92px Arial, sans-serif";ctx.fillText("KEEP RIGHT",320,78,582);
      ctx.font="bold 72px Arial, sans-serif";ctx.fillText("NO PASSING",320,161,580);
      ctx.font="bold 49px Arial, sans-serif";ctx.fillText("FINE: ONE FIRSTBORN.",320,263,580);
    }
  }
  const texture=new CanvasTexture(canvas);texture.colorSpace=SRGBColorSpace;texture.anisotropy=4;return texture;
}
function HighwaySigns(){
  const maps=useMemo(()=>({airport:signMap("airport"),fine:signMap("fine"),left:signMap("left"),right:signMap("right")}),[]);
  useEffect(()=>()=>Object.values(maps).forEach(t=>t.dispose()),[maps]);
  return <group>{highwaySigns.map((sign,i)=><group key={i} position={[sign.x,0,sign.z]} rotation={[0,sign.yaw,0]}>
    {sign.airport?<><mesh position={[0,1.45,0]}><boxGeometry args={[.13,2.9,.13]}/><meshStandardMaterial color="#84918f"/></mesh>
      <mesh position={[0,2.35,.13]}><boxGeometry args={[2.85,1.425,.085]}/><meshStandardMaterial color="#62736f"/></mesh>
      <mesh position={[0,2.35,.19]}><planeGeometry args={[2.85,1.425]}/><meshBasicMaterial map={maps.airport} toneMapped={false}/></mesh>
    </>:<>
      <mesh position={[0,1.42,0]}><boxGeometry args={[.10,2.84,.10]}/><meshStandardMaterial color="#84918f"/></mesh>
      <mesh position={[0,2.52,.10]} rotation={[0,0,Math.PI/4]}><boxGeometry args={[.95,.95,.07]}/><meshStandardMaterial color="#8a8b7e"/></mesh>
      <mesh position={[0,2.52,.15]}><planeGeometry args={[1.38,1.38]}/><meshBasicMaterial map={sign.turn===1?maps.right:maps.left} alphaTest={.5} transparent={false} toneMapped={false}/></mesh>
      <mesh position={[0,1.48,.1]}><boxGeometry args={[1.48,.83,.07]}/><meshStandardMaterial color="#8a8b7e"/></mesh>
      <mesh position={[0,1.48,.15]}><planeGeometry args={[1.48,.83]}/><meshBasicMaterial map={maps.fine} toneMapped={false}/></mesh>
    </>}
  </group>)}</group>;
}

function closureSignTexture(){
  const canvas=document.createElement("canvas");canvas.width=1320;canvas.height=550;
  const ctx=canvas.getContext("2d")!;
  ctx.fillStyle="#e9a33b";ctx.fillRect(0,0,1320,550);
  ctx.fillStyle="#242321";ctx.fillRect(22,22,1276,506);
  ctx.fillStyle="#e9a33b";
  for(let x=-80;x<1320;x+=160){
    ctx.beginPath();ctx.moveTo(x,22);ctx.lineTo(x+92,22);ctx.lineTo(x+133,69);ctx.lineTo(x+41,69);ctx.closePath();ctx.fill();
    ctx.beginPath();ctx.moveTo(x,481);ctx.lineTo(x+92,481);ctx.lineTo(x+133,528);ctx.lineTo(x+41,528);ctx.closePath();ctx.fill();
  }
  ctx.fillStyle="#a63129";ctx.fillRect(44,83,1232,104);
  ctx.textAlign="center";ctx.textBaseline="middle";
  ctx.fillStyle="#fff";ctx.font="bold 76px Arial, sans-serif";ctx.fillText("ROAD CLOSED",660,136,1190);
  ctx.fillStyle="#fff1d2";ctx.font="bold 64px Arial, sans-serif";ctx.fillText("WE RAN OUT OF MONEY",660,245,1190);
  ctx.font="bold 61px Arial, sans-serif";ctx.fillText("BUILDING THE AIRPORT.",660,324,1190);
  ctx.fillStyle="#ffd16c";ctx.font="bold 70px Arial, sans-serif";ctx.fillText("CHECK BACK TOMORROW.",660,423,1190);
  const map=new CanvasTexture(canvas);map.colorSpace=SRGBColorSpace;map.anisotropy=4;return map;
}
function HighwayEndRoadblock(){
  const map=useMemo(closureSignTexture,[]);
  useEffect(()=>()=>map.dispose(),[map]);
  const {point,tangent}=westHighwayClosurePose;
  return <group position={[point.x,0,point.z]} rotation={[0,Math.atan2(-tangent.x,-tangent.z),0]}>
    {[-2.20,2.20].map(x=><group key={x}>
      <mesh position={[x,.78,0]}><boxGeometry args={[.16,1.56,.16]}/><meshStandardMaterial color="#805c36" roughness={.96}/></mesh>
      <mesh position={[x,.1,0]}><boxGeometry args={[.58,.18,.83]}/><meshStandardMaterial color="#51463b" roughness={.96}/></mesh>
    </group>)}
    <mesh position={[0,1.49,0]}><boxGeometry args={[5.50,2.29,.15]}/><meshStandardMaterial color="#c98b36" roughness={.94}/></mesh>
    <mesh position={[0,1.49,.100]}><planeGeometry args={[5.50,2.29]}/><meshBasicMaterial map={map} toneMapped={false} polygonOffset polygonOffsetFactor={-1} polygonOffsetUnits={-2}/></mesh>
  </group>;
}

export default function CountryWest() {
  const roadGeometry = useMemo(() => makeRoadGeometry(COUNTRY_WEST_ROAD_WIDTH, 0.0465), []);
  const centreLine = useMemo(makeHighwayMarkings, []);
  const edges = useMemo(() => [-1, 1].map(side =>
    makeRoadGeometry(0.055, 0.074, side * (COUNTRY_WEST_ROAD_WIDTH / 2 - EDGE_INSET))
  ), []);
  const treeSpecs = useMemo<TreePlacement[]>(() => makeTreeSpecs().filter(t=>bullSignPoses.every(sign=>Math.hypot(t.x-sign.x,t.z-sign.z)>7.8)&&!obstructsReturnSign(t)).map(t=>({x:t.x,z:t.z,height:5.0*t.scaleY,radius:1.45*t.scaleX,kind:"fir",yaw:t.rotation,far:true})), []);


  return (
    <group>
      <mesh geometry={roadGeometry}>
        <meshStandardMaterial color="#53575a" roughness={0.95} />
      </mesh>
      <mesh geometry={centreLine}>
        <meshStandardMaterial color="#ffc548" polygonOffset polygonOffsetFactor={-2} polygonOffsetUnits={-2} />
      </mesh>

      {edges.map((edge, i) => (
        <mesh key={i} geometry={edge}>
          <meshBasicMaterial color="#fff3d5" polygonOffset polygonOffsetFactor={-2} polygonOffsetUnits={-2} />
        </mesh>
      ))}
      <TreeScenery trees={treeSpecs}/>

      <AirportFootpath />
      {/* RoadsideBillboard preserved for the future highway west of the airport. */}
      <HighwaySigns />
      <BullHighwaySign />
      <BullEncounter />
      <WestAirport />
      <HighwayEndRoadblock />
    </group>
  );
}
