"use client";

import { useMemo } from "react";
import { Text } from "@react-three/drei";
import { BufferGeometry, Color, DoubleSide, Float32BufferAttribute } from "three";
import { trailPaths, trailWidth, bridgeJunction, bridgeWalk, benches, warning, entranceSigns } from "@/lib/riverTrail";

import { STREET_WIDTH } from "@/lib/streetDimensions";

type TrailPoint = { x:number; z:number };
function visiblePath(path: TrailPoint[], index: number): TrailPoint[] {
  if (index !== 1 && index !== 2) return path;
  // The asphalt and zebra markings, not gravel, cover the highway.
  const dir=index===1?-1:1, edge=bridgeJunction.z+dir*STREET_WIDTH/2;
  return [{x:bridgeJunction.x,z:edge},...path.filter(p=>dir*(p.z-edge)>.001)];
}
function gravel(trail: TrailPoint[], index: number) {
  const pos: number[] = [], colors: number[] = [], indices: number[] = [];
  const color = new Color();
  const bands = [-1,-0.84,-0.57,0,0.57,0.84,1];
  const tones = ["#746346","#ab895b","#cfac79","#c6a16e","#cfac79","#ab895b","#746346"];
  trail.forEach((p,i) => {
    const a = trail[Math.max(0,i-1)], b = trail[Math.min(i+1,trail.length-1)];
    const dx = b.x-a.x, dz = b.z-a.z;
    const scale = trailWidth/2 / Math.hypot(dx,dz);
    bands.forEach((band,j) => {
      const seam = index===1||index===2 ? Math.min(1,Math.max(0,(Math.abs(p.z-bridgeJunction.z)-STREET_WIDTH/2-.5)/2)) : 1;
      const u = band * scale * (1 + (i ? seam*.034*Math.sin(i*1.27+j) : 0));
      pos.push(p.x-dz*u,0.04,p.z+dx*u);
      color.set(tones[j]).multiplyScalar(1+.055*Math.cos(i*2.47+j));
      colors.push(color.r,color.g,color.b);
      if (i && j) {
        const d=i*bands.length+j, c=d-1, b0=d-bands.length, a0=b0-1;
        // The strip faces upward: previous across-band edge crossed with the next path segment.
        indices.push(a0,b0,c,b0,d,c);
      }
    });
  });
  const geo = new BufferGeometry();
  geo.setAttribute("position", new Float32BufferAttribute(pos,3));
  geo.setAttribute("color", new Float32BufferAttribute(colors,3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

// Closed, smoothly sloping concrete-to-gravel wedges. Both the walkway and
// kerb taper together instead of leaving a raised, square end beside the trail.
function transition(side:number, curb:boolean) {
  const pos:number[]=[], colors:number[]=[], indices:number[]=[];
  const sand=new Color("#ab895b"), concrete=new Color(curb?"#d3cfc2":"#c2bfb5");
  const tint=new Color();
  const n=14;
  for(let i=0;i<=n;i++){
    const t=i/n, eased=t*t*(3-2*t);
    const x=bridgeWalk.start+t*bridgeWalk.apronLength;
    const edge=STREET_WIDTH/2;
    const low=edge+(curb?0:.13);
    const high=edge+(curb ? .13 : bridgeWalk.reach-.12*(1-eased));
    const y=.04+(curb ? .117-.04 : .11-.04)*eased;
    tint.copy(sand).lerp(concrete,eased);
    for(const [z,height] of [[low,0],[low,y],[high,y],[high,0]]){
      pos.push(x,height,bridgeJunction.z+side*z);
      colors.push(tint.r,tint.g,tint.b);
    }
    if(i){
      for(let j=0;j<4;j++){
        const a=(i-1)*4+j,b=(i-1)*4+(j+1)%4,c=i*4+j,d=i*4+(j+1)%4;
        indices.push(a,b,c,b,d,c);
      }
    }
  }
  indices.push(0,2,1,0,3,2,n*4,n*4+1,n*4+2,n*4,n*4+2,n*4+3);
  const geo=new BufferGeometry();
  geo.setAttribute("position",new Float32BufferAttribute(pos,3));
  geo.setAttribute("color",new Float32BufferAttribute(colors,3));
  geo.setIndex(indices);geo.computeVertexNormals();return geo;
}

type Triple = [number,number,number];
function Timber({at,size,color}:{at:Triple;size:Triple;color:string}) {
  return <mesh position={at}>
    <boxGeometry args={size}/>
    <meshStandardMaterial color={color} roughness={0.88}/>
  </mesh>;
}

export default function RiverTrail() {
  const paths = useMemo(() => trailPaths.map((path,i)=>gravel(visiblePath(path,i),i)),[]);
  const aprons = useMemo(()=>[-1,1].flatMap(side=>[transition(side,false),transition(side,true)]),[]);
  return <group>
    {paths.map((path,i)=><mesh key={i} geometry={path} position={[0,i*.001,0]}>
      <meshStandardMaterial vertexColors roughness={1} side={DoubleSide} polygonOffset polygonOffsetFactor={-1} polygonOffsetUnits={-1}/>
    </mesh>)}
    {aprons.map((geo,i)=><mesh key={i} geometry={geo}><meshStandardMaterial vertexColors side={DoubleSide} roughness={1}/></mesh>)}
    {benches.map(({x,z,yaw},i) => (
      <group key={i} position={[x,0,z]} rotation={[0,yaw,0]}>
        {[-.72,.72].map(s => <group key={s}>
          <Timber at={[s,.24,0]} size={[.1,.48,.5]} color="#273d38"/>
          <Timber at={[s,.76,-.26]} size={[.085,.73,.08]} color="#273d38"/>
        </group>)}
        {[-1,0,1].map(j => <group key={j}>
          <Timber at={[0,.49,j*.19]} size={[1.88,.085,.17]} color={j ? "#97532e":"#ad683c"}/>
          <Timber at={[0,.87+j*.19,-.2]} size={[1.88,.16,.06]} color={j ? "#b46c3d":"#a15c34"}/>
        </group>)}
      </group>
    ))}
    {entranceSigns.map(({x,z,yaw},i)=><group key={i} position={[x,0,z]} rotation={[0,yaw,0]}>
      {[-1.13,1.13].map(at=><Timber key={at} at={[at,1.1,0]} size={[.14,2.2,.14]} color="#724629"/>)}
      <Timber at={[0,1.82,.09]} size={[3.12,1.65,.15]} color="#d79b52"/>
      <Timber at={[0,1.82,.166]} size={[2.99,1.52,.035]} color="#173e35"/>
      <Text position={[0,2.26,.2]} fontSize={.205} color="#ffd176" textAlign="center" lineHeight={1.05}>{`SCENIC RIVER WALK\n${i % 2 === 0 ? "NORTH" : "SOUTH"}`}</Text>
      <Timber at={[0,1.99,.19]} size={[2.68,.018,.01]} color="#d79b52"/>
      <Text position={[0,1.61,.2]} fontSize={.145} color="#fff5d8" textAlign="center" lineHeight={1.22}>{"Enjoy the scenery.\nIf you fall in, please float\ndownstream quietly.\nNo screaming allowed."}</Text>
    </group>)}
    <group position={[warning.x,0,warning.z]} rotation={[0,warning.yaw,0]}>
      {[-1.13,1.13].map(x => <Timber key={x} at={[x,1.1,0]} size={[.14,2.2,.14]} color="#724629"/>)}
      <Timber at={[0,1.75,.09]} size={[2.94,1.36,.15]} color="#d79b52"/>
      <Timber at={[0,1.75,.166]} size={[2.82,1.24,.035]} color="#173e35"/>
      <Text position={[0,2.05,.2]} fontSize={.225} color="#ffd176" textAlign="center" lineHeight={1.06}>
        {"DON'T FEED THE\nWILDLIFE"}
      </Text>
      <Timber at={[0,1.753,.19]} size={[2.44,.018,.01]} color="#d79b52"/>
      <Text position={[0,1.47,.2]} fontSize={.155} color="#fff5d8" textAlign="center" lineHeight={1.16}>
        {"They might take a bite\nout of you instead!"}
      </Text>
    </group>
  </group>;
}

