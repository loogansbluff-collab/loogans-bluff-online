"use client";

import { OUTDOOR_VIEW_DISTANCE } from "@/lib/outdoorView";

import { useFrame, useThree } from "@react-three/fiber";
import { useEffect } from "react";
import { useGameStore } from "@/state/gameStore";

const LANDING_TARGET: [number, number, number] = [0, 0, 32];
// Elevated panorama, tilted just below the horizon so the entire surrounding world is visible as the compass rotates.
const CAMERA_HEIGHT = 48;
const CAMERA_SOUTH_OFFSET = 64;
const LOOK_DISTANCE = 220;
export const AERIAL_FOV = 60;
export const AERIAL_FAR = OUTDOOR_VIEW_DISTANCE;
export const AERIAL_START: [number, number, number] = [LANDING_TARGET[0], CAMERA_HEIGHT, LANDING_TARGET[2] + CAMERA_SOUTH_OFFSET];
export const AERIAL_TARGET: [number, number, number] = [AERIAL_START[0], 0, AERIAL_START[2] - LOOK_DISTANCE];

// Visitor panorama: the compass rotates the view, but the camera never translates.
export default function AerialControls() {
  const { camera, invalidate } = useThree();
  // The DOM compass updates Zustand, not the Canvas. In demand mode
  // explicitly request a new frame for each heading change.
  useEffect(()=>{
    invalidate();
    return useGameStore.subscribe((state,prev)=>{
      if(state.aerialHeading!==prev.aerialHeading||state.resetNonce!==prev.resetNonce)invalidate();
    });
  },[invalidate]);

  useFrame(() => {
    const [x, y, z] = AERIAL_START;
    const heading = useGameStore.getState().aerialHeading * Math.PI / 180;
    camera.position.set(x, y, z);
    camera.lookAt(
      x + Math.sin(heading) * LOOK_DISTANCE,
      0,
      z - Math.cos(heading) * LOOK_DISTANCE,
    );
  }, -1);

  return null;
}
