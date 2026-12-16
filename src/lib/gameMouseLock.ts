"use client";

export function requestGameMouseLock() {
  const root = document.getElementById("loogans-game-root");
  if (!root || document.pointerLockElement === root || !root.requestPointerLock) return;
  try {
    const result = root.requestPointerLock() as Promise<void> | undefined;
    if (result && typeof result.catch === "function") void result.catch(() => {});
  } catch {
    // Canvas click remains a fallback if the browser denies capture.
  }
}
