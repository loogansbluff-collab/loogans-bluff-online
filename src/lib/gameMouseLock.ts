"use client";

// A building's pointerup and the subsequent canvas click can both request lock.
let pending = false;

export function requestGameMouseLock() {
  const root = document.getElementById("loogans-game-root");
  if (pending || !root || document.pointerLockElement === root || !root.requestPointerLock) return;
  try {
    const result = root.requestPointerLock() as Promise<void> | undefined;
    if (result && typeof result.then === "function") {
      pending = true;
      const settled = () => { pending = false; };
      void result.then(settled, settled);
    }
  } catch {
    // Canvas click remains a fallback if the browser denies capture.
  }
}

// Hybrid PCs can report touch support even when the player uses a mouse.
// Run synchronously during the entry gesture, before the aerial UI unmounts.
export function captureEntryMouse(event: MouseEvent) {
  if (event.button !== 0) return;
  const pointer = (event as PointerEvent).pointerType;
  if (pointer ? pointer !== "mouse" : window.matchMedia("(pointer: coarse)").matches) return;
  requestGameMouseLock();
}
