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

// Build both southern gravel routes as one surface. A softly rounded distance
// union eliminates their internal edges rather than stacking two ribbons.
function joinedGravel(main: TrailPoint[], connector: TrailPoint[]) {
  const radius=trailWidth/2, step=.24, blend=.56, padding=radius+blend+step*2;
  const grid=new Map<string,{x:number;z:number;dist:[number,number]}>();
  const key=(x:number,z:number)=>x+","+z;
  [main,connector].forEach((path,route)=>{
    for(let i=1;i<path.length;i++){
      const a=path[i-1], b=path[i], dx=b.x-a.x, dz=b.z-a.z, len=dx*dx+dz*dz;
      if(!len) continue;
      for(let x=Math.floor((Math.min(a.x,b.x)-padding)/step);x<=Math.ceil((Math.max(a.x,b.x)+padding)/step);x++){
        for(let z=Math.floor((Math.min(a.z,b.z)-padding)/step);z<=Math.ceil((Math.max(a.z,b.z)+padding)/step);z++){
          const px=x*step-a.x, pz=z*step-a.z;
          const t=Math.max(0,Math.min(1,(px*dx+pz*dz)/len));
          const d=Math.hypot(px-t*dx,pz-t*dz);
          if(d>padding) continue;
          const id=key(x,z);
          let entry=grid.get(id);
          if(!entry){entry={x,z,dist:[padding,padding]};grid.set(id,entry);}
          entry.dist[route]=Math.min(entry.dist[route],d);
        }
      }
    }
  });
  type Sample={x:number;z:number;sdf:number;shade:number};
  const samples=new Map<string,Sample>();
  const sample=(x:number,z:number):Sample=>{
    const id=key(x,z), cached=samples.get(id);
    if(cached) return cached;
    const [a,b]=grid.get(id)?.dist??[padding,padding];
    const h=Math.max(0,blend-Math.abs(a-b))/blend;
    const worldX=x*step, worldZ=z*step;
    const rough=.025*Math.sin(worldX*1.9+worldZ*.8)+.015*Math.sin(worldZ*3.1-worldX*.7);
    const shade=Math.min(a,b)-h*h*blend*.25-radius+rough;
    // Keep the same flat road and town entrances, with no gravel on asphalt.
    const sdf=Math.max(shade,main[0].z-worldZ,worldX-connector[0].x,worldZ-main[main.length-1].z);
    const result={x:worldX,z:worldZ,sdf,shade};
    samples.set(id,result);return result;
  };
  const pos:number[]=[],colors:number[]=[],indices:number[]=[];
  const vertexIds=new Map<string,number>();
  const palette=["#746346","#ab895b","#cfac79","#c6a16e"].map(t=>new Color(t));
  const color=new Color();
  function vertex(p:Sample){
    const id=p.x.toFixed(6)+","+p.z.toFixed(6), existing=vertexIds.get(id);
    if(existing!==undefined)return existing;
    const depth=Math.min(1,Math.max(0,-p.shade/radius));
    if(depth<.16) color.copy(palette[0]).lerp(palette[1],depth/.16);
    else if(depth<.43) color.copy(palette[1]).lerp(palette[2],(depth-.16)/.27);
    else color.copy(palette[2]).lerp(palette[3],(depth-.43)/.57);
    color.multiplyScalar(1+.035*Math.sin(p.x*2.3+p.z*1.7)*Math.cos(p.z*2.1-p.x*.6));
    const n=pos.length/3;
    pos.push(p.x,.04,p.z);colors.push(color.r,color.g,color.b);vertexIds.set(id,n);return n;
  }
  function triangle(a:Sample,b:Sample,c:Sample){
    const input=[a,b,c], output:Sample[]=[];
    for(let i=0;i<3;i++){
      const p=input[i],q=input[(i+1)%3];
      if(p.sdf<=0)output.push(p);
      if((p.sdf<=0)!==(q.sdf<=0)){
        const t=p.sdf/(p.sdf-q.sdf);
        output.push({x:p.x+t*(q.x-p.x),z:p.z+t*(q.z-p.z),sdf:0,shade:p.shade+t*(q.shade-p.shade)});
      }
    }
    if(output.length<3)return;
    const first=vertex(output[0]);
    for(let i=1;i+1<output.length;i++){
      const b=vertex(output[i]),c=vertex(output[i+1]);
      if(first!==b&&first!==c&&b!==c)indices.push(first,b,c);
    }
  }
  for(const {x,z} of grid.values()){
    const a=sample(x,z),b=sample(x,z+1),c=sample(x+1,z+1),d=sample(x+1,z);
    if(Math.min(a.sdf,b.sdf,c.sdf,d.sdf)>0)continue;
    triangle(a,b,c);triangle(a,c,d);
  }
  const geo=new BufferGeometry();
  geo.setAttribute("position",new Float32BufferAttribute(pos,3));
  geo.setAttribute("color",new Float32BufferAttribute(colors,3));
  geo.setIndex(indices);
  const normals=new Float32Array(pos.length);
  for(let i=1;i<normals.length;i+=3)normals[i]=1;
  geo.setAttribute("normal",new Float32BufferAttribute(normals,3));return geo;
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
  const paths = useMemo(() => [
    ...trailPaths.slice(0,2).map((path,i)=>gravel(visiblePath(path,i),i)),
    joinedGravel(visiblePath(trailPaths[2],2),trailPaths[3]),
  ],[]);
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

