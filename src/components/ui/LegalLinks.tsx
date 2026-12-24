import Link from "next/link";

export default function LegalLinks() {
  return (
    <>
      <div className="pointer-events-none fixed bottom-[104px] left-1/2 z-40 w-max max-w-[95vw] -translate-x-1/2 text-center drop-shadow-md lg:bottom-16">
        <div className="text-sm font-semibold text-white sm:text-base">Public exploration beta</div>
        <p className="text-xs text-white">Explore free. Rewards are coming later.</p>
        <a
          href="https://app.memewar.zone/token/ARzu2MQk2U3Scqj4aB66H1R6wJigj3bj2sUVD14Y5Mqs"
          target="_blank"
          rel="noopener noreferrer"
          className="pointer-events-auto inline-block text-xs font-semibold text-amber-300 hover:text-amber-100 hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-amber-300 sm:text-sm"
          aria-label="Powered by $LSTV (opens in a new tab)"
        >
          Powered by $LSTV
        </a>
      </div>
      <div className="fixed bottom-1 left-1/2 z-40 -translate-x-1/2 text-[10px] text-slate-400">
        <Link href="/privacy" className="hover:text-white">Privacy</Link>
        <span className="px-1.5">|</span>
        <Link href="/terms" className="hover:text-white">Terms</Link>
      </div>
    </>
  );
}
