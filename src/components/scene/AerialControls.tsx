"use client";

import { trailLimit } from "@/lib/riverTrail";
import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useRef } from "react";
import { EAST_AERIAL_MAX_X, WEST_AERIAL_MIN_X } from "@/lib/westWorld";
import { useGameStore } from "@/state/gameStore";

const LANDING_TARGET: [number, number, number] = [0, 0, 32];
const NORTH_TARGET_Z = trailLimit;
const SOUTH_TARGET_Z = 32;
const CAMERA_HEIGHT = 14;
const CAMERA_SOUTH_OFFSET = 38;
const LOOK_DISTANCE = CAMERA_SOUTH_OFFSET - 12;
const WHEEL_STEP = 8;

function clamp(value: number, min: number, max: number) {
  return Math.max(min, Math.min(max, value));
}

export default function AerialControls() {
  const { camera, gl } = useThree();
  const focusNonce = useGameStore((state) => state.focusNonce);
  const focusPosition = useGameStore((state) => state.focusPosition);
  const resetNonce = useGameStore((state) => state.resetNonce);
  const pan = useRef({ x: LANDING_TARGET[0], z: LANDING_TARGET[2] });

  useEffect(() => {
    const target = focusPosition ?? LANDING_TARGET;
    pan.current = {
      x: clamp(target[0], WEST_AERIAL_MIN_X, EAST_AERIAL_MAX_X),
      z: clamp(target[2], NORTH_TARGET_Z, SOUTH_TARGET_Z),
    };
  }, [focusNonce, resetNonce, focusPosition]);

  useEffect(() => {
    const canvas = gl.domElement;
    const oldTouchAction = canvas.style.touchAction;
    canvas.style.touchAction = "none";
    let drag: { id: number; x: number; y: number } | null = null;

    // Translate relative to the current viewing direction without changing heading.
    const translate = (right: number, forward: number) => {
      const angle = useGameStore.getState().aerialHeading * Math.PI / 180;
      const cos = Math.cos(angle), sin = Math.sin(angle);
      pan.current.x = clamp(pan.current.x + right * cos + forward * sin, WEST_AERIAL_MIN_X, EAST_AERIAL_MAX_X);
      pan.current.z = clamp(pan.current.z + right * sin - forward * cos, NORTH_TARGET_Z, SOUTH_TARGET_Z);
    };
    const down = (event: PointerEvent) => {
      if (event.button !== 0 || drag !== null) return;
      event.preventDefault();
      drag = { id: event.pointerId, x: event.clientX, y: event.clientY };
      canvas.setPointerCapture(event.pointerId);
    };
    const move = (event: PointerEvent) => {
      if (!drag || event.pointerId !== drag.id) return;
      event.preventDefault();
      const unitsPerPixel = 2 * Math.hypot(CAMERA_HEIGHT, CAMERA_SOUTH_OFFSET) *
        Math.tan(25 * Math.PI / 180) / Math.max(1, canvas.clientHeight);
      translate(-(event.clientX - drag.x) * unitsPerPixel, (event.clientY - drag.y) * unitsPerPixel);
      drag.x = event.clientX;
      drag.y = event.clientY;
    };
    const end = (event: PointerEvent) => {
      if (drag?.id !== event.pointerId) return;
      drag = null;
      if (canvas.hasPointerCapture(event.pointerId)) canvas.releasePointerCapture(event.pointerId);
    };
    const wheel = (event: WheelEvent) => {
      if (!event.deltaY) return;
      event.preventDefault();
      translate(0, event.deltaY < 0 ? WHEEL_STEP : -WHEEL_STEP);
    };
    const cancel = () => {
      const id = drag?.id;
      drag = null;
      if (id !== undefined && canvas.hasPointerCapture(id)) canvas.releasePointerCapture(id);
    };
    const keyDown = (event: KeyboardEvent) => {
      if (event.code !== "Escape") return;
      if (document.pointerLockElement) document.exitPointerLock();
      cancel();
    };
    canvas.addEventListener("pointerdown", down);
    canvas.addEventListener("pointermove", move);
    canvas.addEventListener("pointerup", end);
    canvas.addEventListener("pointercancel", end);
    canvas.addEventListener("lostpointercapture", end);
    canvas.addEventListener("wheel", wheel, { passive: false });
    window.addEventListener("keydown", keyDown);
    window.addEventListener("blur", cancel);
    return () => {
      cancel();
      canvas.style.touchAction = oldTouchAction;
      canvas.removeEventListener("pointerdown", down);
      canvas.removeEventListener("pointermove", move);
      canvas.removeEventListener("pointerup", end);
      canvas.removeEventListener("pointercancel", end);
      canvas.removeEventListener("lostpointercapture", end);
      canvas.removeEventListener("wheel", wheel);
      window.removeEventListener("keydown", keyDown);
      window.removeEventListener("blur", cancel);
    };
  }, [gl]);

  useFrame(() => {
    const { x, z } = pan.current;
    const heading = useGameStore.getState().aerialHeading * Math.PI / 180;
    // Rotating the dial changes only yaw: it never moves the eye position.
    const eyeZ = z + CAMERA_SOUTH_OFFSET;
    camera.position.set(x, CAMERA_HEIGHT, eyeZ);
    camera.lookAt(
      x + Math.sin(heading) * LOOK_DISTANCE,
      0,
      eyeZ - Math.cos(heading) * LOOK_DISTANCE,
    );
  }, -1);

  return null;
}
