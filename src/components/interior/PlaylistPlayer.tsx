"use client";

import { useEffect, useRef, useState } from "react";

type Player = {
  getPlaylist(): string[] | null;
  getPlaylistIndex(): number;
  playVideoAt(index: number): void;
};
type Api = { Player: new (frame: HTMLIFrameElement, options: {
  events: { onReady(): void; onStateChange(): void };
}) => Player };
type Episode = { id: string; title: string };

let apiPromise: Promise<Api> | undefined;
function youtube() {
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

function EpisodeTitle({ id, title, number }: Episode & { number: number }) {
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
  return <span className="line-clamp-3">{title || extra || "Episode " + number}</span>;
}

export default function PlaylistPlayer({ show }: { show: { title: string; id: string; first: string } }) {
  const frame = useRef<HTMLIFrameElement>(null);
  const player = useRef<Player | null>(null);
  const [feed, setFeed] = useState<Episode[]>([]);
  const [order, setOrder] = useState<string[]>([]);
  const [index, setIndex] = useState(0);
  const [single, setSingle] = useState(false);
  const [start, setStart] = useState({ index: 0, version: 0 });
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
    if (single) return;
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
  }, [single, start.version]);

  function play(i: number) {
    if (i < 0 || i >= list.length) return;
    setIndex(i);
    const p = player.current;
    const ids = p?.getPlaylist?.();
    if (p && ids?.[i] === list[i].id) p.playVideoAt(i);
    else setStart(old => ({ index: i, version: old.version + 1 }));
  }
  const src = "https://www.youtube.com/embed/videoseries?list=" + show.id +
    "&enablejsapi=1&origin=" + encodeURIComponent(window.location.origin) +
    (start.version ? "&index=" + start.index + "&autoplay=1" : "");
  const button = "rounded-md bg-slate-800 px-3 py-2 text-sm hover:bg-slate-700 disabled:opacity-40";
  return <>
    <div className="grid gap-3 md:grid-cols-[minmax(0,3fr)_minmax(240px,1fr)]">
      <div>
        <iframe key={single ? "single" : start.version} ref={frame} title={show.title}
          className="aspect-video min-h-[200px] w-full border-0 bg-black"
          src={single ? "https://www.youtube.com/embed/" + show.first : src}
          referrerPolicy="strict-origin-when-cross-origin"
          allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowFullScreen />
        {!single && <div className="mt-3 flex flex-wrap justify-center gap-2">
          <button className={button} disabled={!list.length || index <= 0} onClick={() => play(index-1)}>‹ Previous</button>
          <button className="rounded-md bg-amber-300 px-4 py-2 text-sm font-bold text-slate-950 disabled:opacity-40" disabled={!list.length} onClick={() => play(0)}>▶ Play all</button>
          <button className={button} disabled={index+1 >= list.length} onClick={() => play(index+1)}>Next ›</button>
        </div>}
      </div>
      <section aria-label="Episode selection" className="relative flex min-h-0 flex-col overflow-hidden rounded-lg bg-slate-900 text-left">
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
                <EpisodeTitle {...episode} number={i+1} />
              </button>) : <p className="p-3 text-sm">{loading ? "Loading episodes…" : "Press Play in the YouTube player to load episodes."}</p>}
        </div>
      </section>
    </div>
    <p className="my-3 text-sm">{single ? "Press Play for this video." : list.length ?
      "Press Play to watch all episodes or select an individual episode from the list." : "You can still play the playlist above."}</p>
    <div className="flex flex-wrap justify-center gap-4 text-amber-200">
      <a href={"https://www.youtube.com/playlist?list=" + show.id} target="_blank" rel="noopener">Open playlist on YouTube ↗</a>
      <button onClick={() => { setIndex(0); setStart({index:0,version:0}); setSingle(!single); }}>{single ? "Show playlist" : "Try first video only"}</button>
    </div>
  </>;
}
