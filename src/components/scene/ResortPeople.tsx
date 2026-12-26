"use client";

import { useWorldFrame } from "@/lib/useWorldFrame";
import { useRef, type RefObject } from "react";
import { BoxGeometry, SphereGeometry, MeshStandardMaterial, Group } from "three";
import { casinoFrontWalkway } from "@/lib/resortHighway";
import { casinoX, front } from "@/lib/casino";
import { golfHeight } from "@/lib/golf";
import { golferMotion } from "@/lib/golfNpcRoutes";

type Vec = [number, number, number];
type Look = { skin: string; hair: string; top: string; pants: string; shoes: string; cap?: string; longHair?: boolean };
const sphere = new SphereGeometry(1, 9, 6), box = new BoxGeometry(1, 1, 1);
const palette = new Map<string, MeshStandardMaterial>();
function mat(c: string) {
  let m = palette.get(c);
  if (!m) { m = new MeshStandardMaterial({ color: c, roughness: .85 }); palette.set(c, m); }
  return m;
}
function Ball({ p, s, c }: { p: Vec; s: Vec; c: string }) {
  return <mesh geometry={sphere} material={mat(c)} position={p} scale={s} />;
}
function Block({ p, s, c, r }: { p: Vec; s: Vec; c: string; r?: Vec }) {
  return <mesh geometry={box} material={mat(c)} position={p} scale={s} rotation={r} />;
}
const visitors: Look[] = [
  { skin: "#c58b65", hair: "#392d25", top: "#294861", pants: "#37353d", shoes: "#272727" },
  { skin: "#d4aa87", hair: "#8b442e", top: "#863e65", pants: "#51455c", shoes: "#382d29", longHair: true },
  { skin: "#8e603e", hair: "#292627", top: "#c99848", pants: "#414f45", shoes: "#322d28", cap: "#60513b" },
];
const golfers: Look[] = [
  { skin: "#cf9c76", hair: "#71533a", top: "#c65b3b", pants: "#d4c7a4", shoes: "#eeeee0", cap: "#f3eee0" },
  { skin: "#a16d48", hair: "#252321", top: "#397586", pants: "#535b62", shoes: "#e4e6dd", cap: "#253d4c", longHair: true },
  { skin: "#dfb698", hair: "#777474", top: "#e1c45e", pants: "#66774f", shoes: "#ecebe2", cap: "#636f40" },
];
function Head({ l }: { l: Look }) {
  return <group position={[0, 1.57, .012]}>
    <Ball p={[0, 0, 0]} s={[.126, .155, .124]} c={l.skin}/>
    <Ball p={[0, .10, -.023]} s={[.132, .087, .131]} c={l.hair}/>
    {l.longHair && <Ball p={[0, -.072, -.105]} s={[.105, .169, .062]} c={l.hair}/>}
    {[-1, 1].map(s => <group key={s}><Ball p={[s*.118, -.008, 0]} s={[.023,.036,.024]} c={l.skin}/><Ball p={[s*.045,.019,.117]} s={[.019,.015,.008]} c="#312a28"/></group>)}
    <Ball p={[0,-.014,.127]} s={[.025,.027,.025]} c={l.skin}/>
    {l.cap && <><Ball p={[0,.10,-.005]} s={[.145,.086,.146]} c={l.cap}/><Block p={[0,.065,.13]} s={[.205,.024,.16]} c={l.cap}/></>}
  </group>;
}
function Torso({ l }: { l: Look }) {
  return <><Ball p={[0,.80,0]} s={[.16,.13,.104]} c={l.pants}/><Ball p={[0,1.10,0]} s={[.19,.30,.125]} c={l.top}/><Ball p={[0,1.40,0]} s={[.06,.095,.059]} c={l.skin}/><Head l={l}/></>;
}
type Limbs = { leftLeg: RefObject<Group|null>; rightLeg: RefObject<Group|null>; leftArm: RefObject<Group|null>; rightArm: RefObject<Group|null> };
function Walker({ l, leftLeg, rightLeg, leftArm, rightArm }: { l: Look } & Limbs) {
  return <>
    <Torso l={l}/>
    {[-1,1].map((s,i)=><group key={s}>
      <group ref={i?rightLeg:leftLeg} position={[s*.09,.76,0]}>
        <Ball p={[0,-.18,0]} s={[.065,.22,.067]} c={l.pants}/>
        <Ball p={[0,-.49,0]} s={[.053,.22,.054]} c={l.pants}/>
        <Ball p={[0,-.71,.045]} s={[.079,.05,.118]} c={l.shoes}/>
      </group>
      <group ref={i?rightArm:leftArm} position={[s*.19,1.31,0]} rotation={[0,0,s*.12]}>
        <Ball p={[s*.018,-.13,0]} s={[.061,.151,.062]} c={l.top}/>
        <Ball p={[s*.025,-.29,.025]} s={[.052,.121,.051]} c={l.top}/>
        <Ball p={[s*.027,-.39,.035]} s={[.044,.059,.044]} c={l.skin}/>
      </group>
    </group>)}
  </>;
}

// A closed loop uses opposing lanes through the L-shaped walkway and forecourt.
const [a,b] = casinoFrontWalkway;
const cx = (a.minX+a.maxX)/2, cz=(b.minZ+b.maxZ)/2;
const start = a.minZ+1.8;
const route = [
  [cx-.34,start], [cx-.34,cz-.42], [casinoX+.35,cz-.42],
  [casinoX+.35,front-4.6], [casinoX+1.0,front-4.6],
  [casinoX+1.0,cz+.42], [cx+.34,cz+.42], [cx+.34,start],
  [cx-.34,start]
];
const edges = route.slice(1).map((p,i)=>Math.hypot(p[0]-route[i][0],p[1]-route[i][1]));
const total = edges.reduce((s,v)=>s+v,0);
function samplePath(d: number) {
  let i=0;
  while(i<edges.length-1 && d>=edges[i]) d-=edges[i++];
  const from=route[i],to=route[i+1],t=d/edges[i];
  return {x:from[0]+(to[0]-from[0])*t,z:from[1]+(to[1]-from[1])*t,yaw:Math.atan2(to[0]-from[0],to[1]-from[1])};
}
function Visitor({ index }: { index: number }) {
  const root=useRef<Group>(null), body=useRef<Group>(null), leftLeg=useRef<Group>(null), rightLeg=useRef<Group>(null), leftArm=useRef<Group>(null), rightArm=useRef<Group>(null);
  const initial=samplePath(index*total/3);
  useWorldFrame(({clock,camera},dt)=>{
    if(!root.current) return;
    const t=clock.elapsedTime, p=samplePath((index*total/3+t*1.13)%total);
    const g=root.current;
    g.position.set(p.x,.065,p.z);
    g.visible=(camera.position.x-p.x)**2+(camera.position.z-p.z)**2+camera.position.y**2<145**2;
    if(!g.visible)return;
    const angle = Math.atan2(Math.sin(p.yaw-g.rotation.y),Math.cos(p.yaw-g.rotation.y));
    g.rotation.y+=angle*Math.min(1,dt*13);
    const stride=Math.sin(t*7.6+index*2.1);
    if(leftLeg.current)leftLeg.current.rotation.x=stride*.48;
    if(rightLeg.current)rightLeg.current.rotation.x=-stride*.48;
    if(leftArm.current)leftArm.current.rotation.x=-stride*.34;
    if(rightArm.current)rightArm.current.rotation.x=stride*.34;
    if(body.current)body.current.position.y=.018*Math.abs(stride);
  });
  return <group ref={root} position={[initial.x,.065,initial.z]} rotation={[0,initial.yaw,0]} dispose={null}>
    <group ref={body}><Walker l={visitors[index]} leftLeg={leftLeg} rightLeg={rightLeg} leftArm={leftArm} rightArm={rightArm}/></group>
  </group>;
}
export function CasinoVisitors() {
  return <>{visitors.map((_,i)=><Visitor key={i} index={i}/>)}</>;
}

function Golfer({ index }: { index: number }) {
  const l=golfers[index];
  const root=useRef<Group>(null), swing=useRef<Group>(null), upper=useRef<Group>(null), ball=useRef<Group>(null);
  const leftLeg=useRef<Group>(null),rightLeg=useRef<Group>(null), leftArm=useRef<Group>(null), rightArm=useRef<Group>(null), walkingArms=useRef<Group>(null);
  useWorldFrame(({camera},dt)=>{
    if(!root.current||!swing.current||!upper.current||!ball.current||!walkingArms.current)return;
    const p=golferMotion(index);
    // Position is a function of elapsed wall-clock time even when culled,
    // so coming back to the course never restarts the golfers at their tees.
    const g=root.current;
    g.visible=(camera.position.x-p.x)**2+(camera.position.z-p.z)**2+camera.position.y**2<145**2;
    ball.current.visible=p.ballVisible&&(camera.position.x-p.ballX)**2+(camera.position.z-p.ballZ)**2+(camera.position.y-p.ballY)**2<145**2;
    if(ball.current.visible)ball.current.position.set(p.ballX,p.ballY,p.ballZ);
    if(!g.visible)return;
    const stride=p.walking?Math.sin(p.stride):0;
    g.position.set(p.x,golfHeight(p.x,p.z)+.03+.019*Math.abs(stride),p.z);
    // Smooth turns as they walk, but line up to the ball exactly for shots.
    if(p.walking){
      const d=Math.atan2(Math.sin(p.yaw-g.rotation.y),Math.cos(p.yaw-g.rotation.y));
      g.rotation.y+=d*Math.min(1,dt*10);
    }else g.rotation.y=p.yaw;
    if(leftLeg.current)leftLeg.current.rotation.x=stride*.47;
    if(rightLeg.current)rightLeg.current.rotation.x=-stride*.47;
    if(leftArm.current)leftArm.current.rotation.x=-stride*.29;
    if(rightArm.current)rightArm.current.rotation.x=stride*.18;
    walkingArms.current.visible=p.walking;
    swing.current.visible=!p.walking;
    swing.current.rotation.z=p.swing;
    upper.current.rotation.y=p.walking?stride*.035:-p.swing*.21;
  });
  return <group dispose={null}>
    <group ref={root} visible={false}>
      {[-1,1].map((s,i)=><group key={s} ref={i?rightLeg:leftLeg} position={[s*.105,.76,0]}>
        <Ball p={[0,-.18,0]} s={[.071,.22,.071]} c={l.pants}/>
        <Ball p={[0,-.49,0]} s={[.055,.22,.056]} c={l.pants}/>
        <Ball p={[0,-.71,.045]} s={[.081,.05,.123]} c={l.shoes}/>
      </group>)}
      <group ref={upper}><Torso l={l}/>
        <group ref={walkingArms} visible={false}>
          {[-1,1].map((s,i)=><group key={s} ref={i?rightArm:leftArm} position={[s*.19,1.31,0]} rotation={[0,0,s*.12]}>
            <Ball p={[s*.018,-.13,0]} s={[.061,.151,.062]} c={l.top}/>
            <Ball p={[s*.025,-.29,.025]} s={[.052,.121,.051]} c={l.top}/>
            <Ball p={[s*.027,-.39,.035]} s={[.044,.059,.044]} c={l.skin}/>
            {i===1&&<group position={[.03,-.38,.05]} rotation={[-.64,0,-.08]}>
              <Block p={[0,-.39,0]} s={[.025,.81,.025]} c="#b7b9be"/>
              <Block p={[0,-.07,0]} s={[.043,.19,.043]} c="#2e3032"/>
              <Block p={[.047,-.80,0]} s={[.15,.09,.075]} c="#656b70"/>
            </group>}
          </group>)}
        </group>
        <group ref={swing} position={[0,1.31,.13]}>
          {[-1,1].map(s=><group key={s}>
            <Block p={[s*.115,-.17,.105]} s={[.105,.35,.105]} r={[-.53,0,-s*.25]} c={l.top}/>
            <Ball p={[s*.073,-.40,.23]} s={[.049,.15,.055]} c={l.skin}/>
            <Ball p={[s*.035,-.51,.27]} s={[.056,.066,.052]} c={l.skin}/>
          </group>)}
          <Block p={[.035,-.82,.35]} s={[.025,.72,.025]} r={[-.24,0,0]} c="#b7b9be"/>
          <Block p={[.039,-.53,.28]} s={[.045,.18,.045]} r={[-.24,0,0]} c="#2e3032"/>
          <Block p={[.10,-1.18,.435]} s={[.18,.10,.078]} c="#656b70"/>
        </group>
      </group>
    </group>
    <group ref={ball} visible={false}><Ball p={[0,0,0]} s={[.052,.052,.052]} c="#f5f5ed"/></group>
  </group>;
}
export function Golfers() {
  return <>{golfers.map((_,index)=><Golfer key={index} index={index}/>)}</>;
}
