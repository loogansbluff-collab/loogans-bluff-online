"use client";

import { useEffect, useMemo, useState } from "react";
import { useCursor } from "@react-three/drei";
import { captureEntryMouse } from "@/lib/gameMouseLock";
import { townData } from "@/data/town";
import { useGameStore } from "@/state/gameStore";
import { CanvasTexture, SRGBColorSpace } from "three";
import {
  EAST_BRIDGE_ARCH_HEIGHT,
  EAST_BRIDGE_DECK_BASE_Y,
  EAST_BRIDGE_EAST_X,
  EAST_BRIDGE_PATH_WEST_X,
  EAST_BRIDGE_PATH_WIDTH,
  EAST_BRIDGE_WEST_X,
  EAST_BRIDGE_WIDTH,
  EAST_BRIDGE_Z,
} from "@/lib/eastLake";

const SEGMENTS = 28;
const DECK_THICKNESS = 0.3;
const RAIL_HEIGHT = 0.92;
const RAIL_THICKNESS = 0.12;
const POST_THICKNESS = 0.14;
const SIGN_HEIGHT = 5.95;
const SIGN_BOARD_HEIGHT = 2.25;
const SIGN_BOARD_WIDTH = 8.4;

function resortSign(leaving = false) {
  const canvas = document.createElement("canvas");
  canvas.width = 2016;
  canvas.height = 540;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#6f2e2e";
  ctx.fillRect(0, 0, 2016, 540);
  ctx.strokeStyle = "#f3c675";
  ctx.lineWidth = 8;
  ctx.strokeRect(18, 18, 1980, 504);
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  if (leaving) {
    ctx.fillStyle = "#f3c675";
    ctx.font = "bold 106px sans-serif";
    ctx.fillText("THANKS FOR VISITING", 1008, 104, 1890);
    ctx.fillStyle = "#fff3d6";
    ctx.font = "bold 164px Georgia, serif";
    ctx.fillText("BUTTINSKI'S", 1008, 254, 1890);
    ctx.font = "italic bold 86px Georgia, serif";
    ctx.fillText("We'll clean up your mess", 1008, 385, 1890);
    ctx.fillText("and send you the bill.", 1008, 466, 1890);
  } else {
    ctx.fillStyle = "#fff3d6";
    ctx.font = "bold 164px Georgia, serif";
    ctx.fillText("BUTTINSKI'S", 1008, 128, 1890);
    ctx.fillStyle = "#f3c675";
    ctx.font = "bold 106px sans-serif";
    ctx.fillText("GOLF & CASINO RESORT", 1008, 270, 1890);
    ctx.fillStyle = "#fff3d6";
    ctx.font = "bold 76px sans-serif";
    ctx.fillText("Where the greens take your balls", 1008, 383, 1890);
    ctx.fillText("and the casino takes your money.", 1008, 466, 1890);
  }
  const map = new CanvasTexture(canvas);
  map.colorSpace = SRGBColorSpace;
  map.anisotropy = 4;
  return map;
}

function deckHeightAt(t: number) {
  const arch = Math.sin(Math.PI * t);
  return EAST_BRIDGE_DECK_BASE_Y + EAST_BRIDGE_ARCH_HEIGHT * arch * arch;
}

// Use the existing deck samples for continuous edge stripes on the arch.
const edgePaint = new Float32Array([-1, 1].flatMap(side => {
  const vertices: number[] = [];
  const z = EAST_BRIDGE_Z + side * (EAST_BRIDGE_WIDTH / 2 - 0.38);
  const a = z - 0.0275, b = z + 0.0275;
  for (let i = 0; i < SEGMENTS; i++) {
    const dx = (EAST_BRIDGE_EAST_X - EAST_BRIDGE_WEST_X) / SEGMENTS;
    const x = EAST_BRIDGE_WEST_X + i * dx;
    const y = deckHeightAt(i / SEGMENTS) + 0.016;
    const next = deckHeightAt((i + 1) / SEGMENTS) + 0.016;
    vertices.push(x,y,a, x,y,b, x+dx,next,b, x,y,a, x+dx,next,b, x+dx,next,a);
  }
  return vertices;
}));

export default function EastLakeBridge() {
  const aerial = useGameStore((state) => state.mode === "aerial");
  const [hovered, setHovered] = useState(false);
  useCursor(aerial && hovered);
  const sign = useMemo(resortSign, []);
  const farewell = useMemo(() => resortSign(true), []);
  useEffect(() => () => {
    sign.dispose();
    farewell.dispose();
  }, [sign, farewell]);
  const span = EAST_BRIDGE_EAST_X - EAST_BRIDGE_WEST_X;
  const segmentDx = span / SEGMENTS;
  const pathLength = EAST_BRIDGE_WEST_X - EAST_BRIDGE_PATH_WEST_X;
  const pathCenterX = (EAST_BRIDGE_WEST_X + EAST_BRIDGE_PATH_WEST_X) / 2;
  const railZ = EAST_BRIDGE_WIDTH / 2 - 0.12;

  return (
    <group>
      <mesh>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[edgePaint, 3]} />
        </bufferGeometry>
        <meshBasicMaterial color="#fff3d5" polygonOffset polygonOffsetFactor={-1} />
      </mesh>
      <mesh position={[pathCenterX, 0.03, EAST_BRIDGE_Z]}>
        <boxGeometry args={[pathLength, 0.06, EAST_BRIDGE_PATH_WIDTH]} />
        <meshStandardMaterial color="#53575a" roughness={0.96} />
      </mesh>

      {Array.from({ length: SEGMENTS }, (_, index) => {
        const t0 = index / SEGMENTS;
        const t1 = (index + 1) / SEGMENTS;
        const x0 = EAST_BRIDGE_WEST_X + span * t0;
        const x1 = EAST_BRIDGE_WEST_X + span * t1;
        const y0 = deckHeightAt(t0);
        const y1 = deckHeightAt(t1);
        const centerX = (x0 + x1) / 2;
        const centerY = (y0 + y1) / 2;
        const angle = Math.atan2(y1 - y0, x1 - x0);
        const segmentLength = Math.hypot(segmentDx, y1 - y0);

        return (
          <group key={index}>
            <mesh position={[centerX, centerY - DECK_THICKNESS / 2, EAST_BRIDGE_Z]} rotation={[0, 0, angle]}>
              <boxGeometry args={[segmentLength + 0.08, DECK_THICKNESS, EAST_BRIDGE_WIDTH]} />
              <meshStandardMaterial color="#665b4a" roughness={0.9} />
            </mesh>

            {[-1, 1].map((side) => (
              <mesh
                key={`${index}-${side}`}
                position={[centerX, centerY + RAIL_HEIGHT, EAST_BRIDGE_Z + side * railZ]}
                rotation={[0, 0, angle]}
              >
                <boxGeometry args={[segmentLength + 0.1, RAIL_THICKNESS, RAIL_THICKNESS]} />
                <meshStandardMaterial color="#454640" roughness={0.86} />
              </mesh>
            ))}
          </group>
        );
      })}

      {Array.from({ length: SEGMENTS + 1 }, (_, index) => {
        const t = index / SEGMENTS;
        const x = EAST_BRIDGE_WEST_X + span * t;
        const y = deckHeightAt(t);

        return [-1, 1].map((side) => (
          <mesh key={`${index}-${side}`} position={[x, y + RAIL_HEIGHT * 0.5, EAST_BRIDGE_Z + side * railZ]}>
            <boxGeometry args={[POST_THICKNESS, RAIL_HEIGHT, POST_THICKNESS]} />
            <meshStandardMaterial color="#3f413c" roughness={0.9} />
          </mesh>
        ));
      })}

      <group position={[EAST_BRIDGE_WEST_X - 0.35, 0, EAST_BRIDGE_Z]}>
        {/* A little extra depth keeps the sign tappable edge-on from above. */}
        {aerial && (
          <mesh
            position={[0, SIGN_HEIGHT - SIGN_BOARD_HEIGHT / 2 + 0.05, 0]}
            onPointerOver={() => setHovered(true)}
            onPointerOut={() => setHovered(false)}
            onClick={(event) => {
              event.stopPropagation();
              if (event.button !== 0 || event.delta > 5) return;
              setHovered(false);
              captureEntryMouse(event.nativeEvent);
              useGameStore.setState({
                selectedId: null,
                streetEntry: [EAST_BRIDGE_PATH_WEST_X + 1, townData.streetSpawn[1], EAST_BRIDGE_Z],
                streetEntryYaw: -Math.PI / 2,
                mode: "street",
              });
            }}
          >
            <boxGeometry args={[2.4, SIGN_BOARD_HEIGHT, SIGN_BOARD_WIDTH]} />
            <meshBasicMaterial transparent opacity={0} depthWrite={false} />
          </mesh>
        )}
        {[-1, 1].map((side) => (
          <mesh key={side} position={[0, SIGN_HEIGHT / 2, side * (SIGN_BOARD_WIDTH / 2 - 0.45)]}>
            <boxGeometry args={[0.32, SIGN_HEIGHT, 0.32]} />
            <meshStandardMaterial color="#403a31" roughness={0.92} />
          </mesh>
        ))}

        <mesh position={[0, SIGN_HEIGHT - SIGN_BOARD_HEIGHT / 2 + 0.05, 0]}>
          <boxGeometry args={[0.28, SIGN_BOARD_HEIGHT, SIGN_BOARD_WIDTH]} />
          <meshStandardMaterial color={aerial && hovered ? "#ffcf64" : "#6f2e2e"} roughness={0.86} />
        </mesh>

        {[-1, 1].map((side) => (
          <mesh
            key={side}
            position={[side * 0.17, SIGN_HEIGHT - SIGN_BOARD_HEIGHT / 2 + 0.05, 0]}
            rotation={[0, side * Math.PI / 2, 0]}
          >
            <planeGeometry args={[SIGN_BOARD_WIDTH, SIGN_BOARD_HEIGHT]} />
            <meshBasicMaterial map={side > 0 ? farewell : sign} toneMapped={false} />
          </mesh>
        ))}
      </group>
    </group>
  );
}
