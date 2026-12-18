"use client";

import { useEffect, useRef, useState } from "react";

type Player = {
  mute(): void;
  unMute(): void;
  isMuted(): boolean;
  getVolume(): number;
  setVolume(volume: number): void;
  playVideo(): void;
  pauseVideo(): void;
  setLoop(enabled: boolean): void;
  getPlaylist(): string[] | null;
  getPlaylistIndex(): number;
  setShuffle(enabled: boolean): void;
  nextVideo(): void;
  playVideoAt(index: number): void;
};
type Api = { Player: new (frame: HTMLIFrameElement, options: {
  events: { onReady(): void; onAutoplayBlocked?(): void; onStateChange(event: { data: number }): void; onError?(event: { data: number }): void };
}) => Player };
type Episode = { id: string; title: string };

let apiPromise: Promise<Api> | undefined;
export function youtube() {
  const host = window as Window & { YT?: Api; onYouTubeIframeAPIReady?: () => void };
  if (host.YT?.Player) return Promise.resolve(host.YT);
  if (!apiPromise) apiPromise = new Promise<Api>((resolve, reject) => {
    const previous = host.onYouTubeIframeAPIReady;
    host.onYouTubeIframeAPIReady = () => {
      if (host.YT?.Player) resolve(host.YT);
      previous?.();
    };
    const script = document.createElement("script");
    script.src = "https://www.youtube.com/iframe_api";
    script.onerror = () => { apiPromise = undefined; reject(new Error("YouTube unavailable")); };
    document.head.appendChild(script);
  });
  return apiPromise;
}

function parseFeed(xml: string) {
  const doc = new DOMParser().parseFromString(xml, "application/xml");
  return Array.from(doc.getElementsByTagName("entry"), entry => ({
    id: entry.getElementsByTagName("yt:videoId")[0]?.textContent || "",
    title: entry.getElementsByTagName("title")[0]?.textContent || "",
  })).filter(item => /^[\w-]{11}$/.test(item.id));
}

function EpisodeTitle({ id, title, number, music }: Episode & { number: number; music: boolean }) {
  const [extra, setExtra] = useState("");
  useEffect(() => {
    if (title) return;
    const controller = new AbortController();
    const url = "https://www.youtube.com/watch?v=" + id;
    fetch("https://www.youtube.com/oembed?format=json&url=" + encodeURIComponent(url),
      { signal: controller.signal }).then(r => r.json()).then(data => {
      if (typeof data.title === "string") setExtra(data.title);
    }).catch(() => {});
    return () => controller.abort();
  }, [id, title]);
  return <span className="line-clamp-3">{title || extra || (music ? "Track " : "Episode ") + number}</span>;
}

export default function PlaylistPlayer({ show, music = false }: { music?: boolean; show: { title: string; id: string; first: string } }) {
  const frame = useRef<HTMLIFrameElement>(null);
  const player = useRef<Player | null>(null);
  const [feed, setFeed] = useState<Episode[]>([]);
  const [order, setOrder] = useState<string[]>([]);
  const [index, setIndex] = useState(0);
  const [single, setSingle] = useState(false);
  const [start, setStart] = useState({ index: 0, version: 0 });
  const shorts = !music && show.id === "PLQWjTluXwSFk";
  const [direct, setDirect] = useState("");
  const [error, setError] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const list = order.length ? order.map(id => feed.find(e => e.id === id) || { id, title: "" }) : feed;

  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/theatre?list=" + show.id, { signal: controller.signal })
      .then(r => r.text()).then(xml => setFeed(parseFeed(xml))).catch(() => {})
      .finally(() => setLoading(false));
    return () => controller.abort();
  }, [show.id]);

  useEffect(() => {
    if (single || direct) return;
    let disposed = false;
    let timer: number | undefined;
    const sync = () => {
      const p = player.current;
      if (disposed || !p?.getPlaylist) return;
      const ids = p.getPlaylist();
      if (!ids?.length) return;
      setOrder(old => old.join() === ids.join() ? old : [...ids]);
      const current = p.getPlaylistIndex();
      if (current >= 0) setIndex(current);
    };
    youtube().then(api => {
      if (disposed || !frame.current) return;
      player.current = new api.Player(frame.current, { events: { onReady: sync, onStateChange: sync } });
      timer = window.setInterval(sync, 2000);
    }).catch(() => {});
    return () => {
      disposed = true;
      clearInterval(timer);
      player.current = null;
    };
  }, [single, start.version, direct]);

  // Once a Short is selected, keep the visible queue and play by video ID.
  useEffect(() => {
    if (!direct) return;
    let disposed = false;
    youtube().then(api => {
      if (disposed || !frame.current) return;
      new api.Player(frame.current, { events: {
        onReady() {},
        onStateChange({ data }) {
          if (disposed) return;
          if (data === 1) setError(null);
          if (data === 0) {
            const next = start.index + 1;
            if (!order[next]) return;
            disposed = true;
            setIndex(next);
            setDirect(order[next]);
            setStart(old => ({ index: next, version: old.version + 1 }));
          }
        },
        onError({ data }) { if (!disposed) setError(data); },
      } });
    }).catch(() => {});
    return () => { disposed = true; };
  }, [direct, order, start.index, start.version]);

  function play(i: number) {
    if (i < 0 || i >= list.length) return;
    setIndex(i);
    if (shorts) {
      setError(null);
      if (!order.length) setOrder(list.map(item => item.id));
      setDirect(list[i].id);
      setStart(old => ({ index: i, version: old.version + 1 }));
      return;
    }
    const p = player.current;
    const ids = p?.getPlaylist?.();
    if (p && ids?.[i] === list[i].id) p.playVideoAt(i);
    else setStart(old => ({ index: i, version: old.version + 1 }));
  }
  const src = direct ? "https://www.youtube.com/embed/" + encodeURIComponent(direct) +
    "?autoplay=1&playsinline=1&enablejsapi=1&origin=" + encodeURIComponent(window.location.origin)
    : "https://www.youtube.com/embed/videoseries?list=" + show.id +
    "&enablejsapi=1&origin=" + encodeURIComponent(window.location.origin) +
    (start.version ? "&index=" + start.index + "&autoplay=1" : "");
  function shuffle() {
    const p = player.current;
    if (p?.getPlaylist?.()?.length && p.setShuffle) {
      p.setShuffle(true);
      p.nextVideo();
    } else {
      play((index + 1 + Math.floor(Math.random() * (list.length - 1))) % list.length);
    }
  }
  const button = "rounded-md bg-slate-800 px-3 py-2 text-sm hover:bg-slate-700 disabled:opacity-40";
  return <div className={music ? "[&_.text-amber-200]:text-cyan-200 [&_.bg-amber-300]:bg-cyan-300 [&_.border-amber-300]:border-pink-400" : ""}>
    <div className="grid gap-3 md:grid-cols-[minmax(0,3fr)_minmax(240px,1fr)]">
      <div>
        <iframe key={single ? "single" : start.version} ref={frame} title={show.title}
          className={"aspect-video min-h-[200px] w-full border-0 bg-black " + (music ? "md:max-h-[57dvh]" : "")}
          src={single ? "https://www.youtube.com/embed/" + show.first : src}
          referrerPolicy="strict-origin-when-cross-origin"
          allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowFullScreen />
        {direct && error !== null && <p role="status" className="mt-2 text-sm text-amber-200">
          {error === 101 || error === 150 ? "YouTube blocks embedded playback for this Short." :
            error === 100 ? "This Short is private or unavailable." : "YouTube could not play this Short."}
          {" "}({error}){" "}
          <a className="underline" href={"https://www.youtube.com/shorts/" + direct} target="_blank" rel="noopener">Watch on YouTube ↗</a>
        </p>}
        {!single && <div className="mt-3 flex flex-wrap justify-center gap-2">
          <button className={button} disabled={!list.length || index <= 0} onClick={() => play(index-1)}>‹ Previous</button>
          <button className="rounded-md bg-amber-300 px-4 py-2 text-sm font-bold text-slate-950 disabled:opacity-40" disabled={!list.length} onClick={() => { if (music) player.current?.setShuffle?.(false); play(0); }}>▶ Play all</button>
          <button className={button} disabled={index+1 >= list.length} onClick={() => play(index+1)}>Next ›</button>
          {music && <button className={button} disabled={list.length < 2} onClick={shuffle}>Shuffle</button>}
        </div>}
      </div>
      <section aria-label={music ? "Track selection" : "Episode selection"} className="relative flex min-h-0 flex-col overflow-hidden rounded-lg bg-slate-900 text-left">
        <h2 className="border-b border-slate-700 px-3 py-2 font-bold text-amber-200">{show.title}</h2>
        <div className="max-h-[32dvh] overflow-y-auto md:absolute md:inset-x-0 md:bottom-0 md:top-10 md:max-h-none">
          {single ? <button className="p-3" onClick={() => setSingle(false)}>← Show playlist</button> :
            list.length ? list.map((episode,i) =>
              <button key={episode.id + i} aria-current={index === i ? "true" : undefined}
                className={"flex w-full items-center gap-2 border-l-4 p-2 text-left text-sm hover:bg-slate-700 " +
                  (index === i ? "border-amber-300 bg-slate-800 text-amber-200" : "border-transparent")}
                onClick={() => play(i)}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img alt="" loading="lazy" width="88" height="50" onError={event => { event.currentTarget.style.visibility = "hidden"; }} className="aspect-video w-[34%] shrink-0 rounded object-cover"
                  src={"https://i.ytimg.com/vi/" + episode.id + "/mqdefault.jpg"} />
                <EpisodeTitle {...episode} number={i+1} music={music} />
              </button>) : <p className="p-3 text-sm">{loading ? "Loading playlist…" : "Press Play in the YouTube player to load the list."}</p>}
        </div>
      </section>
    </div>
    <p className="my-3 text-sm">{single ? "Press Play for this video." : list.length ?
      music ? "Press Play to listen in order or select a track from the list." : "Press Play to watch all episodes or select an individual episode from the list." : "You can still play the playlist above."}</p>
    <div className="flex flex-wrap justify-center gap-4 text-amber-200">
      <a href={"https://www.youtube.com/playlist?list=" + show.id} target="_blank" rel="noopener">Open playlist on YouTube ↗</a>
      <button onClick={() => { setDirect(""); setError(null); setIndex(0); setStart({index:0,version:0}); setSingle(!single); }}>{single ? "Show playlist" : "Try first video only"}</button>
    </div>
  </div>;
}
