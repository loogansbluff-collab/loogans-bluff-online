"use client";

import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef, useState, type RefObject } from "react";
import { Matrix4, Vector3 } from "three";
import { requestGameMouseLock } from "@/lib/gameMouseLock";
import { youtube } from "./PlaylistPlayer";

type Props = { screen: RefObject<HTMLDivElement | null> };
const playlist = "PLXgxFhEvLHE0";
const z = -5.73;
const y = 2.08;
const scale = 5.76 / 960;

// Project the real iframe onto the wall. Keep YouTube in the DOM, with one
// uninterrupted player when the viewer switches to the enlarged controls.
export function WallProjection({ screen }: Props) {
  const { camera, gl } = useThree();
  const matrices = useMemo(() => ({
    clip: new Matrix4(), viewport: new Matrix4(),
    wall: new Matrix4().makeScale(scale, -scale, 1).setPosition(-2.88, y + 1.62, z),
  }), []);
  useFrame(({ size }) => {
    const el = screen.current;
    if (!el || el.dataset.large === "true") return;
    camera.updateMatrixWorld();
    const { clip, viewport, wall } = matrices;
    const w = size.width / 2, h = size.height / 2;
    // CSS clips behind the eye via homogeneous w. Flatten the projected depth.
    viewport.set(w,0,0,w, 0,-h,0,h, 0,0,1,0, 0,0,0,1);
    clip.copy(viewport).multiply(camera.projectionMatrix).multiply(camera.matrixWorldInverse).multiply(wall);
    const css = "matrix3d(" + clip.elements.join(",") + ")";
    if (el.style.transform !== css) el.style.transform = css;
  });
  useEffect(() => {
    const canvas = gl.domElement;
    let down: PointerEvent | undefined;
    function start(e: PointerEvent) { opening = false; down = e; }
    let opening = false;
    function end(e: PointerEvent) {
      if (!down || down.pointerId !== e.pointerId || e.button !== 0 || !screen.current) return;
      const locked = !!document.pointerLockElement;
      if (!locked && Math.hypot(e.clientX-down.clientX, e.clientY-down.clientY)>10) return;
      const r = canvas.getBoundingClientRect();
      const dir = new Vector3(locked ? 0 : (e.clientX-r.left)*2/r.width-1,
        locked ? 0 : 1-(e.clientY-r.top)*2/r.height, 0.5).unproject(camera).sub(camera.position);
      if (dir.z >= 0) return;
      const hit = dir.multiplyScalar((z-camera.position.z)/dir.z).add(camera.position);
      if (Math.abs(hit.x)<=2.88 && Math.abs(hit.y-y)<=1.62) {
        opening = true;
        screen.current.dispatchEvent(new Event("watch-hockey"));
      }
    }
    const blockRecapture = (e: MouseEvent) => {
      if (opening || screen.current?.dataset.large === "true") e.stopImmediatePropagation();
      opening = false;
    };
    canvas.addEventListener("click", blockRecapture, true);
    document.addEventListener("pointerdown", start);
    function release(e: PointerEvent) {
      if (e.target === canvas || document.pointerLockElement) end(e);
      down = undefined;
    }
    document.addEventListener("pointerup", release);
    return () => {
      canvas.removeEventListener("click", blockRecapture, true);
      document.removeEventListener("pointerdown", start);
      document.removeEventListener("pointerup", release);
    };
  }, [camera, gl, screen]);
  return null;
}

export default function SportsTV({ screen }: Props) {
  // Reset on leaving the bar, but keep the viewer's choice during fallback.
  const audio = useRef({ opened: false, muted: false, volume: 40 });
  const frame = useRef<HTMLIFrameElement>(null);
  const [large, setLarge] = useState(false);
  const [backup, setBackup] = useState<string[]>([]);
  const [error, setError] = useState(false);
  const [ready, setReady] = useState(false);
  const player = useRef<InstanceType<Awaited<ReturnType<typeof youtube>>["Player"]> | null>(null);
  useEffect(() => {
    const el = screen.current!;
    const open = () => {
      if (document.pointerLockElement) document.exitPointerLock();
      for (const code of ["KeyW","KeyA","KeyS","KeyD"]) window.dispatchEvent(new KeyboardEvent("keyup", { code }));
      if (!audio.current.opened) {
        audio.current.opened = true;
        audio.current.muted = false;
        const p = player.current;
        if (p) {
          p.setVolume(audio.current.volume);
          p.unMute();
        }
      }
      setLarge(true);
    };
    el.addEventListener("watch-hockey", open);
    return () => el.removeEventListener("watch-hockey", open);
  }, [screen]);

  useEffect(() => {
    const el = frame.current!;
    const controller = new AbortController();
    let trying = false;
    async function fallback() {
      if (disposed || trying) return;
      if (backup.length) { setError(true); return; }
      trying = true;
      let ids: string[] = [];
      try {
        const response = await fetch("/api/theatre?list=" + playlist, { signal: controller.signal });
        if (response.ok) {
          const xml = new DOMParser().parseFromString(await response.text(), "application/xml");
          ids = Array.from(xml.getElementsByTagName("yt:videoId"), tag => tag.textContent || "")
            .filter(id => /^[A-Za-z0-9_-]{11}$/.test(id));
        }
      } catch { /* Use the last confirmed NHL highlight if the feed is offline. */ }
      if (!disposed) {
        setReady(false);
        setBackup(ids.length ? ids : ["OFSK1zNsDn0"]);
      }
    }
    let disposed = false, visible = false, started = false;
    function update() {
      const p = player.current;
      if (!p || disposed) return;
      if (!visible || document.hidden) {
        if (started) { p.pauseVideo(); started = false; }
      } else if (!started) {
        if (audio.current.muted) p.mute();
        else {
          p.setVolume(audio.current.volume);
          p.unMute();
        }
        p.setLoop(true);
        started = true;
        p.playVideo();
      }
    }
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.intersectionRatio > 0.5;
      update();
    }, { threshold: [0, 0.501] });
    observer.observe(el);
    document.addEventListener("visibilitychange", update);
    youtube().then(api => {
      if (disposed) return;
      const p = new api.Player(el, { events: {
        onReady() { if (!disposed) { player.current = p; setReady(true); update(); } },
        onAutoplayBlocked() {
          if (disposed || !started || audio.current.muted) return;
          audio.current.muted = true;
          audio.current.opened = false;
          p.mute();
          p.playVideo();
        },
        onStateChange({ data }) { if (!disposed && data === 1) setError(false); },
        onError() { void fallback(); },
      } });
    }).catch(() => { if (!disposed) setError(true); });
    return () => {
      disposed = true;
      controller.abort();
      observer.disconnect();
      document.removeEventListener("visibilitychange", update);
      player.current = null;
    };
  }, [backup]);

  function close() {
    const p = player.current;
    if (p) {
      audio.current.muted = p.isMuted();
      audio.current.volume = p.getVolume();
    }
    setLarge(false);
    if (!matchMedia("(pointer: coarse)").matches) requestGameMouseLock();
  }
  useEffect(() => {
    if (!large) return;
    if (document.pointerLockElement) document.exitPointerLock();
    const escape = (e: KeyboardEvent) => {
      if (e.code === "Escape") close();
      if (["KeyW","KeyA","KeyS","KeyD","KeyR","KeyQ","KeyG"].includes(e.code)) e.stopPropagation();
    };
    document.addEventListener("keydown", escape, true);
    return () => document.removeEventListener("keydown", escape, true);
  }, [large]);

  return <div className={large ? "fixed inset-0 z-[100] flex flex-col items-center justify-center gap-3 bg-black/95" :
    "pointer-events-none absolute inset-0 z-[1] overflow-hidden"}>
    <div id="sports-tv" ref={screen} data-large={large} style={large ?
      {width:"min(94vw, max(200px, calc((100dvh - 86px) * 1.77778)))", aspectRatio:"16/9", transform:"none"} :
      {position:"absolute", top:0, left:0, width:960, height:540, transformOrigin:"0 0", transform:"scale(0)"}}>
      {error && !large && <div className="flex h-full flex-col items-center justify-center bg-slate-950 text-center text-white">
        <strong className="text-6xl italic text-cyan-300">NHL HIGHLIGHTS</strong>
        <span className="mt-6 text-3xl">Playback unavailable • Tap TV for options</span>
      </div>}
      <iframe key={backup.length ? "highlights" : "season"} ref={frame}
        style={{display: error && !large ? "none" : "block"}} title="NHL game highlights" tabIndex={large ? 0 : -1}
        className="block h-full w-full border-0 bg-black"
        src={"https://www.youtube.com/embed/" + (backup.length ?
          backup[0] + "?playlist=" + (backup.slice(1).join(",") || backup[0]) : "videoseries?list=" + playlist) +"&enablejsapi=1&playsinline=1&loop=1&origin="+encodeURIComponent(window.location.origin)}
        referrerPolicy="strict-origin-when-cross-origin" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowFullScreen />
    </div>
    {large && <div className="relative z-10 flex flex-wrap items-center justify-center gap-2 text-white">
      {(error || !ready) && <a className="underline" target="_blank" rel="noopener" href={"https://www.youtube.com/playlist?list="+playlist}>Watch on YouTube ↗</a>}
      <button className="rounded bg-cyan-300 px-4 py-2 font-bold text-slate-950" onClick={close}>Back to bar</button>
    </div>}
  </div>;
}
