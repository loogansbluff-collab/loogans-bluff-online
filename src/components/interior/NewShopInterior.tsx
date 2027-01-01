"use client";
import { doorMessageId } from "@/data/doorwayJokes";
import ShopSearch, { furnitureBlocks } from "./ShopSearch";

import GameMouseLook from "@/components/scene/GameMouseLook";
import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useRef } from "react";
import { Vector3 } from "three";
import { exitInterior } from "@/lib/enterInterior";
import { automaticDoors, tryAutomaticExit, exitThroughAutomaticDoor } from "@/lib/automaticDoors";
import DoorwayMessage from "@/components/scene/DoorwayMessage";
import { useGameStore } from "@/state/gameStore";

const SPEED = 6;
const EYE_HEIGHT = 1.7;
const ROOM_HALF_WIDTH = 5;
const ROOM_HALF_DEPTH = 6;
const PLAYER_RADIUS = 0.4;
const ROOM_HEIGHT = 4;
const CEILING_Y = 4.05;
const MOVE_KEYS = new Set(["KeyW", "KeyA", "KeyS", "KeyD"]);

export function NewInteriorControls({ blocked,room }: { blocked?: (x: number, z: number) => boolean;room?:{halfWidth:number;halfDepth:number;spawnZ:number} }) {
  const halfWidth=room?.halfWidth??ROOM_HALF_WIDTH,halfDepth=room?.halfDepth??ROOM_HALF_DEPTH,spawnZ=room?.spawnZ??3.5;
  const { camera } = useThree();
  const pressedKeys = useRef(new Set<string>());
  const forward = useRef(new Vector3());
  const right = useRef(new Vector3());
  const movement = useRef(new Vector3());

  useEffect(() => {
    camera.position.set(0, EYE_HEIGHT, spawnZ);
    camera.lookAt(0, EYE_HEIGHT, -halfDepth);

    const onKeyDown = (event: KeyboardEvent) => {
      if (blocked && document.querySelector("#theatre-menu, #tunes-menu")) return;
      if (MOVE_KEYS.has(event.code)) {
        pressedKeys.current.add(event.code);
        return;
      }

      if (event.code === "KeyR") {
        const target = event.target;
        if (
          target instanceof HTMLInputElement ||
          target instanceof HTMLTextAreaElement ||
          target instanceof HTMLSelectElement ||
          (target instanceof HTMLElement && target.isContentEditable)
        ) {
          return;
        }
        event.preventDefault();
        if (!exitThroughAutomaticDoor()) exitInterior();
      }
    };

    const onKeyUp = (event: KeyboardEvent) => {
      if (MOVE_KEYS.has(event.code)) pressedKeys.current.delete(event.code);
    };

    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      pressedKeys.current.clear();
    };
  }, [camera,spawnZ,halfDepth]);

  useFrame((_, delta) => {
    if (blocked && document.querySelector("#theatre-menu, #tunes-menu")) {
      pressedKeys.current.clear();
      return;
    }
    camera.getWorldDirection(forward.current);
    forward.current.y = 0;

    if (forward.current.lengthSq() > 0) {
      forward.current.normalize();
      right.current.set(-forward.current.z, 0, forward.current.x);
      movement.current.set(0, 0, 0);

      if (pressedKeys.current.has("KeyW")) movement.current.add(forward.current);
      if (pressedKeys.current.has("KeyS")) movement.current.sub(forward.current);
      if (pressedKeys.current.has("KeyD")) movement.current.add(right.current);
      if (pressedKeys.current.has("KeyA")) movement.current.sub(right.current);

      if (movement.current.lengthSq() > 0) {
        movement.current.normalize().multiplyScalar(SPEED * (blocked ? Math.min(delta, 0.1) : delta));
        if (tryAutomaticExit(camera.position.x, camera.position.z, movement.current.x, movement.current.z, halfDepth, PLAYER_RADIUS)) return;
        if (!blocked?.(camera.position.x + movement.current.x, camera.position.z)) camera.position.x += movement.current.x;
        if (!blocked?.(camera.position.x, camera.position.z + movement.current.z)) camera.position.z += movement.current.z;
      }
    }

    camera.position.x = Math.max(
      -halfWidth + PLAYER_RADIUS,
      Math.min(halfWidth - PLAYER_RADIUS, camera.position.x),
    );
    camera.position.z = Math.max(
      -halfDepth + PLAYER_RADIUS,
      Math.min(halfDepth - PLAYER_RADIUS, camera.position.z),
    );
    camera.position.y = EYE_HEIGHT;
  });

  return <GameMouseLook />;
}

export default function NewShopInterior() {
  const interiorId = useGameStore(state => state.interiorId);
  const unit = useGameStore(state => state.interiorUnit);
  const roomId = doorMessageId(interiorId, unit);
  const automatic = automaticDoors.some(door => door.id === interiorId);
  return (
    <>
      <NewInteriorControls blocked={(x,z)=>furnitureBlocks(roomId,x,z)} />
      {roomId && <ShopSearch key={roomId} id={roomId}/>}
      {automatic ? <>
        <mesh position={[0, 1.35, ROOM_HALF_DEPTH + 0.12]} raycast={() => null}><planeGeometry args={[2.4, 2.7]} /><meshBasicMaterial color="#080e1b" toneMapped={false} side={2} /></mesh>
        <DoorwayMessage buildingId={doorMessageId(interiorId, unit)} kind="exit" position={[0, 1.65, ROOM_HALF_DEPTH + 0.10]} rotation={[0, Math.PI, 0]} width={1.95} />
      </> : null}

      <mesh position={[0, -0.05, 0]}>
        <boxGeometry args={[10, 0.1, 12]} />
        <meshStandardMaterial color="#6b6258" roughness={0.9} />
      </mesh>

      <mesh position={[0, ROOM_HEIGHT / 2, -5.95]}>
        <boxGeometry args={[10, ROOM_HEIGHT, 0.1]} />
        <meshStandardMaterial color="#a8a29e" roughness={0.95} />
      </mesh>
      <mesh position={[-4.95, ROOM_HEIGHT / 2, 0]}>
        <boxGeometry args={[0.1, ROOM_HEIGHT, 12]} />
        <meshStandardMaterial color="#9f968d" roughness={0.95} />
      </mesh>
      <mesh position={[4.95, ROOM_HEIGHT / 2, 0]}>
        <boxGeometry args={[0.1, ROOM_HEIGHT, 12]} />
        <meshStandardMaterial color="#9f968d" roughness={0.95} />
      </mesh>

      <mesh position={[-3.1, ROOM_HEIGHT / 2, 5.95]}>
        <boxGeometry args={[3.8, ROOM_HEIGHT, 0.1]} />
        <meshStandardMaterial color="#a8a29e" roughness={0.95} />
      </mesh>
      <mesh position={[3.1, ROOM_HEIGHT / 2, 5.95]}>
        <boxGeometry args={[3.8, ROOM_HEIGHT, 0.1]} />
        <meshStandardMaterial color="#a8a29e" roughness={0.95} />
      </mesh>
      <mesh position={[0, 3.35, 5.95]}>
        <boxGeometry args={[2.4, 1.3, 0.1]} />
        <meshStandardMaterial color="#a8a29e" roughness={0.95} />
      </mesh>

      <mesh position={[0, CEILING_Y, 0]}>
        <boxGeometry args={[10, 0.1, 12]} />
        <meshStandardMaterial color="#c9c5bf" roughness={1} />
      </mesh>
    </>
  );
}
