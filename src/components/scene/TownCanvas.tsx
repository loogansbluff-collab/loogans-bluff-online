"use client";

import Casino from "./Casino";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { memo, useEffect, useRef } from "react";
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
import BluffMarina from "./BluffMarina";
import ResortEntrance from "./ResortEntrance";
import RegionalFacilityRoads from "./RegionalFacilityRoads";
import ResortHighways from "./ResortHighways";
import EastLakeBridge from "@/components/scene/EastLakeBridge";
import Building from "@/components/scene/Building";
import Lot from "@/components/scene/Lot";
import Roads from "@/components/scene/Roads";
import MainStreetProps from "@/components/scene/MainStreetProps";
import BluffDisposal from "./BluffDisposal";
import SouthTrees from "@/components/scene/SouthTrees";
import PerimeterDecor from "@/components/scene/PerimeterDecor";
import SpawnMarker from "@/components/scene/SpawnMarker";
import AerialControls, { AERIAL_START, AERIAL_TARGET, AERIAL_FOV, AERIAL_FAR } from "@/components/scene/AerialControls";
import StreetControls from "@/components/scene/StreetControls";
import FirstPersonHands from "@/components/scene/FirstPersonHands";
import GyroFlightControls from "./GyroFlightControls";
import GyroLandingPads from "./GyroLandingPads";
import RentalCarLot from "./RentalCarLot";
import RentalDrivingControls from "./RentalDrivingControls";
import BoatDrivingControls from "./BoatDrivingControls";
import GolfCartControls from "./GolfCartControls";
import OceanNavigationBuoys from "./OceanNavigationBuoys";
import MainlandLandscape from "./MainlandLandscape";
import WestInletDock from "./WestInletDock";

function AerialMode() {
  const { camera } = useThree();

  useEffect(() => {
    camera.position.set(...AERIAL_START);
    camera.lookAt(...AERIAL_TARGET);

    if (camera instanceof PerspectiveCamera) {
      camera.fov = AERIAL_FOV;
      camera.near = 1;
      camera.far = AERIAL_FAR;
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
      <MainlandLandscape />
      <WestInletDock />
      <SouthAdventure />
      <OceanNavigationBuoys />
      <EastLake />
      <EastLakeBridge />
      <ResortEntrance />
      <ResortHighways />
      <RegionalFacilityRoads />
      <GolfCourse />
      <BluffMarina />
      <Casino />
      <Roads />
      <MainStreetProps />
      <BluffDisposal />
      <SouthTrees />
      <PerimeterDecor />
      <RentalCarLot />
      <GyroLandingPads />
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
      ) : mode === "golfCart" ? (
        <GolfCartControls />
      ) : mode === "boat" ? (
        <BoatDrivingControls />
      ) : (
        <>
          <StreetControls />
          <FirstPersonHands />
        </>
      )}
    </>
  );
}

type TownCanvasProps = { onReady?: () => void; captureMode?: boolean };

function SceneReady({ onReady, captureMode }: TownCanvasProps) {
  const { gl, scene, camera } = useThree();
  const frame = useRef<number | null>(null);
  const reported = useRef(false);
  useFrame(() => {
    if (reported.current) return;
    reported.current = true;
    // Keep the postcard visible until the first rendered frame has been presented.
    frame.current = requestAnimationFrame(() => { frame.current = null; onReady?.(); });
  });
  useEffect(() => () => {
    if (frame.current !== null) cancelAnimationFrame(frame.current);
    frame.current = null;
    reported.current = false;
  }, []);
  useEffect(() => {
    if (!captureMode) return;
    const capture = () => {
      // Render synchronously before exporting, without preserveDrawingBuffer overhead.
      gl.render(scene, camera);
      gl.domElement.toBlob((blob) => {
        if (!blob) return;
        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.href = url;
        link.download = "town-postcard.webp";
        link.click();
        window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      }, "image/webp", 0.82);
    };
    window.addEventListener("loogans:capture-postcard", capture);
    return () => window.removeEventListener("loogans:capture-postcard", capture);
  }, [captureMode, gl, scene, camera]);
  return null;
}

function TownScene(props: TownCanvasProps) {
  return <><StaticTown /><ModeControls /><SceneReady {...props} /></>;
}

const TownCanvas = memo(function TownCanvas(props: TownCanvasProps) {
  return (
    <Canvas
      camera={{ position: AERIAL_START, fov: AERIAL_FOV, near: 1, far: AERIAL_FAR }}
      style={{ width: "100%", height: "100%" }}
    >
      <TownScene {...props} />
    </Canvas>
  );
});

export default TownCanvas;


