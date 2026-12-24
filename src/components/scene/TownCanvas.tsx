"use client";

import Casino from "./Casino";
import { Canvas, useThree } from "@react-three/fiber";
import { memo, useEffect } from "react";
import { PerspectiveCamera } from "three";
import { townData } from "@/data/town";
import { isSouthTreeLotId } from "@/lib/southDecor";
import { useGameStore } from "@/state/gameStore";
import DaySky from "@/components/scene/DaySky";
import Ground from "@/components/scene/Ground";
import RiverTrail from "./RiverTrail";
import ForestLandscape from "./ForestLandscape";
import SouthAdventure from "./SouthAdventure";
import SouthWeather from "./SouthWeather";
import WestWorld from "@/components/scene/WestWorld";
import EastLake from "@/components/scene/EastLake";
import GolfCourse from "./GolfCourse";
import ResortEntrance from "./ResortEntrance";
import EastLakeBridge from "@/components/scene/EastLakeBridge";
import Building from "@/components/scene/Building";
import Lot from "@/components/scene/Lot";
import Roads from "@/components/scene/Roads";
import MainStreetProps from "@/components/scene/MainStreetProps";
import BluffDisposal from "./BluffDisposal";
import SouthTrees from "@/components/scene/SouthTrees";
import PerimeterDecor from "@/components/scene/PerimeterDecor";
import SpawnMarker from "@/components/scene/SpawnMarker";
import AerialControls from "@/components/scene/AerialControls";
import StreetControls from "@/components/scene/StreetControls";
import FirstPersonHands from "@/components/scene/FirstPersonHands";
import GyroFlightControls from "./GyroFlightControls";
import RentalCarLot from "./RentalCarLot";
import RentalDrivingControls from "./RentalDrivingControls";

const AERIAL_START: [number, number, number] = [0, 42, 55];
const AERIAL_TARGET: [number, number, number] = [0, 0, 20];

function AerialMode() {
  const { camera } = useThree();

  useEffect(() => {
    camera.position.set(...AERIAL_START);
    camera.lookAt(...AERIAL_TARGET);

    if (camera instanceof PerspectiveCamera) {
      camera.fov = 50;
      camera.near = 0.1;
      camera.far = 1000;
      camera.updateProjectionMatrix();
    }
  }, [camera]);

  return <AerialControls />;
}

const StaticTown = memo(function StaticTown() {
  return (
    <>
      <DaySky />
      <SouthWeather />

      <Ground size={townData.groundSize} />
      <WestWorld />
      <RiverTrail />
      <ForestLandscape />
      <SouthAdventure />
      <EastLake />
      <EastLakeBridge />
      <ResortEntrance />
      <GolfCourse />
      <Casino />
      <Roads />
      <MainStreetProps />
      <BluffDisposal />
      <SouthTrees />
      <PerimeterDecor />
      <RentalCarLot />
      <SpawnMarker />
      {townData.buildings.map((building) => (
        <Building key={building.id} building={building} />
      ))}
      {townData.lots.filter((lot) => !isSouthTreeLotId(lot.id)).map((lot) => (
        <Lot key={lot.id} lot={lot} />
      ))}
    </>
  );
});

function ModeControls() {
  const mode = useGameStore((state) => state.mode);
  return (
    <>
      {mode === "aerial" ? (
        <AerialMode />
      ) : mode === "flight" ? (
        <GyroFlightControls />
      ) : mode === "drive" ? (
        <RentalDrivingControls />
      ) : (
        <>
          <StreetControls />
          <FirstPersonHands />
        </>
      )}
    </>
  );
}

function TownScene() {
  return <><StaticTown /><ModeControls /></>;
}

const TownCanvas = memo(function TownCanvas() {
  return (
    <Canvas
      camera={{ position: AERIAL_START, fov: 50, near: 0.1, far: 1000 }}
      style={{ width: "100%", height: "100%" }}
    >
      <TownScene />
    </Canvas>
  );
});

export default TownCanvas;
