"use client";
import { useFrame } from "@react-three/fiber";
import { useRef } from "react";
import { useGameStore } from "@/state/gameStore";

// Scene objects get one stationary pose when the visitor enters the panorama.
// Subsequent demand-driven redraws (compass, resize, textures) must not
// advance doors, pedestrians, waves or other simulation. Playing restores
// the original frame callback and delta, without remounting the world.
export function useWorldFrame(callback:Parameters<typeof useFrame>[0],priority?:number){
  const previewDrawn=useRef(false);
  useFrame((state,delta,frame)=>{
    if(useGameStore.getState().mode==="aerial"){
      if(previewDrawn.current)return;
      previewDrawn.current=true;
      callback(state,0,frame);
      return;
    }
    previewDrawn.current=false;
    callback(state,delta,frame);
  },priority);
}
