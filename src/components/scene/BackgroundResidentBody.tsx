"use client";

import { useFrame } from "@react-three/fiber";
import { useRef, type RefObject } from "react";
import { BoxGeometry, SphereGeometry, TorusGeometry, CylinderGeometry, MeshStandardMaterial, Group, Vector3, Quaternion } from "three";
import { pedestrianResidents, type BackgroundId } from "@/lib/townPedestrians";

type Vec=[number,number,number];
type Limbs={id:BackgroundId;leftLeg:RefObject<Group|null>;rightLeg:RefObject<Group|null>;leftArm:RefObject<Group|null>;rightArm:RefObject<Group|null>;highway?:{shirt:string;speed:RefObject<number>;plain?:boolean;hitchhiker?:boolean}};
// One set of low-poly shapes and a shared palette, reused by all seven residents.
const sphere=new SphereGeometry(1,10,7),cube=new BoxGeometry(1,1,1);
const wheel=new TorusGeometry(.31,.044,6,20),tube=new CylinderGeometry(1,1,1,6);
const materials=new Map<string,MeshStandardMaterial>();
function material(color:string){
  let m=materials.get(color);
  if(!m){m=new MeshStandardMaterial({color,roughness:.85});materials.set(color,m);}
  return m;
}
function Ball({p,s,c,r}:{p:Vec;s:Vec;c:string;r?:Vec}){
  return <mesh geometry={sphere} material={material(c)} position={p} scale={s} rotation={r}/>;
}
function Block({p,s,c,r}:{p:Vec;s:Vec;c:string;r?:Vec}){
  return <mesh geometry={cube} material={material(c)} position={p} scale={s} rotation={r}/>;
}
function Beam({a,b,r,c}:{a:Vec;b:Vec;r:number;c:string}){
  const from=new Vector3(...a),to=new Vector3(...b),d=to.clone().sub(from);
  const q=new Quaternion().setFromUnitVectors(new Vector3(0,1,0),d.clone().normalize());
  return <mesh geometry={tube} material={material(c)} position={from.add(to).multiplyScalar(.5)} quaternion={q} scale={[r,d.length(),r]}/>;
}
const looks:Record<BackgroundId,{skin:string;hair:string;shirt:string;pants:string;shoes:string;width:number;head:number;hip:number}> = {
  jogger:{skin:"#d8a37e",hair:"#412e27",shirt:"#c83e35",pants:"#293e79",shoes:"#e8e8e1",width:.18,head:1.59,hip:.76},
  drunk:{skin:"#c49b7c",hair:"#9e633b",shirt:"#646a43",pants:"#57504a",shoes:"#45372c",width:.19,head:1.53,hip:.70},
  dogWalker:{skin:"#be805c",hair:"#322a26",shirt:"#247e81",pants:"#61717c",shoes:"#d1cbc3",width:.175,head:1.53,hip:.73},
  cyclist:{skin:"#d7a786",hair:"#573b29",shirt:"#b5cb39",pants:"#323a43",shoes:"#505860",width:.175,head:1.83,hip:1.02},
  businessman:{skin:"#ac7655",hair:"#2d2824",shirt:"#343d58",pants:"#343d58",shoes:"#2a2524",width:.195,head:1.65,hip:.8},
  pensioner:{skin:"#d3a98e",hair:"#d0cdbe",shirt:"#b39b6c",pants:"#665b52",shoes:"#44352d",width:.18,head:1.48,hip:.69},
  shopper:{skin:"#d59c81",hair:"#8a4b35",shirt:"#a55c88",pants:"#366a70",shoes:"#41404b",width:.19,head:1.56,hip:.74},
};
function Bike({roadSpeed}:{roadSpeed?:RefObject<number>}){
  const fw=useRef<Group>(null),bw=useRef<Group>(null);
  useFrame((_,dt)=>{
    const speed=roadSpeed?roadSpeed.current:(pedestrianResidents.cyclist.moving?3.2:0);
    if(!speed)return;
    const spin=speed*Math.min(dt,.08)/.31;
    if(fw.current)fw.current.rotation.x+=spin;
    if(bw.current)bw.current.rotation.x+=spin;
  });
  const metal="#d4d8d6",frame="#da642d";
  return <group>
    {[-.48,.48].map((z,i)=><group key={z} position={[0,.355,z]} ref={i?fw:bw}>
      <mesh geometry={wheel} material={material("#25272a")} rotation={[0,Math.PI/2,0]}/>
      <Ball p={[0,0,0]} s={[.071,.047,.047]} c={metal}/>
      {[0,Math.PI/3,2*Math.PI/3].map(a=><Block key={a} p={[0,0,0]} s={[.013,.59,.013]} r={[a,0,0]} c={metal}/>)}
    </group>)}
    <Beam a={[0,.355,-.48]} b={[0,.83,-.14]} r={.032} c={frame}/>
    <Beam a={[0,.83,-.14]} b={[0,.89,.36]} r={.033} c={frame}/>
    <Beam a={[0,.45,-.05]} b={[0,.89,.36]} r={.033} c={frame}/>
    <Beam a={[0,.45,-.05]} b={[0,.83,-.14]} r={.03} c={frame}/>
    <Beam a={[0,.355,-.48]} b={[0,.45,-.05]} r={.03} c={frame}/>
    <Beam a={[0,.355,.48]} b={[0,.99,.35]} r={.028} c={metal}/>
    <Beam a={[0,.99,.35]} b={[0,1.18,.43]} r={.025} c={metal}/>
    <Beam a={[-.24,1.18,.43]} b={[.24,1.18,.43]} r={.024} c="#393b3d"/>
    <Block p={[0,.91,-.14]} s={[.19,.06,.26]} c="#24272a"/>
  </group>;
}
function Dog(){
  const legs=useRef<Group>(null),phase=useRef(0);
  useFrame((_,dt)=>{
    if(pedestrianResidents.dogWalker.moving)phase.current+=Math.min(dt,.08)*9;
    if(legs.current)legs.current.children.forEach((leg,i)=>{leg.rotation.x=pedestrianResidents.dogWalker.moving?Math.sin(phase.current+(i%2?Math.PI:0))*.4:0;});
  });
  return <group position={[.49,0,.10]}>
    <Ball p={[0,.29,.06]} s={[.105,.113,.23]} c="#bc8c56"/>
    <Ball p={[0,.40,.252]} s={[.104,.105,.12]} c="#bc8c56"/>
    <Ball p={[0,.36,.338]} s={[.071,.06,.071]} c="#d5a77c"/>
    <Ball p={[0,.37,.396]} s={[.035,.026,.02]} c="#292726"/>
    {[-1,1].map(s=><group key={s}><Ball p={[s*.075,.433,.22]} s={[.045,.090,.048]} r={[0,0,-s*.32]} c="#775032"/><Ball p={[s*.045,.423,.337]} s={[.014,.017,.009]} c="#252525"/></group>)}
    <group ref={legs}>{[-1,1].flatMap(side=>[-.08,.18].map(z=><group key={side+":"+z} position={[side*.065,.235,z]}><Ball p={[0,-.103,0]} s={[.034,.112,.034]} c="#b2804c"/><Ball p={[0,-.202,.02]} s={[.042,.031,.054]} c="#d5a77c"/></group>))}</group>
    <Beam a={[0,.32,-.14]} b={[0,.47,-.31]} r={.029} c="#9b693c"/>
    <Ball p={[0,.337,.218]} s={[.111,.035,.08]} c="#bc4141"/>
  </group>;
}
export default function BackgroundResidentBody({id,leftLeg,rightLeg,leftArm,rightArm,highway}:Limbs){
  const l=highway?{...looks[id],shirt:highway.shirt}:looks[id],bike=id==="cyclist",runner=id==="jogger",dog=id==="dogWalker",old=id==="pensioner",drunk=id==="drunk",business=id==="businessman",shop=id==="shopper"&&!highway?.plain;
  const h=l.head,shoulder=h-.31,hip=l.hip,torso=(h-.31+hip)/2,legLength=bike ? .49:hip-.10;
  return <group dispose={null}>
    {bike&&<Bike roadSpeed={highway?.speed}/>}
    {highway?.hitchhiker&&<><Block p={[0,torso,-.17]} s={[.30,.35,.22]} c="#455c52"/><Block p={[0,torso+.13,-.285]} s={[.25,.10,.045]} c="#c2a57a"/></>}
    {[-1,1].map((side,i)=><group key={side} ref={i?rightLeg:leftLeg} position={[side*.088,hip,bike ? -.06:0]}>
      <Ball p={[0,-legLength*.26,0]} s={[.064,legLength*.31,.067]} c={l.pants}/>
      <Ball p={[0,-legLength*.70,0]} s={[.051,legLength*.29,.054]} c={runner?l.skin:l.pants}/>
      {runner&&<Ball p={[0,-legLength*.93,0]} s={[.052,.073,.055]} c="#eae9e4"/>}
      <Ball p={[0,-legLength,.047]} s={[.075,.049,.12]} c={l.shoes}/>
    </group>)}
    <Ball p={[0,hip+.045,bike?-.04:0]} s={[l.width*.86,.13,.10]} c={l.pants}/>
    <Ball p={[0,torso+.035,bike ? .04:0]} s={[l.width,(shoulder-hip)/2+.12,.12]} c={l.shirt} r={bike?[.22,0,0]:undefined}/>
    <Ball p={[0,shoulder,bike ? .095:0]} s={[l.width,.09,.105]} c={l.shirt}/>
    {[-1,1].map((side,i)=><group key={side} ref={i?rightArm:leftArm} position={[side*(l.width-.012),shoulder,bike ? .09:0]} rotation={[bike?-1.06:runner?-.64:0,0,side*.14]}>
      <Ball p={[side*.024,-.115,0]} s={[.060,.15,.06]} c={runner?l.skin:l.shirt}/>
      <Ball p={[side*.026,-.28,.027]} s={[.049,.12,.051]} c={runner?l.skin:l.shirt} r={runner?[-.8,0,0]:undefined}/>
      <Ball p={[side*.028,-.372,runner ? .078:.041]} s={[.043,.062,.044]} c={l.skin}/>
      {business&&side===1&&<group position={[.04,-.39,.05]}><Block p={[0,-.14,0]} s={[.25,.21,.11]} c="#4a3026"/><Block p={[0,-.014,0]} s={[.095,.028,.03]} c="#382b25"/></group>}
      {shop&&side===1&&<group position={[.045,-.39,.045]}><Block p={[0,-.15,0]} s={[.23,.26,.12]} c="#c8956c"/><Beam a={[-.07,-.045,0]} b={[0,.0,0]} r={.012} c="#77563b"/><Beam a={[0,0,0]} b={[.07,-.045,0]} r={.012} c="#77563b"/></group>}
      {drunk&&side===1&&<Block p={[.035,-.41,.055]} s={[.10,.19,.095]} c="#c39b66" r={[.18,0,0]}/>}
      {old&&side===1&&<Beam a={[.032,-.36,.041]} b={[.043,-.36-(shoulder-.36),.14]} r={.022} c="#795a38"/>}
    </group>)}
    <Ball p={[0,h-.135,bike ? .10:.015]} s={[.061,.095,.061]} c={l.skin}/>
    <group position={[0,h,bike ? .11:.018]}>
      <Ball p={[0,0,0]} s={[.123,.155,.12]} c={l.skin}/>
      <Ball p={[0,.100,-.014]} s={[.128,.084,.127]} c={l.hair}/>
      {[-1,1].map(s=><group key={s}><Ball p={[s*.12,-.013,0]} s={[.021,.036,.024]} c={l.skin}/><Ball p={[s*.052,.020,.109]} s={[.024,.018,.009]} c="#f2ece0"/><Ball p={[s*.052,.019,.118]} s={[.010,.013,.006]} c="#393330"/></group>)}
      <Ball p={[0,-.010,.124]} s={[.024,.030,.025]} c={l.skin}/>
      <Ball p={[0,-.058,.105]} s={[.033,.008,.008]} c="#83574f"/>
      {runner&&<Ball p={[0,.061,0]} s={[.131,.026,.129]} c="#f3da42"/>}
      {bike&&<><Ball p={[0,.105,-.016]} s={[.151,.102,.146]} c="#f38d22"/><Ball p={[0,.177,-.019]} s={[.05,.035,.113]} c="#3d4148"/></>}
      {dog&&<Ball p={[0,-.065,-.116]} s={[.062,.135,.060]} c={l.hair}/>}
      {shop&&<><Ball p={[-.105,-.037,-.045]} s={[.048,.131,.066]} c={l.hair}/><Ball p={[.105,-.037,-.045]} s={[.048,.131,.066]} c={l.hair}/></>}
      {old&&<><Ball p={[-.063,-.036,.105]} s={[.045,.018,.023]} c="#ddd3cb"/><Ball p={[.063,-.036,.105]} s={[.045,.018,.023]} c="#ddd3cb"/><Ball p={[0,.106,-.024]} s={[.151,.066,.134]} c="#69604c"/><Block p={[0,.059,.111]} s={[.20,.022,.095]} c="#69604c"/></>}
      {drunk&&<><Ball p={[0,-.08,.061]} s={[.096,.064,.056]} c="#a66b40"/><Ball p={[0,.10,-.016]} s={[.142,.071,.132]} c="#595a4b"/><Block p={[0,.06,.113]} s={[.21,.023,.115]} c="#595a4b" r={[0,0,.12]}/></>}
    </group>
    {business&&<><Block p={[0,shoulder-.04,.123]} s={[.103,.15,.02]} c="#e8e7db"/><Block p={[0,torso+.075,.14]} s={[.028,.20,.018]} c="#a33e3d"/></>}
    {dog&&<><Dog/><Beam a={[.235,shoulder-.37,.07]} b={[.49,.34,.32]} r={.009} c="#4a3630"/></>}
    {shop&&<Block p={[0,torso+.08,.124]} s={[.24,.031,.012]} c="#e0a3bc"/>}
  </group>;
}
