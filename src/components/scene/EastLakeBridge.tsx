"use client";
import FlightObstacleGroup from "./FlightObstacleGroup";

import { useEffect, useMemo, useState } from "react";
import { useCursor } from "@react-three/drei";
import { captureEntryMouse } from "@/lib/gameMouseLock";
import { townData } from "@/data/town";
import { useGameStore } from "@/state/gameStore";
import { BufferGeometry,CanvasTexture,Float32BufferAttribute,SRGBColorSpace } from "three";
import {
  EAST_BRIDGE_ARCH_HEIGHT,
  EAST_BRIDGE_DECK_BASE_Y,
  EAST_BRIDGE_EAST_X,
  EAST_BRIDGE_PATH_WEST_X,
  EAST_BRIDGE_WEST_X,
  EAST_BRIDGE_WIDTH,
  EAST_BRIDGE_Z,
} from "@/lib/eastLake";

import { BRIDGE_WALK_CENTER, BRIDGE_WALK_INNER, BRIDGE_WALK_OUTER, BRIDGE_WALK_LIFT } from "@/lib/bridgeWalkDimensions";
import { EAST_WALK_FAR_X } from "@/lib/bridgePedestrian";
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

// Single continuous asphalt deck and land approach with aligned paint.
// Rail positions retain their approved arch and spacing.
const bridgeXs=[EAST_BRIDGE_PATH_WEST_X,EAST_BRIDGE_WEST_X-4,...Array.from({length:113},(_,i)=>EAST_BRIDGE_WEST_X+(EAST_BRIDGE_EAST_X-EAST_BRIDGE_WEST_X)*i/112)];
function topAt(x:number){
  if(x<EAST_BRIDGE_WEST_X)return .06+(EAST_BRIDGE_DECK_BASE_Y-.06)*Math.max(0,1-(EAST_BRIDGE_WEST_X-x)/4);
  if(x>EAST_BRIDGE_EAST_X)return .06+(EAST_BRIDGE_DECK_BASE_Y-.06)*Math.max(0,1-(x-EAST_BRIDGE_EAST_X)/4);
  return deckHeightAt((x-EAST_BRIDGE_WEST_X)/(EAST_BRIDGE_EAST_X-EAST_BRIDGE_WEST_X));
}
function topStrip(offset:number,width:number,lift=0,solid=false,xs=bridgeXs){
  const vertices:number[]=[];
  const quad=(a:number[],b:number[],c:number[],d:number[])=>vertices.push(...a,...b,...c,...a,...c,...d);
  const lo=EAST_BRIDGE_Z+offset-width/2,hi=EAST_BRIDGE_Z+offset+width/2;
  for(let i=1;i<xs.length;i++){
    const x0=xs[i-1],x1=xs[i],y0=topAt(x0)+lift,y1=topAt(x1)+lift;
    quad([x0,y0,lo],[x0,y0,hi],[x1,y1,hi],[x1,y1,lo]);
    if(solid){
      const b0=y0-DECK_THICKNESS,b1=y1-DECK_THICKNESS;
      quad([x0,b0,lo],[x0,y0,lo],[x1,y1,lo],[x1,b1,lo]);
      quad([x0,y0,hi],[x0,b0,hi],[x1,b1,hi],[x1,y1,hi]);
      quad([x0,b0,hi],[x0,b0,lo],[x1,b1,lo],[x1,b1,hi]);
    }
  }
  const g=new BufferGeometry();g.setAttribute("position",new Float32BufferAttribute(vertices,3));g.computeVertexNormals();return g;
}
export default function EastLakeBridge() {
  const aerial = useGameStore((state) => state.mode === "aerial");
  const [hovered, setHovered] = useState(false);
  useCursor(aerial && hovered);
  const sign = useMemo(resortSign, []);
  const farewell = useMemo(() => resortSign(true), []);
  const pavement=useMemo(()=>({deck:topStrip(0,EAST_BRIDGE_WIDTH,0,true),walk:topStrip(BRIDGE_WALK_CENTER,BRIDGE_WALK_OUTER-BRIDGE_WALK_INNER,BRIDGE_WALK_LIFT,true,[EAST_BRIDGE_PATH_WEST_X+1.45,...bridgeXs.slice(1),EAST_WALK_FAR_X]),center:topStrip(0,.085,.013),edges:[-1,1].map(side=>topStrip(side*(EAST_BRIDGE_WIDTH/2-.38),.065,.013))}),[]);
  useEffect(()=>()=>{pavement.deck.dispose();pavement.walk.dispose();pavement.center.dispose();pavement.edges.forEach(g=>g.dispose());},[pavement]);
  useEffect(() => () => {
    sign.dispose();
    farewell.dispose();
  }, [sign, farewell]);
  const span = EAST_BRIDGE_EAST_X - EAST_BRIDGE_WEST_X;
  const segmentDx = span / SEGMENTS;
  const railZ = EAST_BRIDGE_WIDTH / 2 - 0.12;
  const railOffsets=[-railZ,railZ,BRIDGE_WALK_OUTER-.12];

  return (
    <group>
      <mesh geometry={pavement.deck}><meshStandardMaterial color="#53575a" roughness={.96}/></mesh>
      <mesh geometry={pavement.walk}><meshStandardMaterial color="#bcbab1" roughness={.93}/></mesh>
      <mesh geometry={pavement.center}><meshBasicMaterial color="#ffc548" toneMapped={false}/></mesh>
      {pavement.edges.map((g,i)=><mesh key={i} geometry={g}><meshBasicMaterial color="#fff3d5" toneMapped={false}/></mesh>)}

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
            {railOffsets.map((offset) => (
              <mesh
                key={`${index}-${offset}`}
                position={[centerX, centerY + RAIL_HEIGHT+(offset>railZ?BRIDGE_WALK_LIFT:0), EAST_BRIDGE_Z + offset]}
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

        return railOffsets.map((offset) => (
          <mesh key={`${index}-${offset}`} position={[x, y + RAIL_HEIGHT * 0.5+(offset>railZ?BRIDGE_WALK_LIFT:0), EAST_BRIDGE_Z + offset]}>
            <boxGeometry args={[POST_THICKNESS, RAIL_HEIGHT, POST_THICKNESS]} />
            <meshStandardMaterial color="#3f413c" roughness={0.9} />
          </mesh>
        ));
      })}

      <FlightObstacleGroup><group position={[EAST_BRIDGE_WEST_X - 0.35, 0, EAST_BRIDGE_Z]}>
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
                streetEntry: [EAST_BRIDGE_PATH_WEST_X + 1, townData.streetSpawn[1], EAST_BRIDGE_Z+BRIDGE_WALK_CENTER],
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
      </group></FlightObstacleGroup>
    </group>
  );
}
