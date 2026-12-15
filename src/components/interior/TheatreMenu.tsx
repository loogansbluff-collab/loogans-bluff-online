"use client";

import { useFrame } from "@react-three/fiber";
import { useEffect, useRef, useState } from "react";
import { exitThroughAutomaticDoor } from "@/lib/automaticDoors";
import { requestGameMouseLock } from "@/lib/gameMouseLock";

const shows = [
  { title: "Shorts", id: "PLQWjTluXwSFk", first: "3FtMUc_8w10", color: "#a91c36" },
  { title: "Full Episodes", id: "PLQhrM0wiN4Vk", first: "Bmv87bicAHs", color: "#204e94" },
];

export function ScreenTrigger({ watching, setWatching }: {
  watching: boolean; setWatching: (value: boolean) => void;
}) {
  const armed = useRef(true);
  useFrame(({ camera }) => {
    if (watching) return;
    const { x, z } = camera.position;
    if (z > -2.55 || Math.abs(x) > 3.1) armed.current = true;
    if (armed.current && z < -3.15 && Math.abs(x) < 2.7) {
      armed.current = false;
      if (document.pointerLockElement) document.exitPointerLock();
      setWatching(true);
    }
  });
  return null;
}

export function TheatreMenu({ close }: { close: () => void }) {
  const [show, select] = useState<typeof shows[number] | null>(null);
  const [single, setSingle] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const el = dialog.current!;
    el.showModal();
    return () => el.close();
  }, []);
  function resume() {
    const el = dialog.current!;
    el.close();
    close();
    exitThroughAutomaticDoor();
    if (!window.matchMedia("(pointer: coarse)").matches) requestGameMouseLock();
  }
  function back() {
    if (show) {
      select(null);
      setSingle(false);
    } else resume();
  }
  return <dialog ref={dialog} id="theatre-menu" aria-label="Loogans TV Theatre"
    onCancel={event => { event.preventDefault(); back(); }}
    className="m-auto max-h-[96dvh] w-[94vw] max-w-4xl overflow-auto rounded-xl border-2 border-amber-400 bg-slate-950 p-4 text-center text-white backdrop:bg-black/75">
    <header className="mb-4 text-xl font-bold tracking-widest text-amber-300">★ LOOGANS TV THEATRE ★</header>
    {show ? <>
      <h2 className="mb-2 font-bold">{show.title}</h2>
      <iframe key={single ? show.first : show.id} title={show.title}
        className="aspect-video min-h-[200px] w-full border-0"
        src={single ? "https://www.youtube.com/embed/" + show.first :
          "https://www.youtube.com/embed/videoseries?list=" + show.id}
        referrerPolicy="strict-origin-when-cross-origin"
        allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowFullScreen />
      <p className="my-3 text-sm">{single ? "Press Play for this video." :
        "Press Play to start the playlist or use the player’s playlist menu to pick an episode."}</p>
      <div className="flex flex-wrap justify-center gap-4 text-amber-200">
        <a href={"https://www.youtube.com/playlist?list=" + show.id} target="_blank" rel="noopener">Open playlist on YouTube ↗</a>
        <button onClick={() => setSingle(!single)}>{single ? "Show playlist" : "Try first video only"}</button>
      </div>
    </> : <>
      <p className="mb-4 text-sm uppercase tracking-widest">Now showing · Free admission</p>
      <div className="grid gap-3 sm:grid-cols-2">
        {shows.map(item => <button key={item.id} style={{ backgroundColor: item.color }}
          className="rounded-lg px-4 py-6 text-lg font-bold hover:brightness-125"
          onClick={() => select(item)}>▶ Watch {item.title}</button>)}
      </div>
    </>}
    <footer className="mt-5 flex flex-wrap justify-center gap-5">
      {show && <button className="p-2" onClick={back}>← Both playlists</button>}
      <button className="rounded border border-amber-300 px-4 py-2" onClick={resume}>Return to game</button>
    </footer>
  </dialog>;
}
