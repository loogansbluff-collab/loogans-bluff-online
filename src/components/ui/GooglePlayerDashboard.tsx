import PlayerAvatar from "@/components/ui/PlayerAvatar";
type Player={username:string;createdAt:string;lastLoginAt:string;hasAvatar:boolean;nextAvatarChangeAt:string|null};
export default function GooglePlayerDashboard({player,avatarEnabled,onSignOut,onDelete}:{player:Player;avatarEnabled:boolean;onSignOut:()=>Promise<void>;onDelete:(form:FormData)=>Promise<void>}){
  const date=(value:string)=>new Date(value).toLocaleDateString("en-CA",{dateStyle:"medium",timeZone:"America/Edmonton"});
  return <main className="min-h-screen bg-slate-950 px-4 py-8 text-white">
    <section className="mx-auto max-w-3xl rounded-2xl border border-emerald-400/30 bg-slate-950 p-6 shadow-2xl">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div><p className="text-xs font-semibold uppercase tracking-[0.2em] text-emerald-300">Player Dashboard</p><h1 className="mt-1 text-2xl font-bold">Welcome, {player.username}</h1></div>
        <form action={onSignOut}><button className="rounded bg-slate-800 px-4 py-2 text-sm font-semibold">Sign out</button></form>
      </header>
      <PlayerAvatar initialHasAvatar={player.hasAvatar} initialNextChangeAt={player.nextAvatarChangeAt} enabled={avatarEnabled}/>
      <dl className="mt-6 rounded-xl border border-slate-800 bg-slate-900 p-4 text-sm">
        <dt className="text-slate-400">Username</dt><dd className="mt-1 font-semibold">{player.username}</dd>
        <dt className="mt-4 text-slate-400">Account created</dt><dd>{date(player.createdAt)}</dd>
        <dt className="mt-4 text-slate-400">Last sign-in</dt><dd>{date(player.lastLoginAt)}</dd>
      </dl>
      <div className="mt-5 grid gap-3 sm:grid-cols-3">
        {["Inventory","Points","Missions"].map(label=><section key={label} className="rounded-lg border border-slate-800 bg-slate-900 p-4"><h2 className="font-bold">{label}</h2><p className="mt-2 text-sm text-slate-400">Coming soon</p></section>)}
      </div>
      <a href="/" className="mt-6 block rounded-lg bg-emerald-400 px-4 py-3 text-center font-bold text-slate-950">Enter the game</a>
      <details className="mt-8 border-t border-slate-800 pt-4"><summary className="cursor-pointer text-red-300">Delete my account</summary>
        <p className="mt-3 text-sm">Permanently delete your player account and linked Google identity and profile photo. Type DELETE to confirm.</p>
        <form action={onDelete} className="mt-3 space-y-3"><label htmlFor="confirm" className="block text-sm">Confirmation</label><input id="confirm" name="confirm" required autoComplete="off" className="w-full rounded border border-slate-600 bg-slate-950 px-3 py-2"/><button className="rounded bg-red-700 px-4 py-2">Permanently delete account</button></form>
      </details>
      <footer className="mt-6 flex gap-4 text-sm text-sky-300"><a href="/privacy">Privacy</a><a href="/terms">Terms</a></footer>
    </section>
  </main>;
}
