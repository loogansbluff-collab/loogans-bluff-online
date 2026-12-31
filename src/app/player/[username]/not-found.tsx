export default function PlayerProfileNotFound(){
  return <main className="flex min-h-screen items-center justify-center bg-slate-950 px-4 py-10 text-white">
    <section className="w-full max-w-md rounded-2xl border border-slate-700 bg-slate-900 p-8 text-center shadow-xl" aria-labelledby="profile-unavailable">
      <img src="/loogans-tv-online.webp" alt="Loogans TV Online" width={80} height={80} className="mx-auto mb-6 h-20 w-20 rounded-full"/>
      <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full border border-slate-700 bg-slate-950 text-slate-300" aria-hidden="true">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="h-6 w-6"><rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/><path d="M12 14v3"/></svg>
      </div>
      <h1 id="profile-unavailable" className="text-xl font-bold">This player has made their profile private.</h1>
      <p className="mt-3 text-sm leading-relaxed text-slate-400">This page is also shown if a player profile is unavailable or the link is incorrect.</p>
      <div className="mt-6 flex flex-wrap justify-center gap-3">
        <a href="/player-account" className="rounded-lg bg-emerald-400 px-4 py-2.5 text-sm font-bold text-slate-950">My player account</a>
        <a href="/" className="rounded-lg border border-slate-600 px-4 py-2.5 text-sm font-semibold">Back to home</a>
      </div>
    </section>
  </main>;
}
