"use client";

import type { BuildingData, Vec3 } from "@/data/town";

type WallFinishProps = {
  building: BuildingData;
};

type SkinBoxProps = {
  position: Vec3;
  size: Vec3;
  color: string;
};

const SKIN_OFFSET = 0.03;
const SKIN_DEPTH = 0.035;

function SkinBox({ position, size, color }: SkinBoxProps) {
  const isFrontDetail = position[2] < 0 && size[2] <= 0.03;
  const front = (
    <mesh position={position}>
      <boxGeometry args={size} />
      <meshStandardMaterial color={color} />
    </mesh>
  );

  if (!isFrontDetail) return front;

  const backPosition: Vec3 = [position[0], position[1], -position[2]];
  return (
    <>
      {front}
      <mesh position={backPosition} raycast={() => null}>
        <boxGeometry args={size} />
        <meshStandardMaterial color={color} />
      </mesh>
    </>
  );
}

function MatchingFrontDoor({ depth, trim }: { depth: number; trim: string }) {
  const doorZ = -depth / 2 - 0.125;
  return (
    <group>
      <SkinBox position={[-0.58, 1.15, doorZ - 0.015]} size={[0.08, 2.4, 0.055]} color={trim} />
      <SkinBox position={[0.58, 1.15, doorZ - 0.015]} size={[0.08, 2.4, 0.055]} color={trim} />
      <SkinBox position={[0, 2.35, doorZ - 0.015]} size={[1.24, 0.08, 0.055]} color={trim} />
    </group>
  );
}

function SouthSkin({ width, height, depth, color }: { width: number; height: number; depth: number; color: string }) {
  return (
    <>
      <SkinBox position={[0, height / 2, -depth / 2 - SKIN_OFFSET]} size={[width, height, SKIN_DEPTH]} color={color} />
      <mesh position={[0, height / 2, depth / 2 + SKIN_OFFSET]} raycast={() => null}>
        <boxGeometry args={[width, height, SKIN_DEPTH]} />
        <meshStandardMaterial color={color} />
      </mesh>
    </>
  );
}

function SideSkins({ width, height, depth, color }: { width: number; height: number; depth: number; color: string }) {
  return (
    <>
      <SkinBox position={[-width / 2 - SKIN_OFFSET, height / 2, 0]} size={[SKIN_DEPTH, height, depth]} color={color} />
      <SkinBox position={[width / 2 + SKIN_OFFSET, height / 2, 0]} size={[SKIN_DEPTH, height, depth]} color={color} />
    </>
  );
}

export default function WallFinish({ building }: WallFinishProps) {
  const [width, height, depth] = building.size;
  const frontZ = -depth / 2 - SKIN_OFFSET - 0.02;
  const leftX = -width / 2 - SKIN_OFFSET - 0.02;
  const rightX = width / 2 + SKIN_OFFSET + 0.02;

  if (building.id === "LB-BARBER-001") {
    const bands = Array.from({ length: Math.max(4, Math.floor(height / 0.55)) }, (_, i) => 0.45 + i * 0.55).filter((y) => y < height - 0.2);
    return (
      <group>
        {[-1,1].map(n=><SkinBox key={n} position={[n*(width+1.1)/4,height/2,-depth/2-SKIN_OFFSET]} size={[(width-1.1)/2,height,SKIN_DEPTH]} color="#ddd2b9"/>)}
        <SkinBox position={[0,(height+2.3)/2,-depth/2-SKIN_OFFSET]} size={[1.1,height-2.3,SKIN_DEPTH]} color="#ddd2b9"/>
        <SkinBox position={[0,height/2,depth/2+SKIN_OFFSET]} size={[width,height,SKIN_DEPTH]} color="#ddd2b9"/>
        <SideSkins width={width} height={height} depth={depth} color="#ddd2b9" />
        {/* The barber's animated door is owned by MainStreetBuilding.
            Keep its original trim, but remove the duplicate static leaf and knob. */}
        <SkinBox position={[-0.58, 1.15, -depth / 2 - 0.14]} size={[0.08, 2.4, 0.055]} color="#b9ae96" />
        <SkinBox position={[0.58, 1.15, -depth / 2 - 0.14]} size={[0.08, 2.4, 0.055]} color="#b9ae96" />
        <SkinBox position={[0, 2.35, -depth / 2 - 0.14]} size={[1.24, 0.08, 0.055]} color="#b9ae96" />
        {bands.map((y) => (
          <group key={y}>
            {y<2.3?[-1,1].map(n=><SkinBox key={n} position={[n*(width+1.1)/4,y,frontZ]} size={[(width-1.1)/2,.045,.025]} color="#b9ae96"/>):<SkinBox position={[0,y,frontZ]} size={[width,.045,.025]} color="#b9ae96"/>}
            <SkinBox position={[leftX, y, 0]} size={[0.025, 0.045, depth]} color="#b9ae96" />
            <SkinBox position={[rightX, y, 0]} size={[0.025, 0.045, depth]} color="#b9ae96" />
          </group>
        ))}
      </group>
    );
  }

  if (building.id === "LB-LIQUOR-001") {
    const frontSlats = Array.from({ length: 12 }, (_, i) => -width / 2 + 0.3 + i * ((width - 0.6) / 11));
    const sideSlats = Array.from({ length: 9 }, (_, i) => -depth / 2 + 0.3 + i * ((depth - 0.6) / 8));
    return (
      <group>
        <SouthSkin width={width} height={height} depth={depth} color="#eee9df" />
        <SideSkins width={width} height={height} depth={depth} color="#eee9df" />
        <MatchingFrontDoor depth={depth} trim="#c8c0b2" />
        {frontSlats.map((x) => <SkinBox key={`f-${x}`} position={[x, height / 2, frontZ]} size={[0.07, height, 0.025]} color="#c8c0b2" />)}
        {sideSlats.flatMap((z) => [
          <SkinBox key={`l-${z}`} position={[leftX, height / 2, z]} size={[0.025, height, 0.07]} color="#c8c0b2" />,
          <SkinBox key={`r-${z}`} position={[rightX, height / 2, z]} size={[0.025, height, 0.07]} color="#c8c0b2" />,
        ])}
      </group>
    );
  }

  if (building.id === "LB-HARDWARE-001") {
    const boards = Array.from({ length: 7 }, (_, i) => 0.38 + i * 0.72).filter((y) => y < height - 0.1);
    return (
      <group>
        <SouthSkin width={width} height={height} depth={depth} color="#786b59" />
        <SideSkins width={width} height={height} depth={depth} color="#786b59" />
        <MatchingFrontDoor depth={depth} trim="#564d42" />
        {boards.map((y, i) => (
          <group key={y}>
            <SkinBox position={[0, y, frontZ]} size={[width, 0.055, 0.025]} color={i % 2 === 0 ? "#564d42" : "#665c4e"} />
            <SkinBox position={[leftX, y, 0]} size={[0.025, 0.055, depth]} color={i % 2 === 0 ? "#564d42" : "#665c4e"} />
            <SkinBox position={[rightX, y, 0]} size={[0.025, 0.055, depth]} color={i % 2 === 0 ? "#564d42" : "#665c4e"} />
          </group>
        ))}
      </group>
    );
  }

  if (building.id === "LB-GAS-001") {
    const panelX = [-width * 0.32, 0, width * 0.32];
    const panelZ = [-depth * 0.3, 0, depth * 0.3];
    return (
      <group>
        <SouthSkin width={width} height={height} depth={depth} color="#2b7772" />
        <SideSkins width={width} height={height} depth={depth} color="#2b7772" />
        <MatchingFrontDoor depth={depth} trim="#1f5e5b" />
        {panelX.map((x) => <SkinBox key={x} position={[x, height / 2, frontZ]} size={[0.045, height, 0.025]} color="#1f5e5b" />)}
        {panelZ.flatMap((z) => [
          <SkinBox key={`l-${z}`} position={[leftX, height / 2, z]} size={[0.025, height, 0.045]} color="#1f5e5b" />,
          <SkinBox key={`r-${z}`} position={[rightX, height / 2, z]} size={[0.025, height, 0.045]} color="#1f5e5b" />,
        ])}
        <SkinBox position={[0, height - 0.45, frontZ]} size={[width, 0.09, 0.03]} color="#b7b7a9" />
      </group>
    );
  }

  if (building.id === "LB-TAVERN-001") {
    const rows = Array.from({ length: 8 }, (_, i) => 0.35 + i * 0.55).filter((y) => y < height - 0.15);
    const frontXs = [-width * 0.36, -width * 0.12, width * 0.12, width * 0.36];
    const sideZs = [-depth * 0.3, -depth * 0.1, depth * 0.1, depth * 0.3];
    return (
      <group>
        <SouthSkin width={width} height={height} depth={depth} color="#8b4937" />
        <SideSkins width={width} height={height} depth={depth} color="#8b4937" />
        <MatchingFrontDoor depth={depth} trim="#653428" />
        {rows.map((y, row) => (
          <group key={y}>
            {frontXs.map((x, i) => <SkinBox key={`${row}-${i}`} position={[x + (row % 2 ? width * 0.06 : 0), y, frontZ]} size={[width * 0.16, 0.16, 0.025]} color="#653428" />)}
            {sideZs.map((z, i) => (
              <group key={`${row}-s-${i}`}>
                <SkinBox position={[leftX, y, z + (row % 2 ? depth * 0.05 : 0)]} size={[0.025, 0.16, depth * 0.14]} color="#653428" />
                <SkinBox position={[rightX, y, z + (row % 2 ? depth * 0.05 : 0)]} size={[0.025, 0.16, depth * 0.14]} color="#653428" />
              </group>
            ))}
          </group>
        ))}
      </group>
    );
  }

  if (building.id === "LB-REPAIR-001") {
    const frontStrips = Array.from({ length: 14 }, (_, i) => -width / 2 + 0.22 + i * ((width - 0.44) / 13));
    const sideStrips = Array.from({ length: 10 }, (_, i) => -depth / 2 + 0.22 + i * ((depth - 0.44) / 9));
    return (
      <group>
        <SouthSkin width={width} height={height} depth={depth} color="#77818a" />
        <SideSkins width={width} height={height} depth={depth} color="#77818a" />
        <MatchingFrontDoor depth={depth} trim="#4f5963" />
        {frontStrips.map((x) => <SkinBox key={`f-${x}`} position={[x, height / 2, frontZ]} size={[0.035, height, 0.03]} color="#4f5963" />)}
        {sideStrips.flatMap((z) => [
          <SkinBox key={`l-${z}`} position={[leftX, height / 2, z]} size={[0.03, height, 0.035]} color="#4f5963" />,
          <SkinBox key={`r-${z}`} position={[rightX, height / 2, z]} size={[0.03, height, 0.035]} color="#4f5963" />,
        ])}
      </group>
    );
  }

  return null;
}
