"use client";
import { useEffect, useRef, useState } from "react";
import { captureEntryMouse } from "@/lib/gameMouseLock";
import css from "./CasinoLobby.module.css";
const machines = Array.from({ length: 8 }, (_, i) => ({
  name: i === 0 ? "Sloty" : "Reserved",
  url: i === 0 ? "https://sloty.fun/r/LSTV" : null,
}));
export default function CasinoLobby() {
  const ref = useRef<HTMLDialogElement>(null);
  const [inside, setInside] = useState(false);
  useEffect(() => {
    const enter = () => {
      setInside(false);
      ref.current?.showModal();
    };
    window.addEventListener("casino-enter", enter);
    return () => window.removeEventListener("casino-enter", enter);
  }, []);
  return (
    <dialog
      id="casino-lobby"
      ref={ref}
      className={css.room}
      aria-labelledby="casino-title"
      onKeyDown={(e) => e.stopPropagation()}
      onWheel={(e) => e.stopPropagation()}
    >
      <section>
        <h1 id="casino-title">Bluff Casino</h1>
        {inside ? (
          <>
            <div className={css.grid}>
              {machines.map(({ name, url }, i) => {
                const face = (
                  <>
                    <b>♦ &nbsp; 0{i + 1} &nbsp; ♦</b>
                    <strong>{name}</strong>
                    <span>{url ? "Online" : "Offline"}</span>
                    <i />
                  </>
                );
                return url ? (
                  <a
                    key={i}
                    href={url}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    {face}
                  </a>
                ) : (
                  <div key={i}>{face}</div>
                );
              })}
            </div>
            <p>Each casino opens in a new browser tab or window, where you can play its games directly. Please play responsibly.</p>
          </>
        ) : (
          <p>
            By entering, I confirm I’m 18 or older, meet the legal gambling age
            where I live and am currently in a location where online gambling is
            permitted.
          </p>
        )}
        {!inside && (
          <button onClick={() => setInside(true)}>I confirm and enter</button>
        )}
        <button
          onClick={(e) => {
            ref.current?.close();
            captureEntryMouse(e.nativeEvent);
          }}
        >
          {inside ? "Exit casino" : "Go back"}
        </button>
      </section>
    </dialog>
  );
}
