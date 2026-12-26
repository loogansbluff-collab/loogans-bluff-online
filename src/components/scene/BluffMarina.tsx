"use client";
import FlightObstacleGroup from "./FlightObstacleGroup";

import { memo,useEffect,useLayoutEffect,useMemo,useRef } from "react";
import { useWorldFrame } from "@/lib/useWorldFrame";
import { Text } from "@react-three/drei";
import { BufferGeometry,Color,DoubleSide,ExtrudeGeometry,Float32BufferAttribute,Group,InstancedMesh,Object3D,Quaternion,Shape,Vector3 } from "three";
import TreeScenery,{type TreePlacement} from "./TreeScenery";
import { marinaBerths,marinaCars,marinaLaunch,marinaLot,marinaPier,marinaSceneryClear,marinaTrail,marinaTrailHalfWidth } from "@/lib/marina";
import { useGameStore } from "@/state/gameStore";
import { golfHeight } from "@/lib/golf";
import { casinoParkedCars,resortRoadSceneryClear } from "@/lib/resortHighway";

type Vec=[number,number,number];
type Part={at:Vec;size:Vec;color:string;rotation?:Vec};
function Block({at,size,color,rotation,roughness=.85}:{at:Vec;size:Vec;color:string;rotation?:Vec;roughness?:number}){
  return <mesh position={at} rotation={rotation} raycast={()=>null}><boxGeometry args={size}/><meshStandardMaterial color={color} roughness={roughness}/></mesh>;
}
function Batch({parts,cylinder=false}:{parts:Part[];cylinder?:boolean}){
  const ref=useRef<InstancedMesh>(null);
  useLayoutEffect(()=>{
    const m=ref.current;if(!m)return;const o=new Object3D(),c=new Color();
    parts.forEach((p,i)=>{o.position.set(...p.at);o.rotation.set(...(p.rotation??[0,0,0]));o.scale.set(...p.size);o.updateMatrix();m.setMatrixAt(i,o.matrix);m.setColorAt(i,c.set(p.color));});
    m.instanceMatrix.needsUpdate=true;if(m.instanceColor)m.instanceColor.needsUpdate=true;m.computeBoundingSphere();
  },[parts]);
  return <instancedMesh ref={ref} args={[undefined,undefined,parts.length]} raycast={()=>null}>
    {cylinder?<cylinderGeometry args={[.5,.5,1,12]}/>:<boxGeometry/>}
    <meshStandardMaterial roughness={cylinder?.87:.74}/>
  </instancedMesh>;
}
function geo(pos:number[],idx:number[],colors?:number[]){
  const g=new BufferGeometry();g.setAttribute("position",new Float32BufferAttribute(pos,3));
  if(colors)g.setAttribute("color",new Float32BufferAttribute(colors,3));g.setIndex(idx);g.computeVertexNormals();return g;
}
function ribbon(){
  const pos:number[]=[],idx:number[]=[],colors:number[]=[];
  const bands=[-1,-.88,-.60,0,.60,.88,1],palette=["#6f7158","#a39a7e","#c0b69d","#c7bba3","#c0b69d","#a39a7e","#6f7158"].map(c=>new Color(c));
  for(let i=0;i<marinaTrail.length;i++){
    const p=marinaTrail[i];
    bands.forEach((v,j)=>{
      const x=p.x+p.nx*v*marinaTrailHalfWidth,z=p.z+p.nz*v*marinaTrailHalfWidth;
      pos.push(x,golfHeight(x,z)+.055,z);
      const c=palette[j].clone().multiplyScalar(.97+.035*Math.sin(i*.8+j*1.7));colors.push(c.r,c.g,c.b);
      if(i&&j){const d=i*bands.length+j,b=d-bands.length;idx.push(b-1,b,d-1,b,d,d-1);}
    });
  }
  return geo(pos,idx,colors);
}
function dockDeck(){
  const pos:number[]=[],idx:number[]=[],colors:number[]=[],p=marinaPier;
  const palette=["#93714e","#a17e58","#b39771","#9f7c55","#aa8964"].map(c=>new Color(c));
  const deck=(x0:number,x1:number,z0:number,z1:number,height:(z:number)=>number,step=.56)=>{
    let i=0;
    for(let z=z0;z<z1;z+=step,i++){
      const end=Math.min(z1,z+step-.022),n=pos.length/3,c=palette[i%palette.length];
      pos.push(x0,height(z),z,x1,height(z),z,x0,height(end),end,x1,height(end),end);
      for(let k=0;k<4;k++)colors.push(c.r,c.g,c.b);
      idx.push(n,n+2,n+1,n+1,n+2,n+3);
    }
  };
  deck(p.x-p.halfWidth,p.x+p.halfWidth,p.rampStart,p.rampEnd,z=>.06+(p.deckY-.06)*(z-p.rampStart)/(p.rampEnd-p.rampStart));
  deck(p.x-p.halfWidth,p.x+p.halfWidth,p.rampEnd,234,()=>p.deckY);
  deck(318,350,234,p.end,()=>p.deckY);
  return geo(pos,idx,colors);
}
function rampGeometry(){
  const a=marinaLaunch,x=a.x,w=a.halfWidth;
  const positions=[x-w,.065,174,x+w,.065,174,x-w,.018,198,x+w,.018,198,x-w,-.68,a.south,x+w,-.68,a.south];
  return geo(positions,[0,2,1,1,2,3,2,4,3,3,4,5]);
}
function staticParts(){
  const boxes:Part[]=[],wheels:Part[]=[],posts:Part[]=[];
  const add=(at:Vec,size:Vec,color:string,rotation?:Vec)=>boxes.push({at,size,color,rotation});
  const a=marinaLot,p=marinaPier;
  // Parked vehicles, no rental or boarding handlers. Batch solids and wheels.
  [...marinaCars,...casinoParkedCars].forEach((car,i)=>{
    const suv=i%3===1,w=suv?1.93:1.76,l=suv?4.65:4.18,h=suv?1.70:1.45;
    const s=Math.sin(car.yaw),c=Math.cos(car.yaw),at=(x:number,y:number,z:number):Vec=>[car.x+x*c+z*s,y+.064,car.z-x*s+z*c];
    const part=(x:number,y:number,z:number,w:number,h:number,d:number,color:string)=>add(at(x,y,z),[w,h,d],color,[0,car.yaw,0]);
    part(0,.53,0,w,.56,l,car.color);
    part(0,.90,0,w*.88,.24,l*.52,car.color);
    part(0,h-.32,.10,w*.80,.48,l*.49,"#253d4b");
    part(0,h-.075,.10,w*.80,.15,l*.45,car.color);
    part(0,.83,-l*.34,w*.93,.13,l*.31,car.color);
    part(0,.83,l*.34,w*.93,.12,l*.28,car.color);
    part(0,.43,-l*.5,w*.55,.16,.05,"#30373b");
    for(const sign of [-1,1]){
      part(sign*w*.30,.66,-l*.502,w*.24,.13,.055,"#ffeed0");
      part(sign*w*.30,.64,l*.502,w*.23,.14,.055,"#b72e38");
      part(sign*w*.54,.96,-l*.14,.18,.12,.24,car.color);
      for(const z of [-l*.31,l*.31]){
        wheels.push({at:at(sign*w*.48,.31,z),size:[.62,.24,.62],color:"#202427",rotation:[0,car.yaw,Math.PI/2]});
        wheels.push({at:at(sign*(w*.48+.13),.31,z),size:[.35,.035,.35],color:"#bcc3c5",rotation:[0,car.yaw,Math.PI/2]});
      }
    }
  });
  // White parking stalls, outer curbs and a clearly open central aisle.
  for(const z of [136,165]){
    for(const x of [295,301,308,315,322,339,345,352])add([x,.082,z],[.095,.015,6.8],"#e2e4de");
    for(const x of [298,305,312,319,342,348.5])add([x,.081,z+(z===136?-3.4:3.4)],[5.7,.015,.10],"#e2e4de");
  }
  for(const [z0,z1] of [[a.minZ,148.4],[151.6,a.maxZ]])add([a.maxX,.095,(z0+z1)/2],[.23,.18,z1-z0],"#b0b0a5");
  for(const [z0,z1] of [[a.minZ,144],[156,a.maxZ]])add([a.minX,.095,(z0+z1)/2],[.23,.18,z1-z0],"#b0b0a5");
  // Short side curbs only; pedestrian exit and both launch approaches stay open.
  for(const [x0,x1] of [[291,320],[328,355]])add([(x0+x1)/2,.095,127],[x1-x0,.18,.23],"#b0b0a5");
  for(const [x0,x1] of [[291,301],[313,330],[338,355]])add([(x0+x1)/2,.095,174],[x1-x0,.18,.23],"#b0b0a5");
  for(let z=193;z<235;z+=6){
    for(const side of [-1,1]){
      const x=p.x+side*(p.halfWidth-.18);
      posts.push({at:[x,.15,z],size:[.44,2.35,.44],color:"#655039"});
      add([x,.76,z],[.32,.12,.54],"#263e45");
    }
  }
  for(const x of [318.3,325,343,349.7])for(const z of [234.2,239.7])
    posts.push({at:[x,.15,z],size:[.46,2.35,.46],color:"#655039"});
  return {boxes,wheels,posts};
}
function Sign({at,title,subtitle,yaw=Math.PI,width=5.6}:{at:Vec;title:string;subtitle:string;yaw?:number;width?:number}){
  return <FlightObstacleGroup><group position={at} rotation={[0,yaw,0]}>
    {[-1,1].map(s=><Block key={s} at={[s*(width*.39),1.02,0]} size={[.15,2.04,.15]} color="#675740"/>)}
    <Block at={[0,1.84,0]} size={[width,1.24,.15]} color="#173d4b"/>
    <Text position={[0,2.04,.084]} fontSize={.36} color="#f5d982" anchorX="center" anchorY="middle" maxWidth={width-.25}>{title}</Text>
    <Text position={[0,1.59,.084]} fontSize={.235} color="#f6f2e7" anchorX="center" anchorY="middle" maxWidth={width-.3}>{subtitle}</Text>
  </group></FlightObstacleGroup>;
}
// A taller dedicated board retains the same dock-side posts and their
// collision positions. Its readable face is toward the arriving pedestrian.
function BoatRentalSign(){
  const width=5.4;
  return <FlightObstacleGroup><group position={[344,.60,239.6]} rotation={[0,Math.PI,0]}>
    {[-1,1].map(side=><Block key={side} at={[side*width*.39,1.40,0]} size={[.15,2.80,.15]} color="#675740"/>)}
    <Block at={[0,1.91,0]} size={[width,2.06,.15]} color="#173d4b"/>
    <Text position={[0,2.65,.088]} fontSize={.39} color="#f5d982" anchorX="center" anchorY="middle">BOAT RENTALS</Text>
    <Text position={[0,2.24,.088]} fontSize={.27} color="#f5d982" anchorX="center" anchorY="middle">FREE FOR NOW</Text>
    <Text position={[0,1.86,.088]} fontSize={.215} color="#f6f2e7" anchorX="center" anchorY="middle" maxWidth={5.1}>You must return the boat in order to exit.</Text>
    <Text position={[0,1.49,.088]} fontSize={.215} color="#f6f2e7" anchorX="center" anchorY="middle" maxWidth={5.1}>Stay inside the perimeter buoys,</Text>
    <Text position={[0,1.18,.088]} fontSize={.215} color="#f6f2e7" anchorX="center" anchorY="middle" maxWidth={5.1}>or you might get lost and never make it back.</Text>
  </group></FlightObstacleGroup>;
}
const berths=marinaBerths;
function BoatModels(){
  const refs=useRef<(Group|null)[]>([]);
  const active=useGameStore(s=>s.mode==="boat"?s.boatId:null);
  const models=useMemo(()=>{
    const shape=new Shape();
    shape.moveTo(-1.12,-3.6);shape.lineTo(1.12,-3.6);
    shape.quadraticCurveTo(1.40,-1.3,1.17,1.25);shape.quadraticCurveTo(.82,3.16,0,4.32);
    shape.quadraticCurveTo(-.82,3.16,-1.17,1.25);shape.quadraticCurveTo(-1.40,-1.3,-1.12,-3.6);shape.closePath();
    const hull=new ExtrudeGeometry(shape,{depth:.81,bevelEnabled:true,bevelThickness:.10,bevelSize:.09,bevelSegments:1,curveSegments:9});hull.rotateX(-Math.PI/2);
    
    const main=geo([0,1.08,.18,0,7.15,.18,0,1.20,3.27,.38,2.85,1.38],[0,2,3,0,3,1,1,3,2]);
    const jib=geo([0,6.12,-.18,0,1.42,-.18,0,.82,-3.6,.28,2.44,-1.42],[0,1,3,1,2,3,2,0,3]);
    return {hull,main,jib};
  },[]);
  useEffect(()=>()=>Object.values(models).forEach(g=>g.dispose()),[models]);
  useWorldFrame(({clock})=>berths.forEach((b,i)=>{
    const g=refs.current[i];if(g){g.position.y=.012+.035*Math.sin(clock.elapsedTime*.8+i);g.rotation.z=.018*Math.sin(clock.elapsedTime*.6+i);}
  }));
  return <group>
    {berths.map((b,i)=><group key={b.id} visible={active!==b.id}>
      <group ref={g=>{refs.current[i]=g;}} position={[b.x,.012,b.z]} rotation={[0,b.yaw,0]}>
        <group scale={b.sail?[1,1,1]:[.91,.89,.78]}>
          <mesh geometry={models.hull} position={[0,-.40,0]}><meshStandardMaterial attach="material-0" color="#eee6d4" roughness={.78}/><meshStandardMaterial attach="material-1" color={b.color} roughness={.38} metalness={.13}/></mesh>
          {b.sail?<group>
            <Block at={[0,.69,1.63]} size={[1.46,.39,1.36]} color="#d4cfbc"/>
            <mesh position={[0,3.91,.18]}><cylinderGeometry args={[.058,.075,6.85,8]}/><meshStandardMaterial color="#86939a" metalness={.35}/></mesh>
            <Block at={[0,1.10,1.62]} size={[.075,.075,3.1]} color="#6e7c82"/>
            <mesh geometry={models.main}><meshStandardMaterial color={i===0?"#faf0d2":"#f4f7f6"} side={DoubleSide}/></mesh>
            <mesh geometry={models.jib}><meshStandardMaterial color="#e9eff3" side={DoubleSide}/></mesh>
          </group>:<group>
            <Block at={[0,.61,-1.13]} size={[1.62,.23,2.2]} color="#e8e4d7"/>
            <Block at={[0,.99,-.32]} size={[1.88,.61,.08]} color="#365969" rotation={[-.39,0,0]} roughness={.21}/>
            {[-.52,.52].map(x=><group key={x}>
              <Block at={[x,.67,.55]} size={[.75,.24,.78]} color="#b9a78a"/>
              <Block at={[x,.95,.91]} size={[.73,.60,.18]} color="#b9a78a"/>
              <Block at={[x,.45,3.60]} size={[.49,.96,.61]} color="#292f33"/>
            </group>)}
            <Block at={[0,.70,2]} size={[1.73,.30,.80]} color="#b9aa91"/>
          </group>}
          {[-2.4,2.4].map(z=><Block key={z} at={[b.side===1?-1.03:1.03,.53,z]} size={[.17,.10,.35]} color="#33464d"/>)}
        </group>
      </group>
      {(b.sail?[-2.4,2.4]:[-.85,.85]).map((dz,j)=><MooringLine key={j} a={[b.x-b.side*(b.sail?1.05:2.68),.53,b.z+dz]} b={[marinaPier.x+b.side*(marinaPier.halfWidth-.18),.75,b.z+dz+(j===0?-.65:.65)]}/>)}
    </group>)}
  </group>;
}
function MooringLine({a,b}:{a:Vec;b:Vec}){
  const d=new Vector3(...b).sub(new Vector3(...a)),center=new Vector3(...a).addScaledVector(d,.5);
  const q=new Quaternion().setFromUnitVectors(new Vector3(0,1,0),d.clone().normalize());
  return <mesh position={center} quaternion={q}><cylinderGeometry args={[.025,.025,d.length(),6]}/><meshStandardMaterial color="#d5c3a0" roughness={1}/></mesh>;
}
function coastTrees(){
  let seed=83912;const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  const trees:TreePlacement[]=[];
  // Connect the southern forest with the resort's existing eastern tree line.
  // No trees on the marina, beach or out on the ocean.
  for(let row=0;row<3;row++)for(let x=226;x<427;x+=6.2+rand()*2.3){
    const z=183+row*5+(rand()-.5)*2.4,px=x+(rand()-.5)*2.6,h=7.5+rand()*5.5,r=h*.22;
    if(marinaSceneryClear(px,z,r)||px>423&&row>0)continue;
    trees.push({x:px,z,kind:rand()<.72?"fir":"birch",height:h,radius:r,far:true,variant:rand()*1000});
  }
  for(let z=-55;z<178;z+=11){
    for(const side of [-1,1]){
      const closest=marinaTrail.reduce((a,b)=>Math.abs(b.z-z)<Math.abs(a.z-z)?b:a);
      const x=closest.x+side*(7+rand()*6),h=5.7+rand()*4.1,r=h*.27;
      if(z>121||marinaSceneryClear(x,z,r)||resortRoadSceneryClear(x,z,r))continue;
      trees.push({x,z,kind:rand()<.60?"oak":"birch",height:h,radius:r,variant:rand()*1000});
    }
  }
  return trees;
}
export default memo(function BluffMarina(){
  const meshes=useMemo(()=>({trail:ribbon(),deck:dockDeck(),ramp:rampGeometry()}),[]);
  const parts=useMemo(staticParts,[]),trees=useMemo(coastTrees,[]);
  useEffect(()=>()=>Object.values(meshes).forEach(g=>g.dispose()),[meshes]);
  const p=marinaPier,a=marinaLot;
  return <group>
    <mesh geometry={meshes.trail} raycast={()=>null}><meshStandardMaterial vertexColors side={DoubleSide} roughness={.98}/></mesh>
    <Block at={[(a.minX+a.maxX)/2,.03,(a.minZ+a.maxZ)/2]} size={[a.maxX-a.minX,.06,a.maxZ-a.minZ]} color="#53575a"/>
    <Block at={[p.x,.03,180]} size={[7,.06,12]} color="#b9b9ad"/>
    <mesh geometry={meshes.ramp} raycast={()=>null}><meshStandardMaterial color="#a8a69c" roughness={1} side={DoubleSide}/></mesh>
    {[-1,1].map(side=><Block key={side} at={[marinaLaunch.x+side*marinaLaunch.halfWidth,.09,185.5]} size={[.18,.14,23]} color="#bdb8a6"/>)}
    {[-1,1].map(side=><Block key={side} at={[p.x+side*(p.halfWidth-.16),.22,194]} size={[.26,.20,16.02]} color="#66513b" rotation={[-Math.atan2(.54,16),0,0]}/>)}
    <Block at={[p.x,.46,218]} size={[p.halfWidth*2,.22,32]} color="#66513b"/>
    <Block at={[334,.46,237]} size={[32,.22,6]} color="#66513b"/>
    <mesh geometry={meshes.deck} raycast={()=>null}><meshStandardMaterial vertexColors roughness={.92} side={DoubleSide}/></mesh>
    <Batch parts={parts.boxes}/><Batch parts={parts.wheels} cylinder/><Batch parts={parts.posts} cylinder/>
    <Sign at={[320,0,-72]} title="BLUFF MARINA  →" subtitle="Boat launch • Parking • Docks" width={5.1}/>
    <Sign at={[326,0,179]} title="BLUFF MARINA" subtitle="Boat launch  ←   •   Pier  →" width={6.3}/>
    <BoatRentalSign/>
    <BoatModels/>
    {berths.filter(b=>!b.sail).map(b=><group key={b.id} position={[marinaPier.x+b.side*1.35,.625,b.z]} rotation={[-Math.PI/2,0,-b.side*Math.PI/2]}>
      <mesh><planeGeometry args={[2.1,.84]}/><meshBasicMaterial color="#25444e" toneMapped={false}/></mesh>
      <Text position={[0,0,.015]} fontSize={.235} color="#fff1c8" anchorX="center" anchorY="middle">{b.id}</Text>
    </group>)}
    <TreeScenery trees={trees}/>
  </group>;
});


