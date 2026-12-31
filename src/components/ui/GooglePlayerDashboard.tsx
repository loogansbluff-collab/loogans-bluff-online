import InventoryItemThumbnail from "@/components/ui/InventoryItemThumbnail";
import {getPlayerInventory} from "@/lib/playerDatabase";
import PlayerDeleteAccount from "@/components/ui/PlayerDeleteAccount";
import PlayerAvatar from "@/components/ui/PlayerAvatar";
import PlayerBanner from "@/components/ui/PlayerBanner";
import PlayerProfileSettings from "@/components/ui/PlayerProfileSettings";
import type {ProfileVisibility,SocialLinks} from "@/lib/playerProfileSettings";

type Player={username:string;createdAt:string;lastLoginAt:string;hasAvatar:boolean;nextAvatarChangeAt:string|null;bio:string;socialLinks:SocialLinks;visibility:ProfileVisibility;hasBanner:boolean;nextBannerChangeAt:string|null;profileHidden:boolean};
const gameSections=[
  {title:"Points",description:"Your in-game point balance."},
  {title:"Missions",description:"Track your objectives and progress."},
  {title:"Achievements",description:"Milestones earned as you explore."},
];
export default async function GooglePlayerDashboard({player,avatarEnabled,onSignOut,onDelete}:{player:Player&{id:string};avatarEnabled:boolean;onSignOut:()=>Promise<void>;onDelete:(form:FormData)=>Promise<void>}){
  const inventory=await getPlayerInventory(player.id).catch(()=>null);
  const date=(value:string)=>new Date(value).toLocaleDateString("en-CA",{dateStyle:"medium",timeZone:"America/Edmonton"});
  return <main className="min-h-screen bg-slate-950 px-4 py-5 text-white sm:px-6 sm:py-8">
    <div className="mx-auto max-w-5xl">
      <header className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <a href="/" className="flex min-w-0 items-center gap-3">
          <img src="/loogans-tv-online.webp" width={48} height={48} alt="" className="h-12 w-12 shrink-0 rounded-full object-contain"/>
          <div><p className="text-xs font-semibold text-emerald-300">Loogans TV Online</p><h2 className="text-lg font-bold">Player dashboard</h2></div>
        </a>
        <div className="flex flex-wrap items-center gap-2">
          <a href="/" className="rounded-lg bg-emerald-400 px-5 py-2.5 text-sm font-bold text-slate-950 hover:bg-emerald-300">Enter the game</a>
          <form action={onSignOut}><button className="rounded-lg border border-slate-600 bg-slate-900 px-4 py-2.5 text-sm font-semibold hover:bg-slate-800">Sign out</button></form>
        </div>
      </header>
      <section className="overflow-hidden rounded-2xl border border-slate-700/80 bg-slate-900 shadow-xl">
        <PlayerBanner initialHasBanner={player.hasBanner} initialNextChangeAt={player.nextBannerChangeAt} enabled={avatarEnabled}/>
        <PlayerAvatar initialHasAvatar={player.hasAvatar} initialNextChangeAt={player.nextAvatarChangeAt} enabled={avatarEnabled} username={player.username} memberSince={date(player.createdAt)}/>
      </section>
      <div className="mt-5 grid items-start gap-5 lg:grid-cols-[1.35fr_1fr]">
        <PlayerProfileSettings initialBio={player.bio} initialSocialLinks={player.socialLinks} initialVisibility={player.visibility} username={player.username} hidden={player.profileHidden}/>
        <section className="rounded-2xl border border-slate-700/80 bg-slate-900 p-6" aria-labelledby="account-details">
          <h2 id="account-details" className="text-lg font-bold">Account details</h2>
          <dl className="mt-4 divide-y divide-slate-700/70 text-sm">
            <div className="flex flex-wrap items-baseline justify-between gap-2 py-3"><dt className="text-slate-400">Username</dt><dd className="break-all font-semibold">{player.username}</dd></div>
            <div className="flex flex-wrap items-baseline justify-between gap-2 py-3"><dt className="text-slate-400">Member since</dt><dd>{date(player.createdAt)}</dd></div>
            <div className="flex flex-wrap items-baseline justify-between gap-2 py-3"><dt className="text-slate-400">Last sign-in</dt><dd>{date(player.lastLoginAt)}</dd></div>
          </dl>
          <details className="mt-4 border-t border-slate-700 pt-4">
            <summary className="cursor-pointer text-sm font-semibold text-red-300">Delete my account</summary>
            <PlayerDeleteAccount deleteAccountAction={onDelete}/>
          </details>
        </section>
      </div>
      <section className="mt-7" aria-labelledby="game-progress">
        <h2 id="game-progress" className="mb-3 text-lg font-bold">Game progress</h2>
        <section className="mb-3 rounded-xl border border-slate-700/80 bg-slate-900 p-5" id="inventory">
          <div className="flex flex-wrap items-center justify-between gap-3"><h3 className="font-bold text-white">Inventory {inventory!==null&&<span className="ml-2 text-sm font-normal text-slate-400">{inventory.length} discovered</span>}</h3><a href="/?inventoryTest=1" className="rounded-lg border border-emerald-400/60 px-3 py-2 text-sm font-semibold text-emerald-300">Test item collection</a></div>
          {inventory===null?<p role="alert" className="mt-3 text-sm text-amber-200">Inventory temporarily unavailable. Refresh to retry.</p>:inventory.length===0?<p className="mt-3 text-sm text-slate-400">Your inventory is empty.</p>:<div className="mt-4 grid gap-3 sm:grid-cols-2">
            {inventory.map(item=><article key={item.key} className="flex items-center gap-4 rounded-lg border border-slate-700 bg-slate-950 p-4"><InventoryItemThumbnail itemKey={item.key} name={item.name}/><div className="min-w-0 flex-1"><div className="flex items-center justify-between gap-2"><h4 className="font-semibold text-white">{item.name}</h4><span className="rounded bg-slate-800 px-2 py-1 text-xs">×{item.quantity}</span></div><p className="mt-2 text-xs text-slate-300">{item.category} · {item.rarity}</p><p className="mt-2 text-xs text-slate-400">{item.location} · {date(item.collectedAt)}</p></div></article>)}
          </div>}
          <p className="mt-3 text-xs text-slate-400">Test items have no monetary or point value.</p>
        </section>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {gameSections.map(item=><section key={item.title} className="rounded-xl border border-slate-700/80 bg-slate-900 p-4"><h3 className="font-bold text-white">{item.title}</h3><p className="mt-2 text-sm leading-snug text-slate-400">{item.description}</p><p className="mt-3 text-xs font-medium text-slate-500">Coming soon</p></section>)}
        </div>
      </section>
      <footer className="mt-8 flex flex-wrap items-center justify-between gap-3 border-t border-slate-800 pt-4 text-xs text-slate-400">
        <span>Loogans TV Online</span><div className="flex gap-4 text-sky-300"><a href="/privacy">Privacy Policy</a><a href="/terms">Terms and Conditions</a></div>
      </footer>
    </div>
  </main>;
}
