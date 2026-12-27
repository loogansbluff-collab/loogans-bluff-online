"use client";

import { Component, type ReactNode } from "react";

type BoundaryProps = { children: ReactNode; onError: () => void };

export class TownRenderBoundary extends Component<BoundaryProps, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch() { this.props.onError(); }
  render() { return this.state.failed ? null : this.props.children; }
}

type TownPostcardProps = { visible: boolean; loading: boolean; failed: boolean; onRetry: () => void };

export default function TownPostcard({ visible, loading, failed, onRetry }: TownPostcardProps) {
  return (
    <div
      aria-hidden={!visible}
      className={`pointer-events-none fixed inset-0 z-10 overflow-hidden bg-gradient-to-b from-sky-700 via-blue-900 to-slate-950 transition-opacity duration-500 motion-reduce:transition-none ${visible ? "opacity-100" : "opacity-0"}`}
    >
      <img
        src="/loogans-tv-online.webp"
        alt=""
        fetchPriority="high"
        className="absolute left-1/2 top-[42%] w-[min(45vw,22rem)] -translate-x-1/2 -translate-y-1/2 object-contain drop-shadow-2xl"
      />
      {visible && loading && (
        <div role="status" className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 whitespace-nowrap rounded-xl bg-slate-950/85 px-5 py-3 text-center text-sm font-semibold text-white shadow-xl">
          Loading the live town…
        </div>
      )}
      {visible && failed && (
        <div role="alert" className="pointer-events-auto absolute left-1/2 top-1/2 w-[min(22rem,90vw)] -translate-x-1/2 -translate-y-1/2 rounded-xl bg-slate-950/95 p-4 text-center text-sm font-semibold text-white shadow-xl">
          <p>The live town could not start. Please check browser graphics acceleration.</p>
          <button type="button" onClick={onRetry} className="mt-3 rounded bg-emerald-700 px-3 py-2 hover:bg-emerald-600">Try again</button>
        </div>
      )}
    </div>
  );
}
