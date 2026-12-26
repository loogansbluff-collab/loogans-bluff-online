"use client";
import FlightObstacleGroup from "./FlightObstacleGroup";

import { useMemo, useEffect, useRef } from "react";
import { useWorldFrame } from "@/lib/useWorldFrame";
import { BufferGeometry, CanvasTexture, CatmullRomCurve3, Float32BufferAttribute, Quaternion, SRGBColorSpace, Vector3, Group, Mesh, MeshBasicMaterial } from "three";
import { bullSignPoses, bullSignWidth } from "@/lib/westWorld";
type P=[number,number,number];
type Ring=[number,number,number,number];
const coat="#76452c",dark="#502e20",hoof="#302722",muzzle="#a77a60",horn="#bca77c";
const height=4.55,base=1.45,top=base+height;

// Oval, smoothly tapered cross sections along the animal's length.
// A single loft produces the body silhouette instead of a row of toy-like blocks.
function loft(rings:Ring[],segments=24){
  const positions:number[]=[],indices:number[]=[];
  rings.forEach(([x,y,ry,rz])=>{
    for(let i=0;i<segments;i++){const t=i*Math.PI*2/segments;positions.push(x,y+ry*Math.cos(t),rz*Math.sin(t));}
  });
  for(let j=0;j<rings.length-1;j++)for(let i=0;i<segments;i++){
    const a=j*segments+i,b=j*segments+(i+1)%segments,c=a+segments,d=b+segments;
    indices.push(a,b,c,b,d,c);
  }
  const g=new BufferGeometry();g.setAttribute("position",new Float32BufferAttribute(positions,3));g.setIndex(indices);g.computeVertexNormals();return g;
}
function taperedTube(points:P[],r0:number,r1:number,steps=24,sides=12){
  const curve=new CatmullRomCurve3(points.map(p=>new Vector3(...p)),false,"centripetal");
  const frames=curve.computeFrenetFrames(steps,false),positions:number[]=[],indices:number[]=[];
  for(let i=0;i<=steps;i++){
    const t=i/steps,p=curve.getPointAt(t),r=r1+(r0-r1)*Math.pow(1-t,.82);
    for(let j=0;j<sides;j++){
      const theta=j*2*Math.PI/sides;
      const q=p.clone().addScaledVector(frames.normals[i],Math.cos(theta)*r).addScaledVector(frames.binormals[i],Math.sin(theta)*r);
      positions.push(q.x,q.y,q.z);
    }
  }
  for(let i=0;i<steps;i++)for(let j=0;j<sides;j++){
    const a=i*sides+j,b=i*sides+(j+1)%sides,c=a+sides,d=b+sides;
    indices.push(a,b,c,b,d,c);
  }
  const g=new BufferGeometry();g.setAttribute("position",new Float32BufferAttribute(positions,3));g.setIndex(indices);g.computeVertexNormals();return g;
}
function Oval({p,s,color=coat,rot=[0,0,0]}:{p:P;s:P;color?:string;rot?:P}){
  return <mesh position={p} scale={s} rotation={rot}><sphereGeometry args={[1,20,14]}/><meshStandardMaterial color={color} roughness={.92}/></mesh>;
}
function Muscle({a,b,width,depth=width,color=coat}:{a:P;b:P;width:number;depth?:number;color?:string}){
  const v=new Vector3(b[0]-a[0],b[1]-a[1],b[2]-a[2]),mid=new Vector3(...a).addScaledVector(v,.5),q=new Quaternion().setFromUnitVectors(new Vector3(0,1,0),v.clone().normalize());
  return <mesh position={mid} quaternion={q} scale={[width,v.length()*.67,depth]}><sphereGeometry args={[1,18,12]}/><meshStandardMaterial color={color} roughness={.92}/></mesh>;
}
export type BullMotion={phase:"idle"|"snort"|"run";time:number};
export function BullModel({motion}:{motion?:{current:BullMotion}}={}){
  const headPivot=useRef<Group>(null),tailPivot=useRef<Group>(null);
  const legs=useRef<(Group|null)[]>([]),puffs=useRef<(Mesh|null)[]>([]);
  useWorldFrame(()=>{
    if(!motion)return;
    const {phase,time}=motion.current,run=phase==="run",snort=phase==="snort";
    const stride=time*13.5;
    for(let i=0;i<4;i++){
      const leg=legs.current[i];if(leg)leg.rotation.z=run?Math.sin(stride+(i%2)*.95+(i>=2?Math.PI:0))*(i>=2?.71:.83):snort&&i===1?Math.sin(time*18)*.13:0;
    }
    if(headPivot.current){
      headPivot.current.rotation.z=run?Math.sin(stride)*.075:snort?-.105+Math.sin(time*15)*.045:0;
      headPivot.current.rotation.y=snort?Math.sin(time*8)*.07:0;
    }
    if(tailPivot.current)tailPivot.current.rotation.y=Math.sin(time*7)*(run?.48:.14);
    for(let i=0;i<puffs.current.length;i++){
      const mesh=puffs.current[i];if(!mesh)continue;
      const side=i<4?-1:1,j=i%4;
      const age=time-(j<2?.06:.48)-(j%2)*.095;
      const visible=snort&&age>=0&&age<.48;
      mesh.visible=visible;
      if(visible){
        const t=age/.48;
        mesh.position.set(-3.87-t*.95,1.48+t*.29,side*(.25+t*.14));
        mesh.scale.setScalar(.075+t*.23);
        (mesh.material as MeshBasicMaterial).opacity=.60*(1-t);
      }
    }
  });
  const body=useMemo(()=>loft([
    [-2.75,2.03,.02,.02],[-2.5,2.10,.43,.46],[-2.2,2.20,.70,.60],[-1.65,2.35,.95,.78],
    [-1.0,2.40,.98,.83],[-.40,2.29,.87,.81],[.38,2.20,.77,.75],[1.1,2.20,.82,.73],
    [1.72,2.22,.88,.76],[2.25,2.21,.79,.70],[2.69,2.20,.53,.48],[2.88,2.21,.03,.03]
  ]),[]);
  const head=useMemo(()=>loft([
    [-3.95,1.33,.09,.10],[-3.8,1.39,.25,.33],[-3.52,1.51,.34,.37],[-3.23,1.83,.49,.41],
    [-2.96,2.04,.57,.50],[-2.65,2.17,.49,.50],[-2.37,2.16,.29,.31],[-2.2,2.13,.03,.03]
  ]),[]);
  const horns=useMemo(()=>[-1,1].map(side=>taperedTube([
    [-2.88,2.46,side*.35],[-3.01,2.58,side*.64],[-3.31,2.55,side*.87],
    [-3.68,2.59,side*1.04],[-4.06,2.79,side*1.09],[-4.32,3.06,side*1.03]
  ],.19,.012)),[]);
  const tail=useMemo(()=>taperedTube([[2.51,2.57,0],[2.91,2.67,0],[3.35,2.42,.05],[3.75,1.94,.12],[4.12,1.76,.2]],.13,.05,22,10),[]);
  useEffect(()=>()=>{body.dispose();head.dispose();horns.forEach(g=>g.dispose());tail.dispose();},[body,head,horns,tail]);
  return <group>
    <mesh geometry={body}><meshStandardMaterial color={coat} roughness={.92}/></mesh>
    <group ref={headPivot} position={[-2.35,2.13,0]}><group position={[2.35,-2.13,0]}>
    <mesh geometry={head}><meshStandardMaterial color={coat} roughness={.94}/></mesh>
    <Oval p={[-3.74,1.40,0]} s={[.33,.24,.35]} color={muzzle} rot={[0,0,.49]}/>
    <Oval p={[-2.35,1.67,0]} s={[.55,.53,.43]} color={dark} rot={[0,0,.35]}/>
    {[-1,1].map((side,i)=><group key={side}>
      <mesh geometry={horns[i]}><meshStandardMaterial color={horn} roughness={.76}/></mesh>
      <Oval p={[-2.65,2.32,side*.61]} s={[.29,.14,.27]} color={coat} rot={[side*.22,0,-.22]}/>
      <Oval p={[-2.66,2.33,side*.78]} s={[.18,.075,.13]} color="#a57559"/>
      <Oval p={[-3.16,1.97,side*.407]} s={[.11,.074,.045]} color="#2c211a" rot={[0,0,-.4]}/>
      <Oval p={[-3.20,1.981,side*.44]} s={[.033,.029,.017]} color="#d6b18b"/>
      <Oval p={[-3.88,1.48,side*.24]} s={[.085,.045,.048]} color={dark}/>
    </group>)}
    {motion&&Array.from({length:8},(_,i)=><mesh key={i} ref={m=>{puffs.current[i]=m;}} visible={false}>
      <sphereGeometry args={[1,9,7]}/><meshBasicMaterial color="#e1ded1" transparent opacity={0} depthWrite={false}/>
    </mesh>)}
    </group></group>
    {/* All four feet rest on the sculpture's top platform. The far legs
        are staggered to give a recognizable, muscular charging profile. */}
    {([-1,1] as const).map(side=>{
      const z=side*.48;
      const f:P=side===-1?[-1.94,.11,z]:[-2.44,.11,z],fk:P=side===-1?[-1.54,.90,z]:[-1.87,.87,z];
      const h:P=side===-1?[2.92,.11,z]:[2.18,.11,z],hk:P=side===-1?[2.54,.90,z]:[1.87,.90,z];
      return <group key={side}>
        <group ref={g=>{legs.current[side===-1?0:1]=g;}} position={[-1.60,2.24,z*.87]}><group position={[1.60,-2.24,-z*.87]}>
          <Muscle a={[-1.60,2.24,z*.87]} b={fk} width={.32} depth={.31}/>
          <Muscle a={fk} b={f} width={.14} depth={.14} color={dark}/>
          <Oval p={f} s={[.25,.12,.18]} color={hoof}/>
        </group></group>
        <group ref={g=>{legs.current[side===-1?2:3]=g;}} position={[1.94,2.31,z*.87]}><group position={[-1.94,-2.31,-z*.87]}>
          <Muscle a={[1.94,2.31,z*.87]} b={hk} width={.40} depth={.34}/>
          <Muscle a={hk} b={h} width={.15} depth={.14} color={dark}/>
          <Oval p={h} s={[.25,.12,.18]} color={hoof}/>
        </group></group>
      </group>;
    })}
    <group ref={tailPivot} position={[2.51,2.57,0]}><group position={[-2.51,-2.57,0]}>
    <mesh geometry={tail}><meshStandardMaterial color={dark} roughness={.92}/></mesh>
    <Oval p={[4.08,1.72,.2]} s={[.29,.13,.12]} color={dark} rot={[0,0,-.32]}/>
    </group></group>
  </group>;
}
function signTexture(){
  const canvas=document.createElement("canvas");canvas.width=2048;canvas.height=970;
  const c=canvas.getContext("2d")!,w=canvas.width,h=canvas.height;
  const bg=c.createLinearGradient(0,0,0,h);bg.addColorStop(0,"#ffdb4f");bg.addColorStop(1,"#ffc21d");c.fillStyle=bg;c.fillRect(0,0,w,h);
  c.lineWidth=20;c.strokeStyle="#28251b";c.strokeRect(21,21,w-42,h-42);
  c.fillStyle="#191914";c.textBaseline="middle";c.textAlign="center";
  const center=(text:string,y:number,size:number)=>{c.font="900 "+size+"px Arial, sans-serif";c.fillText(text,w/2,y,w-100);};
  center("BULL ON THE LOOSE",130,160);
  center("EMERGENCY SURVIVAL PROCEDURE",272,83);
  c.textAlign="left";c.font="bold 81px Arial, sans-serif";
  for(const [i,line] of ["1. Protect your crypto.","2. Protect your beer and snacks.","3. Protect your family, if time permits."].entries())c.fillText(line,125,412+i*105,w-245);
  c.textAlign="center";center("KNOW YOUR PRIORITIES.",785,104);
  center("Bluff Department of Questionable Safety",894,61);
  const map=new CanvasTexture(canvas);map.colorSpace=SRGBColorSpace;map.anisotropy=8;return map;
}

export default function BullHighwaySign(){
  const map=useMemo(signTexture,[]);useEffect(()=>()=>map.dispose(),[map]);
  return <FlightObstacleGroup><group>{bullSignPoses.map((pose,i)=><group key={i} position={[pose.x,0,pose.z]} rotation={[0,pose.yaw,0]}>
    {/* Support legs deliberately behind the board. Their front edges never
        cross the lettering plane; only the lower legs show below the frame. */}
    {[-3.42,3.42].map(x=><group key={x}>
      <mesh position={[x,.14,-.52]}><boxGeometry args={[.85,.28,.79]}/><meshStandardMaterial color="#80827d"/></mesh>
      <mesh position={[x,2.86,-.52]}><boxGeometry args={[.29,5.72,.40]}/><meshStandardMaterial color="#4a504e" metalness={.5} roughness={.78}/></mesh>
    </group>)}
    <mesh position={[0,base+height/2,0]}><boxGeometry args={[bullSignWidth+.14,height+.14,.32]}/><meshStandardMaterial color="#292a24" roughness={.89}/></mesh>
    {/* Plain galvanized backing and rear mounting rails, no reverse lettering. */}
    <mesh position={[0,base+height/2,-.184]}><boxGeometry args={[bullSignWidth-.13,height-.12,.045]}/><meshStandardMaterial color="#777e7c" metalness={.55} roughness={.76}/></mesh>
    {[base+.55,top-.50].map(y=><mesh key={y} position={[0,y,-.27]}><boxGeometry args={[bullSignWidth-.34,.17,.19]}/><meshStandardMaterial color="#515754" metalness={.45} roughness={.75}/></mesh>)}
    <mesh position={[0,top+.015,0]}><boxGeometry args={[bullSignWidth+.24,.18,2.7]}/><meshStandardMaterial color="#3b3830" roughness={.88}/></mesh>
    <mesh position={[0,base+height/2,.177]}><planeGeometry args={[bullSignWidth,height]}/><meshBasicMaterial map={map} toneMapped={false}/></mesh>
    {[-3.2,0,3.2].map(x=><group key={x} position={[x,top-.17,.36]}>
      <mesh><boxGeometry args={[.50,.24,.42]}/><meshStandardMaterial color="#49483d"/></mesh>
      <mesh position={[0,-.100,.02]}><boxGeometry args={[.40,.035,.34]}/><meshBasicMaterial color="#fff0b4" toneMapped={false}/></mesh>
    </group>)}
    <group position={[0,top+.035,0]}><BullModel/></group>
  </group>)}</group></FlightObstacleGroup>;
}
