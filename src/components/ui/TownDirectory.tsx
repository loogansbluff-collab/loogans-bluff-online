"use client";

import { useEffect, useMemo, useState } from "react";
import { townData } from "@/data/town";
import { enterStreetInFront } from "@/lib/enterBuildingStreet";
import { isSouthTreeLotId } from "@/lib/southDecor";

const AQUATICS_SOURCE_ID = "LB-COMMUNITY-001";
const AQUATICS_DIRECTORY_ID = "LB-AQUATICS-001";

// Directory labels only; the world data, property IDs and storefront artwork stay unchanged.
const DIRECTORY_NAMES: Record<string, string> = {
  "LB-COPSHOP-001": "Police Department",
  "LB-JAIL-001": "Bail Bonds",
  "LB-MEDICAL-001": "Medical Clinic",
  "LB-TOWNHALL-001": "Town Hall",
  "LB-HOME-001": "Bank",
  "LB-HOME-002": "General Store",
  "LB-DUMPHOUSE-001": "Real Estate Office",
  "LB-BARN-001": "Auto Repair & Towing",
  "LB-BARN-002": "Feed & Farm Supply",
  "LB-HOME-003": "Diner",
  "LB-HOME-004": "Motel",
  "LB-GAS-001": "Gas Station",
  "LB-TAVERN-001": "Sports Bar & Grill",
  "LB-REPAIR-001": "Pawn Shop",
  "LB-TUNES-001": "Music Hall",
  "LB-THEATER-001": "Movie Theatre",
  "LB-DONUTS-001": "Donut Shop",
  "LB-COMMUNITY-001": "Aquatics Centre",
  "LB-HOSPITAL-001": "General Hospital",
  "LB-SOCKFACTORY-001": "Sock Factory",
};

const DIRECTORY_ALIASES: Record<string, string> = {
  "LB-THEATER-001": "movie theater cinema movies",
  "LB-TUNES-001": "music venue songs artists playlists",
  "LB-DONUTS-001": "donuts doughnuts doughnut shop",
  "LB-COMMUNITY-001": "aquatic center aquatics center pool swimming community hall",
  "LB-HOSPITAL-001": "medical emergency hospital ambulance restricted rooftop helipad",
  "LB-SOCKFACTORY-001": "factory industry socks",
  "LB-GAS-001": "fuel petrol gas station",
  "LB-DUMPHOUSE-001": "realty property office",
  "LB-REPAIR-001": "pawnshop pawn broker",
};

type DirectoryEntry = {
  id: string;
  name: string;
  displayId: string;
  search: string;
} & (
  | { kind: "building"; detail?: string }
  | { kind: "directions"; directions: string }
);

const DESTINATIONS: DirectoryEntry[] = [
  {
    kind: "directions", id: "marina", name: "Bluff Marina & Boat Launch",
    displayId: "Directions only", search: "marina resort boat launch docks sailboats speedboats waterfront parking golf fishing",
    directions: "Walk across the east bridge using its pedestrian walkway, or drive across and follow the marina highway to the waterfront parking lot. On foot, you can also follow the Bluff Marina trail from the south edge of the golf course. If flying, land at the marked public marina landing pad. Park your vehicle before walking onto the pier. Face a red or teal speedboat and walk forward to board. Explore the ocean for free in the demo. Red and orange buoys mark the boating perimeter; paired buoys lead back to the marina. Return to your berth, stop and press E to dock and exit.",
  },
  {
    kind: "directions",
    id: "airport",
    name: "Airport & Gyrocopter Rentals",
    displayId: "Directions only",
    search: "bluff airport gyrocopter helicopter rentals flight flying",
    directions: "Walk across the western bridge using its pedestrian walkway, then follow the separate gravel trail alongside the highway to Bluff Airport. Stay on the gravel trail: pedestrians cannot enter the highway except at marked crossings for the hospital and airport. If driving, use the vehicle deck and follow highway signs at the T-junction. Rent a car if you want to get there faster. If already flying, return to the airport’s designated aircraft landing area. Gyrocopter flights are free in the current demo; rentals are planned for the full game.",
  },
  {
    kind: "directions",
    id: "casino",
    name: "Casino",
    displayId: "Directions only",
    search: "bluff casino",
    directions: "Walk across the east lake bridge using its pedestrian walkway, or drive across and follow the casino signs. On foot, use the casino walkway or follow the resort highway. If driving, turn into the rear casino parking lot. If flying, land at the marked public casino landing pad.",
  },
];

function getDirectoryBuildingName(id: string, name: string) {
  return DIRECTORY_NAMES[id] ?? name.replace(/^(?:Loogans(?: Bluff)?|Bluff)\s+/i, "");
}

function getDirectoryBuildingId(id: string) {
  return id === AQUATICS_SOURCE_ID ? AQUATICS_DIRECTORY_ID : id;
}

export default function TownDirectory() {
  const [expanded, setExpanded] = useState(false);
  const [filter, setFilter] = useState("");
  const [openDirections, setOpenDirections] = useState<string | null>(null);
  const [touchCapable, setTouchCapable] = useState(false);
  const [keyboardActive, setKeyboardActive] = useState(false);

  useEffect(() => {
    const updateInputMode = () => {
      setTouchCapable(window.matchMedia("(pointer: coarse)").matches || navigator.maxTouchPoints > 0);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.isTrusted) setKeyboardActive(true);
    };

    updateInputMode();
    window.addEventListener("resize", updateInputMode);
    window.addEventListener("keydown", onKeyDown);

    return () => {
      window.removeEventListener("resize", updateInputMode);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, []);

  const normalizedFilter = filter.trim().toLowerCase();
  const entries = useMemo(() => {
    const buildings: DirectoryEntry[] = townData.buildings.map((item) => ({
      kind: "building",
      id: item.id,
      name: getDirectoryBuildingName(item.id, item.name),
      displayId: getDirectoryBuildingId(item.id),
      search: [item.name, item.id, DIRECTORY_ALIASES[item.id] ?? ""].join(" "),
      detail: item.id === "LB-THEATER-001" ? "Shorts and full episodes" : item.id === "LB-TUNES-001" ? "Artist playlists" : item.id === "LB-HOSPITAL-001" ? "Reception · rooftop elevator" : item.id === "LB-SOCKFACTORY-001" ? "Exterior only · Under construction" : undefined,
    }));
    return [...buildings, ...DESTINATIONS]
      .filter((entry) => !normalizedFilter ||
        [entry.name, entry.displayId, entry.search].some((value) => value.toLowerCase().includes(normalizedFilter)))
      .sort((a, b) => a.name.localeCompare(b.name, undefined, { sensitivity: "base" }));
  }, [normalizedFilter]);
  const lots = useMemo(
    () =>
      townData.lots.filter(
        (item) =>
          !isSouthTreeLotId(item.id) &&
          (!normalizedFilter ||
            item.name.toLowerCase().includes(normalizedFilter) ||
            item.id.toLowerCase().includes(normalizedFilter)),
      ),
    [normalizedFilter],
  );

  const mobileTouchOnly = touchCapable && !keyboardActive;

  return (
    <aside
      className={
        expanded
          ? "fixed bottom-6 right-4 z-[60] w-[min(19rem,calc(100vw-2rem))] rounded-xl border border-white/10 bg-slate-950 text-white shadow-2xl backdrop-blur-sm"
          : `fixed bottom-4 right-3 z-20 w-auto ${mobileTouchOnly ? "" : "lg:bottom-6 lg:right-4"}`
      }
    >
      <button
        type="button"
        onClick={() => setExpanded((value) => !value)}
        className={
          expanded
            ? "flex w-full items-center justify-between px-4 py-3 text-left text-sm font-semibold"
            : "rounded bg-slate-900/90 px-3 py-2 text-xs font-semibold text-white shadow-lg sm:px-4 sm:text-sm"
        }
        aria-expanded={expanded}
      >
        <span>TOWN DIRECTORY</span>
        {expanded ? <span className="text-slate-400">−</span> : null}
      </button>

      {expanded ? (
        <div className="border-t border-white/10 p-3">
          <input
            type="text"
            value={filter}
            onChange={(event) => setFilter(event.target.value)}
            placeholder="Search by name or ID"
            className="mb-3 w-full rounded border border-white/10 bg-black/30 px-3 py-2 text-xs text-white outline-none placeholder:text-slate-500 focus:border-white/30"
          />

          <div className="max-h-[min(56dvh,calc(100dvh-10rem))] space-y-4 overflow-y-auto overscroll-contain pr-1">
            <section>
              <div className="mb-1 text-[10px] font-semibold uppercase tracking-wider text-slate-500">Businesses &amp; Destinations</div>
              <div className="space-y-1">
                {entries.map((entry) =>
                  entry.kind === "directions" ? (
                    <div key={entry.id}>
                      <button
                        type="button"
                        onClick={() => setOpenDirections((current) => current === entry.id ? null : entry.id)}
                        aria-expanded={openDirections === entry.id}
                        className="block w-full rounded px-2 py-2 text-left hover:bg-white/10"
                      >
                        <div className="flex items-center justify-between gap-2 text-xs font-medium">
                          <span>{entry.name}</span>
                          <span className="text-slate-400" aria-hidden="true">{openDirections === entry.id ? "−" : "+"}</span>
                        </div>
                        <div className="text-[10px] text-amber-300">{entry.displayId}</div>
                      </button>
                      {openDirections === entry.id && (
                        <p className="mx-2 mb-2 rounded border border-white/10 bg-white/5 p-2 text-xs leading-relaxed text-slate-200">
                          {entry.directions}
                        </p>
                      )}
                    </div>
                  ) : (
                    <button
                      key={entry.id}
                      type="button"
                      onClick={(event) => enterStreetInFront(entry.id, "directory", event.nativeEvent)}
                      className="block w-full rounded px-2 py-2 text-left hover:bg-white/10"
                    >
                      <div className="text-xs font-medium">{entry.name}</div>
                      <div className="text-[10px] text-slate-500">{entry.displayId}{entry.detail ? ` · ${entry.detail}` : ""}</div>
                    </button>
                  )
                )}
                {!entries.length && <p className="px-2 py-2 text-xs text-slate-400">No matching businesses or destinations.</p>}
              </div>
            </section>

            <section>
              <div className="mb-1 text-[10px] font-semibold uppercase tracking-wider text-slate-500">Lots</div>
              <div className="space-y-1">
                {lots.map((lot) => (
                  <button
                    key={lot.id}
                    type="button"
                    onClick={(event) => enterStreetInFront(lot.id, "directory", event.nativeEvent)}
                    className="block w-full rounded px-2 py-2 text-left hover:bg-white/10"
                  >
                    <div className="flex items-center gap-2 text-xs font-medium">
                      <span>{lot.name}</span>
                      <span className="rounded bg-white/10 px-1.5 py-0.5 text-[9px] uppercase text-slate-400">Lot</span>
                    </div>
                    <div className="text-[10px] text-slate-500">{lot.id}</div>
                  </button>
                ))}
              </div>
            </section>
          </div>
        </div>
      ) : null}
    </aside>
  );
}


