"use client";

import { useEffect, useRef, useState } from "react";
import { artists } from "@/data/tunes";
import { exitThroughAutomaticDoor } from "@/lib/automaticDoors";
import { requestGameMouseLock } from "@/lib/gameMouseLock";
import PlaylistPlayer from "./PlaylistPlayer";

const genres = ["All", ...new Set(artists.map(a => a.genre))];
type Artist = typeof artists[number];

export default function TunesMenu({ close }: { close: () => void }) {
  const [artist, select] = useState<Artist | null>(null);
  const [query, search] = useState("");
  const [genre, filter] = useState("All");
  const dialog = useRef<HTMLDialogElement>(null);
  const shown = artists.filter(a => (genre === "All" || genre === a.genre) &&
    [a.title,a.style,a.genre].join(" ").toLowerCase().includes(query.trim().toLowerCase()));

  useEffect(() => {
    const el = dialog.current!;
    el.showModal();
    return () => el.close();
  }, []);
  function leave() {
    dialog.current?.close();
    close();
    exitThroughAutomaticDoor();
    if (!window.matchMedia("(pointer: coarse)").matches) requestGameMouseLock();
  }
  return <dialog id="tunes-menu" ref={dialog} aria-label="Bluff Tunes"
    onCancel={e => { e.preventDefault(); if (artist) select(null); else leave(); }}
    className="m-auto h-[95dvh] max-h-none w-[95vw] max-w-none overflow-auto rounded-2xl border border-cyan-300/40 bg-[#09091c] text-white backdrop:bg-black/80">
    <header className="sticky top-0 z-10 flex flex-wrap items-center justify-between gap-2 border-b border-white/10 bg-[#0e1027] px-4 py-3 md:px-8">
      <div className="flex items-center gap-3 text-lg font-black tracking-tight md:text-2xl">
        <span aria-hidden className="flex items-center gap-1">{[9,20,30,15,24,10].map((height,i) =>
          <span key={height} style={{height}} className={i<3 ? "w-1 rounded bg-cyan-300" : "w-1 rounded bg-pink-400"} />)}</span>
        BLUFF TUNES
      </div>
      <div className="flex items-center gap-3 text-sm">
        {artist && <button className="p-2 text-cyan-200" onClick={() => select(null)}>← All artists</button>}
        <button className="rounded-full border border-cyan-300/60 px-4 py-2 hover:bg-cyan-300/10" onClick={leave}>Return to game</button>
      </div>
    </header>
    <div className="mx-auto max-w-[1600px] p-4 md:px-8 md:py-5">
      {artist ? <div className="text-center">
        <p className="mb-3 text-sm text-cyan-200">{artist.style}</p>
        <PlaylistPlayer show={artist} music />
      </div> : <>
        <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="mb-1 text-xs font-bold uppercase tracking-[0.22em] text-pink-400">Your music. Our stage.</p>
            <h1 className="text-3xl font-bold tracking-tight">Discover artists</h1>
          </div>
          <input type="search" aria-label="Search artists or genres" placeholder="Search artists or genres"
            value={query} onChange={e => search(e.target.value)}
            className="w-full rounded-full border border-white/20 bg-white/5 px-4 py-2 focus:outline-cyan-300 sm:w-72" />
        </div>
        <div className="mb-5 flex flex-wrap gap-2">
          {genres.map(g => <button key={g} aria-pressed={genre===g} onClick={() => filter(g)}
            className={"rounded-full px-4 py-1.5 text-sm font-medium " + (genre===g ? "bg-cyan-300 text-slate-950" : "bg-white/10 hover:bg-white/20")}>{g}</button>)}
        </div>
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4 md:gap-5">
          {shown.map(a => <button key={a.id} onClick={() => {select(a); dialog.current?.scrollTo(0,0);}}
            className="group overflow-hidden rounded-xl border border-white/10 bg-[#181932] text-left hover:border-cyan-300 focus-visible:outline-cyan-300">
            <div className="flex aspect-video items-center justify-center bg-gradient-to-br from-indigo-950 to-fuchsia-800">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img alt="" className="h-full w-full object-cover" src={"https://i.ytimg.com/vi/"+a.first+"/hqdefault.jpg"}
                onError={e => {e.currentTarget.hidden = true;}} />
            </div>
            <div className="flex items-center justify-between gap-1 p-3">
              <div><h2 className="font-bold md:text-lg">{a.title}</h2><p className="text-xs text-slate-300 md:text-sm">{a.style}</p></div>
              <span aria-hidden className="text-cyan-300 group-hover:text-pink-300">▶</span>
            </div>
          </button>)}
        </div>
        {!shown.length && <button className="py-6 text-cyan-200" onClick={() => {search("");filter("All");}}>No matches. Show all artists</button>}
        <p className="mt-5 text-center text-xs text-slate-400">Free admission · Public YouTube playlists · Beta preview</p>
      </>}
    </div>
  </dialog>;
}
