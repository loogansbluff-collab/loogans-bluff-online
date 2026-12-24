"use client";

import { useEffect, useMemo, useState } from "react";
import { townData } from "@/data/town";
import { enterStreetInFront } from "@/lib/enterBuildingStreet";
import { isSouthTreeLotId } from "@/lib/southDecor";

const AQUATICS_SOURCE_ID = "LB-COMMUNITY-001";
const AQUATICS_DIRECTORY_ID = "LB-AQUATICS-001";
const AQUATICS_DIRECTORY_NAME = "Bluff Aquatics Centre";

function getDirectoryBuildingName(id: string, name: string) {
  return id === AQUATICS_SOURCE_ID ? AQUATICS_DIRECTORY_NAME : name;
}

function getDirectoryBuildingId(id: string) {
  return id === AQUATICS_SOURCE_ID ? AQUATICS_DIRECTORY_ID : id;
}

export default function TownDirectory() {
  const [expanded, setExpanded] = useState(false);
  const [filter, setFilter] = useState("");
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
  const buildings = useMemo(
    () =>
      townData.buildings
        .filter((item) => {
          const directoryName = getDirectoryBuildingName(item.id, item.name).toLowerCase();
          const directoryId = getDirectoryBuildingId(item.id).toLowerCase();
          return (item.id === "LB-THEATER-001" && "movie theater".includes(normalizedFilter)) || !normalizedFilter || directoryName.includes(normalizedFilter) || directoryId.includes(normalizedFilter);
        })
        .sort((a, b) =>
          getDirectoryBuildingName(a.id, a.name).localeCompare(getDirectoryBuildingName(b.id, b.name), undefined, {
            sensitivity: "base",
          }),
        ),
    [normalizedFilter],
  );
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
              <div className="mb-1 text-[10px] font-semibold uppercase tracking-wider text-slate-500">Buildings</div>
              <div className="space-y-1">
                {buildings.map((building) => {
                  const directoryName = getDirectoryBuildingName(building.id, building.name);
                  const directoryId = getDirectoryBuildingId(building.id);
                  return (
                    <button
                      key={building.id}
                      type="button"
                      onClick={(event) => enterStreetInFront(building.id, "directory", event.nativeEvent)}
                      className="block w-full rounded px-2 py-2 text-left hover:bg-white/10"
                    >
                      <div className="text-xs font-medium">{directoryName}</div>
                      <div className="text-[10px] text-slate-500">{directoryId}{building.id === "LB-THEATER-001" ? " · Shorts and full episodes" : building.id === "LB-TUNES-001" ? " · Artist playlists" : ""}</div>
                    </button>
                  );
                })}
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
