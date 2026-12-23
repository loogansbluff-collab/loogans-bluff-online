"use client";

import { useMemo } from "react";
import { Text } from "@react-three/drei";
import { BufferGeometry, Color, DoubleSide, Float32BufferAttribute } from "three";
import { trailPaths, trailWidth, benches, warning, entranceSigns } from "@/lib/riverTrail";

function gravel(trail: { x: number; z: number }[]) {
  const pos: number[] = [], colors: number[] = [], indices: number[] = [];
  const color = new Color();
  const bands = [-1,-0.84,-0.57,0,0.57,0.84,1];
  const tones = ["#746346","#ab895b","#cfac79","#c6a16e","#cfac79","#ab895b","#746346"];
  trail.forEach((p,i) => {
    const a = trail[Math.max(0,i-1)], b = trail[Math.min(i+1,trail.length-1)];
    const dx = b.x-a.x, dz = b.z-a.z;
    const scale = trailWidth/2 / Math.hypot(dx,dz);
    bands.forEach((band,j) => {
      const u = band * scale * (1 + (i ? .034*Math.sin(i*1.27+j) : 0));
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

type Triple = [number,number,number];
function Timber({at,size,color}:{at:Triple;size:Triple;color:string}) {
  return <mesh position={at}>
    <boxGeometry args={size}/>
    <meshStandardMaterial color={color} roughness={0.88}/>
  </mesh>;
}

export default function RiverTrail() {
  const paths = useMemo(() => trailPaths.map(gravel),[]);
  return <group>
    {paths.map((path,i)=><mesh key={i} geometry={path} position={[0,i*.001,0]}>
      <meshStandardMaterial vertexColors roughness={1} side={DoubleSide} polygonOffset polygonOffsetFactor={-1} polygonOffsetUnits={-1}/>
    </mesh>)}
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
      <Text position={[0,2.26,.2]} fontSize={.205} color="#ffd176" textAlign="center" lineHeight={1.05}>{`BLUFF SCENIC\nRIVER WALK ${i % 2 === 0 ? "NORTH" : "SOUTH"}`}</Text>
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

