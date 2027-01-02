import {formatLegacyPointsAsLooganBucks} from "@/lib/looganBucks";
import {notFound} from "next/navigation";
import {getPublicProfile} from "@/lib/playerDatabase";
import {SOCIAL_PLATFORMS} from "@/lib/playerProfileSettings";
import TownChallengeList from "@/components/ui/TownMissionList";
import PlayerReportForm from "@/components/ui/PlayerReportForm";
export const runtime="nodejs";
export const dynamic="force-dynamic";
export const metadata={title:"Player profile | Loogans Online",robots:{index:false,follow:false}};
export default async function PublicPlayerPage({params}:{params:Promise<{username:string}>}){
  const {username}=await params;
  const profile=await getPublicProfile(username);
  if(!profile)notFound();
  const root="/api/public/player/"+encodeURIComponent(profile.username)+"/";
  const date=new Date(profile.createdAt).toLocaleDateString("en-CA",{month:"long",year:"numeric",timeZone:"America/Edmonton"});
  return <main className="min-h-screen bg-slate-950 px-4 py-7 text-white">
    <div className="mx-auto max-w-3xl">
      <header className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <a href="/" className="flex items-center gap-3 text-sm font-semibold"><img src="/loogans-online.webp" alt="" width={45} height={45} className="h-11 w-11 rounded-full"/> Loogans Online</a>
        <a href="/player-account" className="rounded-lg border border-slate-600 px-4 py-2 text-sm font-semibold">My player account</a>
      </header>
      <section className="overflow-hidden rounded-2xl border border-slate-700 bg-slate-900">
        <img src={profile.hasBanner?root+"banner":"/town-postcard.webp"} alt="Player banner" className="aspect-[3/1] w-full object-cover"/>
        <div className="relative px-6 pb-7">
          <div className="flex flex-wrap items-start gap-5">
            <img src={profile.hasAvatar?root+"avatar":"/loogans-online.webp"} alt="Player profile photo" width={128} height={128} className="-mt-10 h-32 w-32 shrink-0 rounded-full border-4 border-slate-900 bg-slate-950 object-cover ring-2 ring-emerald-400/80 shadow-lg"/>
            <div className="min-w-0 flex-1 pt-4"><h1 className="break-words text-3xl font-bold">{profile.username}</h1><p className="mt-1 text-sm text-slate-400">Member since {date}</p></div>
          </div>
          {profile.bio&&<div className="mt-6"><h2 className="font-semibold">About me</h2><p className="mt-2 whitespace-pre-wrap break-words text-sm leading-relaxed text-slate-200">{profile.bio}</p></div>}
          {SOCIAL_PLATFORMS.some(({key})=>profile.socialLinks[key])&&<div className="mt-6">
            <h2 className="font-semibold">Find me online</h2>
            <div className="mt-3 flex flex-wrap gap-2">
              {SOCIAL_PLATFORMS.filter(({key})=>profile.socialLinks[key]).map(({key,label})=><a key={key} href={profile.socialLinks[key]} target="_blank" rel="noopener noreferrer nofollow ugc" className="inline-flex items-center gap-2 rounded-lg border border-slate-600 bg-slate-950 px-4 py-2.5 text-sm font-semibold hover:border-emerald-400 hover:text-emerald-300">{label}<span aria-hidden="true">↗</span></a>)}
            </div>
          </div>}
          <PlayerReportForm username={profile.username}/>
        </div>
      </section>
      <section className="mt-5" aria-labelledby="public-game-progress">
        <h2 id="public-game-progress" className="mb-3 text-lg font-bold">Game progress</h2>
        <div className="mb-3 grid grid-cols-2 gap-3">
          <section className="rounded-xl border border-slate-700/80 bg-slate-900 p-5">
            <h3 className="text-sm font-semibold text-slate-300">Lifetime Loogan Bucks</h3>
            <p className="mt-2 text-2xl font-bold tabular-nums text-emerald-300">{formatLegacyPointsAsLooganBucks(profile.stats.points)}</p>
            <p className="mt-1 text-xs text-slate-400">Virtual play money. No real-world value.</p>
          </section>
          <section className="rounded-xl border border-slate-700/80 bg-slate-900 p-5">
            <h3 className="text-sm font-semibold text-slate-300">Items discovered</h3>
            <p className="mt-2 text-2xl font-bold tabular-nums text-white">{profile.stats.discoveries.toLocaleString("en-CA")}</p>
          </section>
        </div>
        <TownChallengeList challenges={profile.stats.challenges} publicView/>
      </section>
      <footer className="mt-6 flex gap-4 text-xs text-sky-300"><a href="/privacy">Privacy Policy</a><a href="/terms">Terms and Conditions</a></footer>
    </div>
  </main>;
}
