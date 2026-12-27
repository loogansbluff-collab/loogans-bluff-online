import Link from "next/link";

export default function LegalLinks() {
  return (
    <>
      <div className="pointer-events-none fixed bottom-[110px] left-1/2 z-40 w-max max-w-[95vw] -translate-x-1/2 rounded-md bg-white/95 px-2 py-0.5 text-center text-black shadow-sm lg:bottom-24">
        <div className="text-sm font-semibold sm:text-base">Public exploration beta</div>
        <p className="text-xs">Explore free. Rewards are coming later.</p>
      </div>
      <div className="fixed bottom-1 left-1/2 z-40 -translate-x-1/2 whitespace-nowrap rounded-md bg-white/95 px-2 py-0.5 text-xs font-semibold text-black shadow-sm sm:text-sm">
        <Link href="/privacy" className="hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black">Privacy</Link>
        <span className="px-1.5">|</span>
        <Link href="/terms" className="hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black">Terms</Link>
      </div>
    </>
  );
}
