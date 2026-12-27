"use client";

import { useGameStore } from "@/state/gameStore";

export default function TitleChrome() {
  const isHomepage = useGameStore((state) => state.mode === "aerial");
  const logo = (
    <img
      src="/loogans-bluff-online.webp"
      alt="Loogans Bluff Online"
      className="h-16 w-16 object-contain drop-shadow-lg sm:h-20 sm:w-20"
    />
  );

  return (
    <div className="pointer-events-none fixed left-4 top-4 z-20">
      {isHomepage ? (
        <a
          href="https://x.com/LoogansTV"
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Loogans Bluff Online on X (opens in a new tab)"
          title="Follow Loogans Bluff on X"
          className="pointer-events-auto block rounded-full focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
        >
          {logo}
        </a>
      ) : logo}
    </div>
  );
}
