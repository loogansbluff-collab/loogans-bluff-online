"use client";
import { useThree } from "@react-three/fiber";
import { useWorldFrame } from "@/lib/useWorldFrame";
import { useEffect,useRef } from "react";
import { BoxGeometry,CylinderGeometry,MeshStandardMaterial,Group,MathUtils,PerspectiveCamera } from "three";
import { cartCanRotate,cartClear,cartPosition,cartPose,golfCarts,setCartPosition } from "@/lib/golfCartPaths";
import { golfHeight } from "@/lib/golf";
import { isStreetBlocked } from "@/lib/streetCollision";
import { OUTDOOR_VIEW_DISTANCE } from "@/lib/outdoorView";
import { useGameStore } from "@/state/gameStore";
import { townData } from "@/data/town";
import { requestGameMouseLock } from "@/lib/gameMouseLock";

type Vec=[number,number,number];
const box=new BoxGeometry(1,1,1),cylinder=new CylinderGeometry(1,1,1,12);
const materials=new Map<string,MeshStandardMaterial>();
function mat(color:string){let m=materials.get(color);if(!m){m=new MeshStandardMaterial({color,roughness:.78});materials.set(color,m);}return m;}
function Part({p,s,c,r}:{p:Vec;s:Vec;c:string;r?:Vec}){return <mesh geometry={box} material={mat(c)} position={p} scale={s} rotation={r}/>;}
function Cart({id,color}:{id:string;color:string}){
  const root=useRef<Group>(null), wheels=useRef<Group>(null),previous=useRef<{x:number;z:number}|null>(null);
  useWorldFrame(({camera})=>{
    if(!root.current)return;
    const p=cartPose(cartPosition(id)),g=root.current;
    g.position.set(p.x,golfHeight(p.x,p.z)+.10,p.z);g.rotation.y=p.yaw;
    g.visible=(camera.position.x-p.x)**2+(camera.position.z-p.z)**2+camera.position.y**2<150**2;
    if(previous.current&&wheels.current){const d=Math.hypot(p.x-previous.current.x,p.z-previous.current.z);if(d<2)wheels.current.children.forEach(w=>w.rotateY(d/.35));}
    previous.current=p;
  });
  const trim="#f0dfbd",dark="#293234";
  return <group ref={root} visible={false} dispose={null}>
    <Part p={[0,.46,0]} s={[1.75,.28,2.68]} c={dark}/>
    <Part p={[0,.8,.94]} s={[1.88,.51,.85]} c={color}/>
    <Part p={[0,.8,-.96]} s={[1.88,.51,.83]} c={color}/>
    <Part p={[0,.91,.10]} s={[1.55,.23,.70]} c={trim}/>
    <Part p={[0,1.24,.43]} s={[1.55,.65,.16]} c={trim}/>
    <Part p={[0,2.14,0]} s={[2,.16,2.75]} c={trim}/>
    <Part p={[0,2.04,0]} s={[1.97,.08,2.7]} c="#204b40"/>
    <Part p={[0,1.12,-.77]} s={[1.65,.18,.18]} c={dark}/>
    <group position={[-.31,1.31,-.62]} rotation={[-.55,0,0]}>
      <mesh rotation={[Math.PI/2,0,0]}><torusGeometry args={[.19,.028,6,16]}/><meshStandardMaterial color={dark}/></mesh>
      <Part p={[0,0,0]} s={[.32,.035,.04]} c={dark}/>
    </group>
    {[-1,1].map(s=><group key={s}>
      <Part p={[s*.51,.85,-1.38]} s={[.39,.2,.045]} c="#fff9bd"/>
      {[-1,1].map(e=><Part key={e} p={[s*.79,1.48,e*.92]} s={[.065,1.13,.065]} c={dark}/>)}
    </group>)}
    <group ref={wheels}>{[-1,1].flatMap(s=>[-1,1].map(e=><group key={s+":"+e} position={[s*.87,.365,e*.89]} rotation={[0,0,Math.PI/2]}>
      <mesh geometry={cylinder} material={mat("#131d20")} scale={[.35,.29,.35]}/>
      <mesh geometry={cylinder} material={mat("#becac9")} position={[0,-s*.15,0]} scale={[.175,.04,.175]}/>
    </group>))}</group>
  </group>;
}
export function GolfCartFleet(){return <>{golfCarts.map(c=><Cart key={c.id} id={c.id} color={c.color}/>)}</>;}
export default function GolfCartControls(){
  const {camera,gl}=useThree(),id=useGameStore(s=>s.golfCartId);
  const keys=useRef(new Set<string>()),speed=useRef(0),exit=useRef(false),mouse=useRef(0),touch=useRef<{id:number;x:number}|null>(null),ready=useRef(false);
  useEffect(()=>{
    if(!id){useGameStore.setState({mode:"street",golfCartId:null});return;}
    ready.current=true;speed.current=0;exit.current=false;mouse.current=0;
    const p=cartPose(cartPosition(id));camera.position.set(p.x,golfHeight(p.x,p.z)+1.76,p.z);camera.rotation.set(0,p.yaw,0,"YXZ");
    if(camera instanceof PerspectiveCamera){camera.fov=76;camera.near=.10;camera.far=OUTDOOR_VIEW_DISTANCE;camera.updateProjectionMatrix();}
    const down=(e:KeyboardEvent)=>{if(!["KeyW","KeyS","KeyA","KeyD","KeyE","Space"].includes(e.code))return;if(e.target instanceof HTMLElement&&e.target.closest("input,textarea,select,[contenteditable=true]"))return;e.preventDefault();if(e.code==="KeyE"){if(!e.repeat)exit.current=true;return;}keys.current.add(e.code);if(e.isTrusted&&!document.pointerLockElement&&window.matchMedia("(any-pointer: fine)").matches)requestGameMouseLock();};
    const up=(e:KeyboardEvent)=>keys.current.delete(e.code);
    // Match the rental car: pointer lock belongs to the game root, not the canvas.
    const move=(e:MouseEvent)=>{if(document.pointerLockElement&&Number.isFinite(e.movementX))mouse.current+=e.movementX;};
    const reset=()=>{keys.current.clear();speed.current=0;mouse.current=0;touch.current=null;};
    const lock=()=>{if(!document.pointerLockElement)reset();};
    const click=()=>{if(!document.pointerLockElement&&window.matchMedia("(any-pointer: fine)").matches)requestGameMouseLock();};
    const start=(e:TouchEvent)=>{if(e.touches.length===1)touch.current={id:e.touches[0].identifier,x:e.touches[0].clientX};};
    const drag=(e:TouchEvent)=>{const a=touch.current,t=a&&Array.from(e.touches).find(t=>t.identifier===a.id);if(!a||!t)return;e.preventDefault();mouse.current+=(t.clientX-a.x)*1.65;a.x=t.clientX;};
    const end=()=>{touch.current=null;};
    window.addEventListener("keydown",down);window.addEventListener("keyup",up);window.addEventListener("mousemove",move);window.addEventListener("blur",reset);document.addEventListener("pointerlockchange",lock);
    gl.domElement.addEventListener("click",click);gl.domElement.addEventListener("touchstart",start,{passive:true});gl.domElement.addEventListener("touchmove",drag,{passive:false});gl.domElement.addEventListener("touchend",end);gl.domElement.addEventListener("touchcancel",end);
    return ()=>{ready.current=false;reset();window.removeEventListener("keydown",down);window.removeEventListener("keyup",up);window.removeEventListener("mousemove",move);window.removeEventListener("blur",reset);document.removeEventListener("pointerlockchange",lock);gl.domElement.removeEventListener("click",click);gl.domElement.removeEventListener("touchstart",start);gl.domElement.removeEventListener("touchmove",drag);gl.domElement.removeEventListener("touchend",end);gl.domElement.removeEventListener("touchcancel",end);};
  },[id,camera,gl]);
  useWorldFrame((_,delta)=>{
    if(!id||!ready.current)return;
    const dt=Math.min(delta,.09),k=keys.current;let pos=cartPosition(id);
    const p=cartPose(pos);
    if(exit.current){exit.current=false;speed.current=0;
      const q=[2.15,-2.15,2.65,-2.65].map(s=>({x:p.x+s*Math.cos(p.yaw),z:p.z-s*Math.sin(p.yaw)})).find(q=>!isStreetBlocked(q.x,q.z));
      if(q){useGameStore.setState({mode:"street",golfCartId:null,streetEntry:[q.x,townData.streetSpawn[1],q.z],streetEntryYaw:Math.atan2(q.x-p.x,q.z-p.z)});return;}
    }
    const steer=(k.has("KeyA")?1:0)-(k.has("KeyD")?1:0);
    const mouseTurn=MathUtils.clamp(-mouse.current*.0026,-.6,.6);mouse.current=0;
    const target=k.has("Space")?0:k.has("KeyW")&&!k.has("KeyS")?7.8:k.has("KeyS")&&!k.has("KeyW")?(speed.current>.35?0:-3):0;
    const rate=k.has("Space")?22:target===0?15:target>0?4.5:6;
    speed.current+=MathUtils.clamp(target-speed.current,-rate*dt,rate*dt);
    if(Math.abs(speed.current)<.025)speed.current=0;
    const turn=mouseTurn+steer*(speed.current<-.08?-1:1)*Math.min(2.5,1.2+Math.abs(speed.current)*.18)*dt;
    // Direct mouse yaw just like the road cars, with movement blocked at the pathway boundary.
    const n=Math.max(1,Math.ceil(Math.abs(turn)/.05));
    for(let i=0;i<n;i++){
      const next={...pos,yaw:pos.yaw+turn/n};
      if(!cartCanRotate(next,id))break;
      pos=next;
    }
    const count=Math.max(1,Math.ceil(Math.abs(speed.current)*dt/.10));
    for(let i=0;i<count&&speed.current!==0;i++){
      const d=speed.current*dt/count;
      const next={x:pos.x-Math.sin(pos.yaw)*d,z:pos.z-Math.cos(pos.yaw)*d,yaw:pos.yaw};
      if(!cartClear(next,id)){speed.current=0;break;}
      pos=next;
    }
    setCartPosition(id,pos);
    const q=cartPose(pos),y=golfHeight(q.x,q.z)+1.76;
    camera.position.set(q.x-.25*Math.cos(q.yaw),y,q.z+.25*Math.sin(q.yaw));
    camera.rotation.set(0,q.yaw,0,"YXZ");camera.updateMatrixWorld();
    useGameStore.getState().setPlayerPosition([q.x,y,q.z]);
  },-1);
  return null;
}
