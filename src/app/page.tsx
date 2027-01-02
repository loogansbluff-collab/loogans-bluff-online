"use client";

import CasinoLobby from "@/components/ui/CasinoLobby";
import dynamic from "next/dynamic";
import { useCallback, useEffect, useState } from "react";
import TownPostcard, { TownRenderBoundary } from "@/components/ui/TownPostcard";
import { townData } from "@/data/town";
import { tryOpenBusinessDoorEntry } from "@/lib/automaticDoors";
import { useGameStore } from "@/state/gameStore";
import TopHud from "@/components/ui/TopHud";
import {INVENTORY_TEST_ITEM,INTERIOR_CATALOG} from "@/lib/playerInventory";
import GuestCollectionNotice from "@/components/ui/GuestCollectionNotice";
import RentalRecoveryNotice from "@/components/ui/RentalWildlifeNotice";
import ModeFade from "@/components/ui/ModeFade";
import TitleChrome from "@/components/ui/TitleChrome";
import ControlsLegend from "@/components/ui/ControlsLegend";
import MobileControls from "@/components/ui/MobileControls";
import ProximityPrompt from "@/components/ui/ProximityPrompt";
import TownDirectory from "@/components/ui/TownDirectory";
import LegalLinks from "@/components/ui/LegalLinks";
import EconomyFooter from "@/components/ui/EconomyFooter";

const TownCanvas = dynamic(() => import("@/components/scene/TownCanvas"), {
  ssr: false,
});

const InteriorCanvas = dynamic(() => import("@/components/interior/InteriorCanvas"), {
  ssr: false,
});


export default function HomePage() {
  const mode = useGameStore((state) => state.mode);
  const inventoryStatus=useGameStore(state=>state.inventoryStatus);
  const [inventorySpawn,setInventorySpawn]=useState(false);
  const [dashboardEntry,setDashboardEntry]=useState(false);
  const [townAwake, setTownAwake] = useState(false);
  const [townReady, setTownReady] = useState(false);
  const [townFailed, setTownFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const wakeTown = useCallback(() => {
    setTownAwake(true);
    setTownFailed(false);
  }, []);
  const markTownReady = useCallback(() => setTownReady(true), []);
  const onTownError = useCallback(() => {
    setTownReady(false);
    setTownFailed(true);
    if (document.pointerLockElement) document.exitPointerLock();
    useGameStore.getState().setMode("aerial");
  }, []);
  const retryTown = useCallback(() => {
    setTownReady(false);
    setAttempt((value) => value + 1);
    wakeTown();
  }, [wakeTown]);

  useEffect(() => {
    if (mode !== "aerial") {
      setTownAwake(true);
      if (townFailed) retryTown();
    }
  }, [mode, townFailed, retryTown]);

  useEffect(()=>{
    const query=new URLSearchParams(window.location.search);
    const interiorTest=process.env.NEXT_PUBLIC_VERCEL_ENV!=="production"?query.get("interiorTest"):null;
    const caveTest=query.get("goldCaveTest");
    const houseTest=query.get("houseTest");
    const fuelShopNumber=query.get("fuelShopTest");
    const fuelShopTest=/^[1-6]$/.test(fuelShopNumber??"");
    const spawn=query.get("inventoryTest")==="1"||query.has("dumpsterTest")||!!interiorTest||caveTest!==null||houseTest!==null||fuelShopTest;
    const play=query.get("play")==="1"&&!spawn;
    setInventorySpawn(spawn);
    setDashboardEntry(play);
    let active=true;
    useGameStore.setState({inventoryStatus:"loading",inventoryClaimed:[],residentialTestEnabled:false});
    void (async()=>{
      try{
        const response=await fetch("/api/player/inventory",{cache:"no-store"});
        if(!active)return;
        if(response.status===401){useGameStore.setState({inventoryStatus:"guest"});return;}
        if(!response.ok)throw Error();
        const data=await response.json();
        if(!active)return;
        if(!Array.isArray(data.items))throw Error();
        useGameStore.setState({inventoryStatus:"ready",residentialTestEnabled:data.residentialTestEnabled===true,inventoryClaimed:data.items.map((item:{key:string})=>item.key)});
        if(play){
          // Dashboard entry starts at the normal walking spawn after session validation.
          // It does not run the aerial homepage's Play button a second time.
          useGameStore.setState({mode:"street",walkingView:"third",streetEntry:[...townData.streetSpawn],streetEntryYaw:0,selectedId:null});
          setTownAwake(true);
          return;
        }
        if(!spawn)return;
        if(fuelShopTest){
          // Authenticated pilot QA only, while registrations remain closed.
          if(data.caveTestEnabled!==true){setInventorySpawn(false);return;}
          const h=await import("@/lib/westHighway");
          const s=h.westFuelStations[Number(fuelShopNumber)-1];if(!active||!s){setInventorySpawn(false);return;}
          const q=h.westFuelPoint(s,0,21.5);
          useGameStore.setState({mode:"street",walkingView:"third",streetEntry:[q.x,townData.streetSpawn[1],q.z],streetEntryYaw:Math.atan2(-s.nx,-s.nz),selectedId:null});
          setTownAwake(true);return;
        }
        if(houseTest!==null){
          if(data.residentialTestEnabled!==true){setInventorySpawn(false);return;}
          const {residentialDoor}=await import("@/lib/residentialDoors");
          const d=/^[123]$/.test(houseTest)?residentialDoor(Number(houseTest)):undefined;if(!active||!d){setInventorySpawn(false);return;}
          useGameStore.setState({mode:"street",walkingView:"third",testCharacter:"larry",streetEntry:[d.outside.x,townData.streetSpawn[1],d.outside.z],streetEntryYaw:d.spawnYaw,selectedId:null});
          setTownAwake(true);return;
        }
        if(caveTest!==null){
          // Temporary authenticated QA entry; goes away when signups reopen.
          if(data.caveTestEnabled!==true){setInventorySpawn(false);return;}
          const {goldCaveTestEntry}=await import("@/lib/westGoldTrail");
          const entry=goldCaveTestEntry(Number(caveTest));
          if(!active||!entry)return;
          useGameStore.setState({mode:"street",walkingView:"third",streetEntry:[entry.x,townData.streetSpawn[1],entry.z],streetEntryYaw:entry.yaw,selectedId:null});
          setTownAwake(true);
          return;
        }
        if(interiorTest){
          // Preview-only entry at the existing room entrance. Require a real account.
          if(!INTERIOR_CATALOG.some(item=>item.roomId===interiorTest))return;
          const [id,unit]=interiorTest.split("/");
          useGameStore.setState({mode:"interior",interiorId:id,interiorUnit:unit?Number(unit):undefined,interiorExitYaw:null,testCharacter:"larry",selectedId:null});
          return;
        }
        const {dumpsters}=await import("@/lib/streetJump");
        if(!active)return;
        const bin=dumpsters.find(item=>item.id===(query.get("dumpsterTest")||INVENTORY_TEST_ITEM.buildingId));
        if(!bin)return;
        // Existing test spawn behavior remains only for signed-in accounts.
        const lidX=bin.x-bin.nz*bin.width/4,lidZ=bin.z+bin.nx*bin.width/4;
        const x=lidX+bin.nx*(bin.depth/2+1.05),z=lidZ+bin.nz*(bin.depth/2+1.05);
        useGameStore.setState({mode:"street",walkingView:"third",testCharacter:"larry",streetEntry:[x,townData.streetSpawn[1],z],streetEntryYaw:Math.atan2(x-lidX,z-lidZ),selectedId:null});
        setTownAwake(true);
      }catch{if(active)useGameStore.setState({inventoryStatus:"error"});}
    })();
    return ()=>{active=false;useGameStore.setState({inventoryStatus:"off",inventoryClaimed:[],inventoryBusy:false,residentialTestEnabled:false});};
  },[]);

  useEffect(() => {
    const query=new URLSearchParams(window.location.search);
    if(query.get("play")==="1"||query.get("inventoryTest")==="1"||query.has("dumpsterTest")||query.has("interiorTest")||query.has("goldCaveTest")||query.has("houseTest")||query.has("fuelShopTest"))return;
    if(process.env.NEXT_PUBLIC_VERCEL_ENV==="production")return;
    if(query.get("medicalRefuel")==="1"||query.get("medicalRefuel")==="airborne"){
      void Promise.all([import("@/lib/westHighway"),import("@/lib/northFacilities")]).then(([h,n])=>{
        const {x,z,y,yaw}=h.westMedicalRefuelSite;
        useGameStore.setState({mode:"flight",flightId:n.hospitalAirAmbulance.id,medicalParked:{x,z,y,yaw,remote:true},medicalExcursion:false,streetEntry:null,streetEntryYaw:null,selectedId:null});
        setTownAwake(true);
      });return;
    }
    if(query.get("hitchSignTest")==="drive"||query.get("hitchSignTest")==="walk"){
      void Promise.all([import("@/lib/westHighwayPeople"),import("@/lib/carRentals"),import("@/lib/rentalFuel")]).then(([h,c,f])=>{
        const walk=query.get("hitchSignTest")==="walk",pose=h.hitchWarningPreviewPose(walk);
        if(walk)useGameStore.setState({mode:"street",walkingView:"third",streetEntry:[pose.x,townData.streetSpawn[1],pose.z],streetEntryYaw:pose.yaw,selectedId:null});
        else{c.setCarPose("CAR-01",pose);f.setRentalFuel("CAR-01",1);useGameStore.setState({mode:"drive",rentalCarId:"CAR-01",streetEntry:null,streetEntryYaw:null,selectedId:null});}
        setTownAwake(true);
      });return;
    }
    if(query.get("roadUsersTest")==="1"){
      void Promise.all([import("@/lib/westHighwayPeople"),import("@/lib/carRentals"),import("@/lib/rentalFuel")]).then(([h,c,f])=>{
        const pose=h.prepareHighwayPeoplePreview(h.highwayPersonKind(query.get("person")),query.get("collision")==="1",query.get("direction")==="east"?-1:1,query.get("pickup")==="1");
        c.setCarPose("CAR-01",pose);f.setRentalFuel("CAR-01",1);
        useGameStore.setState({mode:"drive",rentalCarId:"CAR-01",streetEntry:null,streetEntryYaw:null,selectedId:null});setTownAwake(true);
      });return;
    }
    if(query.get("pedestrianTrafficTest")==="1"){
      void Promise.all([import("@/lib/westTraffic"),import("@/lib/trafficFleet")]).then(([t,v])=>{
        const p=t.preparePedestrianTrafficPreview(v.trafficKind(query.get("vehicle")));
        useGameStore.setState({mode:"street",walkingView:"third",streetEntry:[p.x,townData.streetSpawn[1],p.z],streetEntryYaw:p.yaw,selectedId:null});setTownAwake(true);
      });return;
    }
    if(query.get("trafficTest")==="1"){
      void Promise.all([import("@/lib/westTraffic"),import("@/lib/carRentals"),import("@/lib/rentalFuel"),import("@/lib/trafficFleet")]).then(([t,c,f,v])=>{
        const kind=v.trafficKind(query.get("vehicle"));
        const test=t.trafficPreview(query.get("direction")==="east"?-1:1,query.get("crash")==="1",query.get("bend")==="1",query.get("scrape")==="1",kind,query.get("shoulder")==="1");
        t.prepareTrafficPreview(test.trafficArc,test.trafficDirection,kind,query.get("fleet")==="1");
        c.setCarPose("CAR-01",test.pose);f.setRentalFuel("CAR-01",1);
        useGameStore.setState({mode:"drive",rentalCarId:"CAR-01",streetEntry:null,streetEntryYaw:null,selectedId:null});setTownAwake(true);
      });return;
    }
    if(query.get("fuelRecoveryTest")==="1"){
      void Promise.all([import("@/lib/fuelRecovery"),import("@/lib/carRentals"),import("@/lib/rentalFuel")]).then(([r,c,f])=>{
        const pose=r.fuelRecoveryTestPose(Number(query.get("station")??"0"));if(!pose)return;
        c.setCarPose("CAR-05",pose);f.setRentalFuel("CAR-05",r.FUEL_RECOVERY_TEST_FUEL);
        useGameStore.setState({mode:"drive",rentalCarId:"CAR-05",streetEntry:null,streetEntryYaw:null,selectedId:null});setTownAwake(true);
      });return;
    }
    if(query.get("wildlifeRecoveryTest")==="1"){
      void Promise.all([import("@/lib/wildlifeRecovery"),import("@/lib/carRentals"),import("@/lib/rentalFuel")]).then(([r,c,f])=>{
        const station=r.wildlifeRecoveryTestStation(Number(query.get("station")??"1"));if(!station)return;
        const test=r.wildlifeRecoveryTestPose(station,query.get("animal")??undefined,query.get("after")==="1");if(!test)return;
        c.setCarPose("CAR-05",test.pose);f.setRentalFuel("CAR-05",.35);
        useGameStore.setState({mode:"drive",rentalCarId:"CAR-05",streetEntry:null,streetEntryYaw:null,selectedId:null});setTownAwake(true);
      });return;
    }
    // Preview-only: inspect the open garage on foot, drive in, or test the future recovery parking pose.
    const garageTest=query.get("garageTest");
    if(garageTest==="walk"||garageTest==="drive"||garageTest==="parked"){
      void Promise.all([import("@/lib/westHighway"),import("@/lib/carRentals"),import("@/lib/rentalFuel")]).then(([h,c,f])=>{
        const station=h.westFuelStations[Number(query.get("station")??"1")-1];if(!station||!h.westFuelGarageEnabled(station))return;
        const l=h.FUEL_GARAGE_LAYOUT,a=l.bayCenter,b=l.approachDepth;
        if(garageTest==="walk"){
          const q=h.westFuelPoint(station,a,b);
          useGameStore.setState({mode:"street",walkingView:"third",streetEntry:[q.x,townData.streetSpawn[1],q.z],streetEntryYaw:Math.atan2(-station.nx,-station.nz),selectedId:null});
        }else{
          const pose=garageTest==="parked"?h.westFuelGaragePose(station):{...h.westFuelPoint(station,a,b),yaw:Math.atan2(-station.nx,-station.nz)};
          c.setCarPose("CAR-05",pose);f.setRentalFuel("CAR-05",.35);
          useGameStore.setState({mode:"drive",rentalCarId:"CAR-05",streetEntry:null,streetEntryYaw:null,selectedId:null});
        }
        setTownAwake(true);
      });return;
    }
    if(query.get("fuelStationTest")==="door"||query.get("fuelStationTest")==="shop"){
      void Promise.all([import("@/lib/westHighway"),import("@/lib/fuelStationDoors"),import("@/lib/carRentals"),import("@/lib/rentalFuel")]).then(([h,d,c,f])=>{
        const s=h.westFuelStations[Number(query.get("station")??"1")-1];if(!s)return;
        const parked=h.westFuelPoint(s,-4,13.7);
        c.setCarPose("CAR-05",{x:parked.x,z:parked.z,yaw:Math.atan2(-s.tx,-s.tz)});f.setRentalFuel("CAR-05",1);
        const q=h.westFuelPoint(s,0,21.5);
        if(query.get("fuelStationTest")==="shop")useGameStore.setState({mode:"interior",interiorId:d.fuelShopId(s),selectedId:null});
        else useGameStore.setState({mode:"street",walkingView:"third",streetEntry:[q.x,townData.streetSpawn[1],q.z],streetEntryYaw:Math.atan2(-s.nx,-s.nz),selectedId:null});
        setTownAwake(true);
      });return;
    }
    if(query.get("fuelStationTest")==="1"||query.get("fuelStationTest")==="pump"){
      void Promise.all([import("@/lib/westHighway"),import("@/lib/carRentals"),import("@/lib/rentalFuel")]).then(([h,c,f])=>{
        const s=h.westFuelStations[Number(query.get("station")??"1")-1];if(!s)return;
        const pump=query.get("fuelStationTest")==="pump",heading=h.westRoadPose(s.d-35);
        const q=pump?h.westFuelPoint(s,-4,13.7):{x:heading.x-heading.tz*.97,z:heading.z+heading.tx*.97};
        const yaw=pump?Math.atan2(-s.tx,-s.tz):Math.atan2(-heading.tx,-heading.tz);
        c.setCarPose("CAR-05",{x:q.x,z:q.z,yaw});f.setRentalFuel("CAR-05",.25);
        useGameStore.setState({mode:"drive",rentalCarId:"CAR-05",streetEntry:null,streetEntryYaw:null,selectedId:null});setTownAwake(true);
      });return;
    }
    // Preview-only direct walking test. Keep the public postcard flow unchanged.
    if(query.get("cameraTest")==="1"){
      useGameStore.setState({
        mode:"street", walkingView:"third", testCharacter:"larry",
        streetEntry:[...townData.streetSpawn], streetEntryYaw:0, selectedId:null
      });
      setTownAwake(true);
      return;
    }
    // Preview-only spawn just before the former rainy-mountain closure.
    if(query.get("enchanted")==="1"||query.get("enchanted")==="grove"||query.get("enchanted")==="deep"||query.get("enchanted")==="gate"||query.get("enchanted")==="den"||query.get("enchanted")==="return"){
      void import("@/lib/southAdventure").then(({routeAtZ,ENCHANTED_START_Z,ENCHANTED_GROVE_Z,GOBLIN_HIDEOUT_Z,WITCH_DEN_Z,ADVENTURE_END_Z})=>{
        const z=query.get("enchanted")==="gate"?ADVENTURE_END_Z-8:query.get("enchanted")==="return"?ENCHANTED_GROVE_Z+9:query.get("enchanted")==="den"?WITCH_DEN_Z-8:query.get("enchanted")==="deep"?GOBLIN_HIDEOUT_Z-12:query.get("enchanted")==="grove"?ENCHANTED_GROVE_Z-9:ENCHANTED_START_Z-7;
        const p=routeAtZ(z),n=routeAtZ(z+(query.get("enchanted")==="return"?-2:2));
        useGameStore.setState({mode:"street",walkingView:"third",streetEntry:[p.x,townData.streetSpawn[1],p.z],streetEntryYaw:Math.atan2(p.x-n.x,p.z-n.z),selectedId:null});
        setTownAwake(true);
      });return;
    }
    const wildlife=query.get("wildlife");
    if(wildlife==="bear"||wildlife==="wolf"){
      void import("@/lib/westGoldTrail").then(({goldDenByNumber})=>{
        const den=goldDenByNumber(wildlife==="bear"?1:2);if(!den)return;
        const p=den.points[3],n=den.points[4];
        useGameStore.setState({mode:"street",streetEntry:[p.x,townData.streetSpawn[1],p.z],streetEntryYaw:Math.atan2(p.x-n.x,p.z-n.z),selectedId:null});
        setTownAwake(true);
      });return;
    }
    if(wildlife==="moose"||wildlife==="deer"||wildlife==="rabbit"){
      void import("@/lib/westHighway").then(({westRoadPose})=>{
        // Face the starting bank at a known dry wildlife crossing.
        const id=wildlife==="deer"?0:wildlife==="rabbit"?1:2,side=id%2===0?1:-1;
        const p=westRoadPose(id*232.294473+85);
        const x=p.x+p.tx*3,z=p.z+p.tz*3;
        useGameStore.setState({mode:"street",streetEntry:[x,townData.streetSpawn[1],z],streetEntryYaw:Math.atan2(side*p.tz,-side*p.tx),selectedId:null});
        setTownAwake(true);
      });return;
    }
    if(wildlife==="highway"){
      void import("@/lib/westHighway").then(({westRoadPose})=>{
        const p=westRoadPose(35),q=westRoadPose(85);
        useGameStore.setState({mode:"street",streetEntry:[p.x,townData.streetSpawn[1],p.z],streetEntryYaw:Math.atan2(p.x-q.x,p.z-q.z),selectedId:null});
        setTownAwake(true);
      });return;
    }
    if(wildlife==="storm"){
      void import("@/lib/southAdventure").then(({routeAtZ})=>{
        const p=routeAtZ(519),n=routeAtZ(523);
        useGameStore.setState({mode:"street",streetEntry:[p.x,townData.streetSpawn[1],p.z],streetEntryYaw:Math.atan2(p.x-n.x,p.z-n.z),selectedId:null});
        setTownAwake(true);
      });return;
    }
    const cave=query.get("goldCave");
    if(cave!==null&&process.env.NEXT_PUBLIC_VERCEL_ENV!=="production"){
      const number=Number(cave);if(!Number.isInteger(number))return;
      void import("@/lib/westGoldTrail").then(({goldDenByNumber})=>{
        const den=goldDenByNumber(number);if(!den)return;
        const p=den.points[3],n=den.points[4];
        useGameStore.setState({mode:"street",walkingView:"third",streetEntry:[p.x,townData.streetSpawn[1],p.z],streetEntryYaw:Math.atan2(p.x-n.x,p.z-n.z),selectedId:null});
        setTownAwake(true);
      });return;
    }
    const gold=query.get("goldTrail");
    if(gold!==null&&process.env.NEXT_PUBLIC_VERCEL_ENV!=="production"){
      const km=Number(gold);if(!Number.isFinite(km))return;
      void import("@/lib/westGoldTrail").then(({goldTestPoint})=>{
        const p=goldTestPoint(km);
        useGameStore.setState({mode:"street",streetEntry:[p.x,townData.streetSpawn[1],p.z],streetEntryYaw:Math.PI/2,selectedId:null});
        setTownAwake(true);
      });return;
    }
    const raw=query.get("westLot");
    if(!raw)return;
    const id=Number(raw);
    void import("@/lib/westHighway").then(async ({westLotById,WEST_OPEN_LOTS,westTerrainSurface})=>{
      const lot=westLotById(id);if(!lot||id>WEST_OPEN_LOTS)return;
      const state=useGameStore.getState();
      const params=new URLSearchParams(window.location.search);
      if(params.get("flight")==="1"){
        const {hospitalAirAmbulance}=await import("@/lib/northFacilities");
        // All open lots now have structures; the old centre-of-lot spawn is
        // no longer safe. Start above the road alongside the named property.
        const x=lot.roadX,z=lot.roadZ;
        useGameStore.setState({mode:"flight",flightId:hospitalAirAmbulance.id,medicalParked:{x,z,y:westTerrainSurface(x,z),yaw:Math.atan2(-lot.tx,-lot.tz)-Math.PI,remote:true},medicalExcursion:false,streetEntry:null,streetEntryYaw:null,selectedId:null});
      }else if(params.get("drive")==="1"){
        const {setCarPose}=await import("@/lib/carRentals");
        setCarPose("CAR-05",{x:lot.roadX,z:lot.roadZ,yaw:Math.atan2(-lot.tx,-lot.tz)});
        useGameStore.setState({mode:"drive",rentalCarId:"CAR-05",streetEntry:null,streetEntryYaw:null,selectedId:null});
      }else{
        const x=lot.roadX+lot.nx*4.7+lot.tx*2.2,z=lot.roadZ+lot.nz*4.7+lot.tz*2.2;
        useGameStore.setState({mode:"street",streetEntry:[x,townData.streetSpawn[1],z],streetEntryYaw:Math.atan2(x-(lot.markerX-lot.tx*2.5),z-(lot.markerZ-lot.tz*2.5)),selectedId:null});
      }
      if(state.mode==="aerial")setTownAwake(true);
    });
  },[]);

  const highwayMedicalNoticeUntil=useGameStore(s=>s.highwayMedicalNoticeUntil);
  useEffect(()=>{
    if(!highwayMedicalNoticeUntil)return;
    const clear=()=>useGameStore.setState({highwayMedicalNoticeUntil:0});
    if(mode!=="street"){clear();return;}
    const timer=window.setTimeout(clear,Math.max(0,highwayMedicalNoticeUntil-Date.now()));
    return()=>window.clearTimeout(timer);
  },[highwayMedicalNoticeUntil,mode]);
  const boatCrashNotice = useGameStore((state) => state.boatCrashNotice);
  useEffect(() => {
    if (!boatCrashNotice) return;
    if (mode !== "street") { useGameStore.setState({boatCrashNotice:false}); return; }
    const timeout=window.setTimeout(()=>useGameStore.setState({boatCrashNotice:false}),10000);
    return ()=>window.clearTimeout(timeout);
  }, [boatCrashNotice,mode]);
  const boatFuelOutNotice = useGameStore((state) => state.boatFuelOutNotice);
  useEffect(() => {
    if (!boatFuelOutNotice) return;
    if (mode !== "street") { useGameStore.setState({boatFuelOutNotice:false}); return; }
    const timeout=window.setTimeout(()=>useGameStore.setState({boatFuelOutNotice:false}),12000);
    return ()=>window.clearTimeout(timeout);
  }, [boatFuelOutNotice,mode]);
  const fuelOutNotice = useGameStore((state) => state.fuelOutNotice);
  const flightCrashNotice = useGameStore((state) => state.flightCrashNotice);
  useEffect(() => {
    if (!flightCrashNotice) return;
    if (mode !== "street") { useGameStore.setState({flightCrashNotice:false}); return; }
    const timer=window.setTimeout(()=>useGameStore.setState({flightCrashNotice:false}),6500);
    return ()=>window.clearTimeout(timer);
  },[flightCrashNotice,mode]);
  useEffect(() => {
    if (!fuelOutNotice) return;
    if (mode !== "street") { useGameStore.setState({fuelOutNotice:false}); return; }
    const timeout=window.setTimeout(()=>useGameStore.setState({fuelOutNotice:false}),18000);
    return ()=>window.clearTimeout(timeout);
  }, [fuelOutNotice,mode]);

  // Fetch the town code during idle time; do not create a WebGL context
  // until the visitor touches the compass, enters the demo or picks a destination.
  useEffect(() => {
    if (townAwake || mode !== "aerial") return;
    let idleId: number | undefined;
    const timer = window.setTimeout(() => {
      const preload = () => { void import("@/components/scene/TownCanvas").catch(() => {}); };
      if (typeof window.requestIdleCallback === "function") idleId = window.requestIdleCallback(preload);
      else preload();
    }, 4000);
    return () => {
      window.clearTimeout(timer);
      if (idleId !== undefined) window.cancelIdleCallback(idleId);
    };
  }, [townAwake, mode]);

  // Interiors are not needed on the landing page.
  useEffect(() => {
    if (!townReady || mode !== "street") return;
    let idleId: number | undefined;
    const timer = window.setTimeout(() => {
      const preload = () => { void import("@/components/interior/InteriorCanvas").catch(() => {}); };
      if (typeof window.requestIdleCallback === "function") idleId = window.requestIdleCallback(preload);
      else preload();
    }, 4000);
    return () => {
      window.clearTimeout(timer);
      if (idleId !== undefined) window.cancelIdleCallback(idleId);
    };
  }, [mode, townReady]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.code !== "KeyF" || event.repeat || event.ctrlKey || event.altKey || event.metaKey || event.defaultPrevented) return;
      const { mode, playerPosition } = useGameStore.getState();
      if (mode !== "street") return;

      const target = event.target;
      if (
        target instanceof HTMLInputElement ||
        target instanceof HTMLTextAreaElement ||
        target instanceof HTMLSelectElement ||
        (target instanceof HTMLElement && target.isContentEditable)
      ) {
        return;
      }

      if(tryOpenBusinessDoorEntry(playerPosition[0],playerPosition[2]))event.preventDefault();
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  return (
    <main id="loogans-game-root" className="h-screen w-screen overflow-hidden bg-slate-950">
      {mode === "interior" ? <InteriorCanvas /> : (
        <>
          {(townAwake || mode !== "aerial") && (
            <TownRenderBoundary key={attempt} onError={onTownError}>
              <TownCanvas onReady={markTownReady} />
            </TownRenderBoundary>
          )}
          <TownPostcard visible={!townReady} loading={(townAwake || mode !== "aerial") && !townReady && !townFailed} failed={townFailed} onRetry={retryTown} />
        </>
      )}
      <TitleChrome />
      {!(dashboardEntry&&inventoryStatus==="loading")&&<TopHud />}
      {dashboardEntry&&inventoryStatus==="loading"&&<div role="status" className="fixed left-1/2 top-1/2 z-[90] w-max max-w-[92vw] -translate-x-1/2 -translate-y-1/2 rounded-lg bg-slate-950/90 p-4 text-sm text-white">Entering the game…</div>}
      {dashboardEntry&&inventoryStatus==="guest"&&<div role="status" className="fixed left-1/2 top-20 z-[90] w-max max-w-[92vw] -translate-x-1/2 rounded-lg border border-emerald-400 bg-slate-950 p-4 text-sm text-white">Sign in to enter as a player. <a href="/player-account" className="font-bold text-emerald-300 underline">Player account</a></div>}
      {dashboardEntry&&inventoryStatus==="error"&&<div role="alert" className="fixed left-1/2 top-20 z-[90] w-max max-w-[92vw] -translate-x-1/2 rounded-lg border border-amber-400 bg-slate-950 p-4 text-sm text-white">Player account unavailable. Refresh to retry.</div>}
      <GuestCollectionNotice />
      <RentalRecoveryNotice />
      {inventorySpawn&&inventoryStatus==="guest"&&<div role="status" className="fixed left-1/2 top-20 z-[90] w-max max-w-[92vw] -translate-x-1/2 rounded-lg border border-emerald-400 bg-slate-950 p-4 text-center text-sm text-white">Sign in first to test inventory. <a href="/player-account" className="font-bold text-emerald-300 underline">Player account</a></div>}
      {inventorySpawn&&inventoryStatus==="error"&&<div role="alert" className="fixed left-1/2 top-20 z-[90] w-max max-w-[92vw] -translate-x-1/2 rounded-lg border border-amber-400 bg-slate-950 p-4 text-sm text-white">Inventory test unavailable. Refresh to retry.</div>}
      {mode === "aerial" ? <TownDirectory /> : null}
      {mode === "aerial" ? <ControlsLegend onWakeTown={townFailed ? retryTown : wakeTown} /> : null}
      <MobileControls />
      {mode === "drive" && (
        <div className="pointer-events-none fixed bottom-3 left-1/2 z-[65] hidden w-max max-w-[calc(100vw-1.5rem)] -translate-x-1/2 rounded-md bg-slate-950/80 px-3 py-1.5 text-center text-xs font-medium text-white shadow-md [@media(pointer:fine)]:block">
          Mouse: steer · Hold W: accelerate · Release W: slow · S: brake/reverse · Space: hard brake · E: exit stopped
        </div>
      )}
      {mode === "golfCart" && (
        <div className="pointer-events-none fixed bottom-3 left-1/2 z-[65] hidden w-max max-w-[calc(100vw-1.5rem)] -translate-x-1/2 rounded-md bg-slate-950/80 px-3 py-1.5 text-center text-xs font-medium text-white shadow-md [@media(pointer:fine)]:block">
          Mouse: steer · W: accelerate · S: brake/reverse · Space: stop · E: exit
        </div>
      )}
      {mode === "boat" && (
        <div className="pointer-events-none fixed bottom-3 left-1/2 z-[65] hidden w-max max-w-[calc(100vw-1.5rem)] -translate-x-1/2 rounded-md bg-slate-950/80 px-3 py-1.5 text-center text-xs font-medium text-white shadow-md [@media(pointer:fine)]:block">
          Mouse: steer · Hold W: throttle · Release W: coast · S: brake/reverse · Space: stop · E: dock at your berth
        </div>
      )}
      <ProximityPrompt />
      <EconomyFooter />
      {mode === "aerial" ? <LegalLinks /> : null}
      <ModeFade />
      {mode==="street" && highwayMedicalNoticeUntil>0 && (
        <div role="alert" className="pointer-events-none fixed inset-x-0 top-16 z-[85] flex justify-center px-4">
          <div className="w-full max-w-lg rounded-lg border-2 border-red-500 bg-slate-950/95 px-5 py-4 text-center text-white shadow-xl">
            <p className="text-xl font-bold text-red-300">The highway has right of way.</p>
            <p className="mt-1 text-base font-semibold">Your unexpected Air Ambulance ride resulted in an enormous $500 bill.</p>
            <p className="mt-2 text-sm text-amber-200">In-game bill: $500 Loogan Bucks. No balance deducted during beta.</p>
          </div>
        </div>
      )}
      {mode==="street" && flightCrashNotice && (
        <div role="alert" className="pointer-events-none fixed inset-0 z-[85] flex items-start justify-center px-4 pt-20">
          <div className="absolute inset-0 bg-red-600/50 motion-reduce:hidden" style={{animation:"flightCrashFlash .55s ease-out both"}} />
          <style>{`@keyframes flightCrashFlash { from { opacity:1 } to { opacity:0 } }`}</style>
          <div className="relative w-full max-w-lg rounded-lg border-2 border-red-500 bg-slate-950/95 px-5 py-4 text-center text-white shadow-xl">
            <p className="text-xl font-bold text-red-300">Swift move, X-Lax.</p>
            <p className="mt-1 text-base font-semibold">Now you get to start over again.</p>
          </div>
        </div>
      )}
      {mode==="street" && boatCrashNotice && (
        <div role="status" className="pointer-events-none fixed inset-x-0 top-16 z-[80] flex justify-center px-4">
          <div className="w-full max-w-lg rounded-lg border-2 border-red-500 bg-slate-950/95 px-5 py-4 text-center text-white shadow-xl">
            <p className="text-xl font-bold text-red-300">Nice parking job, Captain.</p>
            <p className="mt-1 text-base font-semibold">You crashed into another watercraft. Your boat has been returned to the marina.</p>
            <p className="mt-2 text-sm text-amber-200">No Loogan Bucks deducted during beta.</p>
          </div>
        </div>
      )}
      {mode==="street" && boatFuelOutNotice && (
        <div role="status" className="pointer-events-none fixed inset-x-0 top-16 z-[80] flex justify-center px-4">
          <div className="w-full max-w-lg rounded-lg border-2 border-amber-400 bg-slate-950/95 px-5 py-4 text-center text-white shadow-xl">
            <p className="text-xl font-bold text-amber-300">Congratulations, Captain.</p>
            <p className="mt-1 text-base font-semibold">You ran out of fuel. Your boat has been returned to the marina.</p>
            <p className="mt-2 text-sm text-amber-200">Next time, keep an eye on the fuel gauge. No Loogan Bucks deducted during beta.</p>
          </div>
        </div>
      )}
      {mode==="street" && fuelOutNotice && (
        <div role="status" className="pointer-events-none fixed inset-x-0 top-16 z-[80] flex justify-center px-4">
          <div className="w-full max-w-lg rounded-lg border-2 border-amber-400 bg-slate-950/95 px-5 py-4 text-center text-white shadow-xl">
            <p className="text-xl font-bold text-amber-300">Congratulations, genius.</p>
            <p className="mt-1 text-base font-semibold">You ran out of fuel. Your flying instructor is deeply disappointed.</p>
            <p className="mt-2 text-sm text-amber-200">Hop back in, let&apos;s try again.</p>
          </div>
        </div>
      )}
      {mode==="street" && <CasinoLobby />}
    </main>
  );
}


