"use client";
import {useEffect,useMemo,useRef} from "react";
import {useFrame,useThree} from "@react-three/fiber";
import {Group,Raycaster,Vector2,Vector3} from "three";
import {CAVE_CATALOG} from "@/lib/playerInventory";
import {GOLD_DEN_CHUNKS,goldCaveEyeView,type GoldDen} from "@/lib/westGoldTrail";
import {goldCaveItemPlacement} from "@/lib/goldCaveItemPlacement";
import {COLLECTIBLE_SHAKE_MS,collectibleShakeOffset} from "@/lib/collectibleShake";
import {useGameStore} from "@/state/gameStore";
import {buildCaveModel} from "./caveModels";

export function CaveItemModel({model}:{model:number}){
  const geometry=useMemo(()=>buildCaveModel(model),[model]);
  useEffect(()=>()=>geometry.dispose(),[geometry]);
  return <mesh geometry={geometry}><meshStandardMaterial vertexColors roughness={.65} flatShading/></mesh>;
}
export default function GoldCaveCollectible({den}:{den:GoldDen}){
  const number=GOLD_DEN_CHUNKS.indexOf(Number(den.id.slice(5)))+1;
  const item=CAVE_CATALOG[number-1];
  const placement=useMemo(()=>goldCaveItemPlacement(den,number),[den,number]);
  const root=useRef<Group>(null),shaking=useRef<Group>(null),start=useRef<number|null>(null);
  const {camera,scene}=useThree();
  useEffect(()=>{
    const ray=new Raycaster(),center=new Vector2(),origin=new Vector3(),aim=new Vector3(),direction=new Vector3();
    const hit=(event:Event)=>{
      const state=useGameStore.getState(),detail=(event as CustomEvent).detail;
      if(!item||!root.current||state.mode!=="street"||state.walkingView!=="first"||detail?.character!==state.testCharacter||(detail.side!==-1&&detail.side!==1))return;
      if(!goldCaveEyeView(camera.position.x,camera.position.z,true)||Math.abs(camera.position.x-den.x)>2.7||camera.position.z>den.z+2.9||Math.abs(camera.position.y-den.y)>3.5)return;
      camera.updateMatrixWorld();root.current.updateWorldMatrix(true,true);
      ray.setFromCamera(center,camera);ray.far=2.8;
      const direct=ray.intersectObject(root.current,true)[0];
      camera.getWorldPosition(origin);camera.getWorldDirection(direction);
      aim.set(placement.x,placement.y+.27,placement.z);
      if(direct)aim.copy(direct.point);
      const offset=aim.clone().sub(origin),distance=offset.length();
      if(distance<.01||distance>2.8||(!direct&&offset.clone().normalize().dot(direction)<.965))return;
      ray.set(origin,offset.normalize());ray.far=distance-.035;
      if(ray.intersectObjects(scene.children,true).some(h=>{
        let node:typeof h.object|null=h.object;
        while(node){if(node===root.current||!node.visible)return false;node=node.parent;}
        return true;
      }))return;
      start.current=performance.now();
      state.requestCollection(item.source,{character:detail.character,side:detail.side});
    };
    window.addEventListener("loogans-tool-impact",hit);
    return()=>window.removeEventListener("loogans-tool-impact",hit);
  },[camera,scene,den,item,placement]);
  useFrame(()=>{
    if(start.current===null||!shaking.current)return;
    const elapsed=performance.now()-start.current;
    shaking.current.position.set(...collectibleShakeOffset(elapsed));
    if(elapsed>=COLLECTIBLE_SHAKE_MS)start.current=null;
  });
  if(!item)return null;
  return <group ref={root} position={[placement.x,placement.y,placement.z]}><group ref={shaking}><CaveItemModel model={item.model}/></group></group>;
}
