import {formatLegacyPointsAsLooganBucks} from "@/lib/looganBucks";
import { create } from "zustand";
import type { ForestGoodId } from "@/lib/forestEncounters";
import { inventoryItemBySource, type InventoryToolImpact } from "@/lib/playerInventory";
import { normalizeHeading } from "@/lib/compass";

export const GUEST_COLLECTION_MESSAGE = "Create a free account to collect all items!";
export const GUEST_COLLECTION_NOTICE_MS = 4500;

export type MedicalParkedPose={x:number;z:number;y:number;yaw:number;remote:boolean};

type GameMode = "aerial" | "street" | "interior" | "flight" | "drive" | "boat" | "golfCart";
type PlayerPosition = [number, number, number];
type FocusPosition = [number, number, number];

type GameState = {
  testCharacter: "larry" | "barry" | "garry";
  setTestCharacter: (character: "larry" | "barry" | "garry") => void;
  mode: GameMode;
  walkingView: "third" | "first";
  // Earn/purchase mechanics will set this flag in a later gameplay update.
  spellProtected: boolean;
  // Ordinary, non-monetary preview loot. Separate from wallet-backed assets.
  forestGoods: ForestGoodId[];
  claimedForestGoods: ForestGoodId[];
  // Activated Google players can collect the enabled dumpster catalogue.
  inventoryStatus: "off"|"loading"|"ready"|"guest"|"error";
  inventoryClaimed:string[];
  residentialTestEnabled:boolean;
  inventoryBusy:boolean;
  collectionNotice:string;
  requestCollection: (source?:string,impact?:InventoryToolImpact) => false;
  guestCollectionNoticeUntil: number;
  collectForestGood: (id: ForestGoodId) => boolean;
  stealForestGood: () => ForestGoodId | null;
  toggleWalkingView: () => void;
  flightId: string | null;
  rentalCarId: string | null;
  boatId: string | null;
  golfCartId: string | null;
  fuelOutNotice: boolean;
  rentalRecoveryNotice: {reason:"wildlife"|"fuel"|"traffic"|"arrest";animal?:string;station:string;message:string;until:number}|null;
  boatFuelOutNotice: boolean;
  boatCrashNotice: boolean;
  flightCrashNotice: boolean;
  highwayMedicalNoticeUntil: number;
  medicalParked: MedicalParkedPose | null;
  medicalExcursion: boolean;
  setMode: (mode: GameMode) => void;
  businessEntryLockUntil:number;
  interiorId: string | null;
  interiorUnit?: number;
  interiorExitYaw: number | null;
  setInteriorId: (id: string | null, unit?: number, exitYaw?: number|null) => void;
  selectedId: string | null;
  setSelectedId: (id: string | null) => void;
  playerPosition: PlayerPosition;
  setPlayerPosition: (position: PlayerPosition) => void;
  streetEntry: PlayerPosition | null;
  setStreetEntry: (position: PlayerPosition | null) => void;
  streetEntryYaw: number | null;
  setStreetEntryYaw: (yaw: number | null) => void;
  focusNonce: number;
  focusPosition: FocusPosition | null;
  requestFocus: (position: FocusPosition) => void;
  aerialHeading: number;
  setAerialHeading: (heading: number) => void;
  resetNonce: number;
  requestAerialReset: () => void;
};

export const useGameStore = create<GameState>((set,get) => ({
  testCharacter: "larry",
  setTestCharacter: (testCharacter) => set({ testCharacter }),
  mode: "aerial",
  walkingView: "third",
  spellProtected: false,
  forestGoods: [],
  claimedForestGoods: [],
  guestCollectionNoticeUntil: 0,
  inventoryStatus:"off",inventoryClaimed:[],inventoryBusy:false,residentialTestEnabled:false,collectionNotice:GUEST_COLLECTION_MESSAGE,
  requestCollection: (source,impact) => {
    const state=get();
    const notice=(message:string)=>set({collectionNotice:message,guestCollectionNoticeUntil:Date.now()+GUEST_COLLECTION_NOTICE_MS});
    if(state.inventoryStatus==="ready"){
      const item=inventoryItemBySource(source);
      if(!item?.enabled||(item.kind==="residential"&&!state.residentialTestEnabled)){notice("This collectible is not enabled yet.");return false;}
      // Require a genuine tool attempt, but an existing discovery takes precedence
      // over the required character/hand. The server covers stale inventory caches.
      if(!impact||impact.character!==state.testCharacter||(impact.side!==-1&&impact.side!==1))return false;
      if(state.inventoryClaimed.includes(item.key)){notice("Already collected: "+item.name+". It is in your inventory.");return false;}
      if(state.inventoryBusy)return false;
      set({inventoryBusy:true});
      void (async()=>{
        try{
          const response=await fetch("/api/player/inventory",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({itemKey:item.key,character:impact.character,side:impact.side})});
          const result=await response.json();
          if(response.status===401){set({inventoryStatus:"guest",inventoryClaimed:[],residentialTestEnabled:false});notice(GUEST_COLLECTION_MESSAGE);return;}
          // An incorrect hit is intentionally silent; the object shake is the clue.
          if(response.status===400&&result.code==="WRONG_TOOL"){set({guestCollectionNoticeUntil:0});return;}
          if(response.status===429){notice("Collecting too quickly. Please wait a moment.");return;}
          if(!response.ok||!Array.isArray(result.items)||!result.items.some((entry:{key:string})=>entry.key===item.key))throw Error();
          set({inventoryClaimed:result.items.map((entry:{key:string})=>entry.key)});
          const badges=Array.isArray(result.badges)?result.badges.flatMap((b:{name?:string})=>typeof b?.name==="string"&&b.name?[b.name]:[]):[];
          notice(result.collected
            ?"Collected: "+item.name+(Number.isSafeInteger(result.pointsAwarded)&&result.pointsAwarded>0?" · +"+formatLegacyPointsAsLooganBucks(result.pointsAwarded)+" Loogan Bucks":"")+". Saved to your inventory."+(badges.length?" Badge unlocked: "+badges.join(", ")+".":"")
            :"Already collected: "+item.name+". It is in your inventory.");
        }catch{notice("Could not save item. Please try again.");}
        finally{set({inventoryBusy:false});}
      })();
    }else notice(state.inventoryStatus==="loading"?"Loading your inventory…":state.inventoryStatus==="error"?"Inventory unavailable. Refresh to retry.":GUEST_COLLECTION_MESSAGE);
    return false;
  },
  collectForestGood: id => {
    if (get().claimedForestGoods.includes(id)) return false;
    return get().requestCollection();
  },
  stealForestGood: ()=>{
    const item=get().forestGoods[0];if(!item)return null;
    set(state=>({forestGoods:state.forestGoods.filter(g=>g!==item)}));return item;
  },
  toggleWalkingView: () => set((state) => ({walkingView: state.walkingView === "third" ? "first" : "third"})),
  flightId: null,
  rentalCarId: null,
  boatId: null,
  golfCartId: null,
  fuelOutNotice: false,
  rentalRecoveryNotice:null,
  boatFuelOutNotice: false,
  boatCrashNotice: false,
  flightCrashNotice: false,
  highwayMedicalNoticeUntil: 0,
  medicalParked: null,
  medicalExcursion: false,
  setMode: (mode) => set((state)=>({mode,medicalExcursion:mode==="street"?state.medicalExcursion:false})),
  businessEntryLockUntil:0,
  interiorId: null,
  interiorExitYaw: null,
  setInteriorId: (id, unit, exitYaw) => set((state)=>({ interiorId:id,interiorUnit:unit,interiorExitYaw:id?(exitYaw??(state.interiorId===id?state.interiorExitYaw:null)):null })),
  selectedId: null,
  setSelectedId: (id) => set({ selectedId: id }),
  playerPosition: [0, 0, 0],
  setPlayerPosition: (position) =>
    set((state) => {
      const [x, y, z] = state.playerPosition;
      if (
        Math.abs(position[0] - x) <= 0.001 &&
        Math.abs(position[1] - y) <= 0.001 &&
        Math.abs(position[2] - z) <= 0.001
      ) {
        return state;
      }
      return { playerPosition: position };
    }),
  streetEntry: null,
  setStreetEntry: (position) => set({ streetEntry: position }),
  streetEntryYaw: null,
  setStreetEntryYaw: (yaw) => set({ streetEntryYaw: yaw }),
  focusNonce: 0,
  focusPosition: null,
  requestFocus: (position) =>
    set((state) => ({
      focusPosition: position,
      focusNonce: state.focusNonce + 1,
      aerialHeading: 0,
    })),
  aerialHeading: 0,
  setAerialHeading: (heading) => set({ aerialHeading: normalizeHeading(heading) }),
  resetNonce: 0,
  requestAerialReset: () =>
    set((state) => ({
      focusPosition: null,
      resetNonce: state.resetNonce + 1,
      aerialHeading: 0,
    })),
}));

