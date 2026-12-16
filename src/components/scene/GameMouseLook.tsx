"use client";

import { useThree } from "@react-three/fiber";
import { useEffect } from "react";
import { Euler, MathUtils } from "three";
import { requestGameMouseLock } from "@/lib/gameMouseLock";
import { useGameStore } from "@/state/gameStore";

export default function GameMouseLook() {
  const { camera, gl } = useThree();
  useEffect(() => {
    const euler = new Euler(0, 0, 0, "YXZ");
    const root = document.getElementById("loogans-game-root");
    const onMove = (event: MouseEvent) => {
      if (!root || document.pointerLockElement !== root || useGameStore.getState().mode === "aerial") return;
      euler.setFromQuaternion(camera.quaternion);
      euler.y -= event.movementX * 0.002;
      euler.x = MathUtils.clamp(euler.x - event.movementY * 0.002, -Math.PI / 2, Math.PI / 2);
      camera.quaternion.setFromEuler(euler);
    };
    const onClick = (event: MouseEvent) => {
      if (event.button !== 0 || window.matchMedia("(pointer: coarse)").matches) return;
      if (useGameStore.getState().mode !== "aerial") requestGameMouseLock();
    };
    document.addEventListener("mousemove", onMove);
    gl.domElement.addEventListener("click", onClick);
    return () => {
      document.removeEventListener("mousemove", onMove);
      gl.domElement.removeEventListener("click", onClick);
    };
  }, [camera, gl]);
  return null;
}
