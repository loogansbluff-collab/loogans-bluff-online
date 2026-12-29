"use client";
import {useLayoutEffect,useMemo,useRef} from "react";
import {useFrame,useThree} from "@react-three/fiber";
import {Group,Vector3} from "three";
import {thirdPersonVisual} from "@/lib/thirdPersonCamera";
import {forestSpeechPosition} from "@/lib/forestSpeech";
type Props={position:[number,number,number];text:string;name?:string;detail?:string;tone?:"witch"};
// A screen overlay deliberately uses the render camera, not the hidden
// first-person gameplay camera. It never disappears merely because the
// player is looking down while an encounter is talking.
export default function ForestSpeechBubble({position,text,name,detail,tone}:Props){
  const anchor=useRef<Group>(null),element=useRef<HTMLDivElement|null>(null);
  const {gl}=useThree();
  const world=useMemo(()=>new Vector3(),[]),relative=useMemo(()=>new Vector3(),[]);
  useLayoutEffect(()=>{
    const el=document.createElement("div"),witch=tone==="witch";
    el.setAttribute("role","status");el.setAttribute("aria-live","polite");
    const bg=witch?"#221b31f5":"#192b22f5",border=witch?"#8b7bab":"#6d956d";
    Object.assign(el.style,{position:"fixed",left:"0",top:"0",visibility:"hidden",zIndex:"46",boxSizing:"border-box",width:"min(250px,70vw)",padding:"9px 12px",borderRadius:"10px",border:"2px solid "+border,background:bg,color:"#f2eed5",fontSize:"14px",fontWeight:"600",lineHeight:"1.35",textAlign:"center",boxShadow:"0 3px 10px #0007",pointerEvents:"none"});
    const small=(line:string,after=false)=>{const label=document.createElement("div");label.textContent=line;Object.assign(label.style,{fontSize:"11px",color:"#b5df9d",marginTop:after?"5px":"0",marginBottom:after?"0":"3px"});el.appendChild(label);};
    if(name)small(name);
    const line=document.createElement("div");line.textContent=text;el.appendChild(line);
    if(detail)small(detail,true);
    const tail=document.createElement("span");tail.setAttribute("aria-hidden","true");Object.assign(tail.style,{position:"absolute",width:"10px",height:"10px",bottom:"-7px",left:"calc(50% - 5px)",background:bg,borderRight:"2px solid "+border,borderBottom:"2px solid "+border,transform:"rotate(45deg)"});el.appendChild(tail);
    document.body.appendChild(el);element.current=el;
    return()=>{el.remove();element.current=null;};
  },[text,name,detail,tone]);
  useFrame(({camera})=>{
    const el=element.current;if(!el||!anchor.current)return;
    const view=thirdPersonVisual.renderCamera??camera;
    view.updateMatrixWorld(true);
    anchor.current.getWorldPosition(world);
    relative.copy(world).applyMatrix4(view.matrixWorldInverse);
    const behind=relative.z>=-.05;
    world.project(view);
    const rect=gl.domElement.getBoundingClientRect();
    const loc=forestSpeechPosition(world.x,world.y,behind,rect.width,rect.height,el.offsetWidth,el.offsetHeight);
    el.style.transform=`translate3d(${rect.left+loc.x}px,${rect.top+loc.y}px,0) translate(-50%,calc(-100% - 9px))`;
    el.style.visibility="visible";
  });
  return <group ref={anchor} position={position}/>;
}
