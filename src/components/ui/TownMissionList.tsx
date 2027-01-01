import type {TownChallengeProgress} from "@/lib/playerDatabase";
import {challengeProgress} from "@/lib/challengeProgress";

export default function TownChallengeList({challenges,publicView=false}:{challenges:TownChallengeProgress[]|null;publicView?:boolean}){
  const earned=challenges?.filter(c=>c.completedAt!==null)??[];
  return <>
    <section className="mb-3 rounded-xl border border-slate-700/80 bg-slate-900 p-5" aria-labelledby="town-challenges">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 id="town-challenges" className="font-bold text-white">Challenges — World Discovery</h3>
        {challenges!==null&&<span className="text-sm text-slate-400">{earned.length} of {challenges.length} completed</span>}
      </div>
      {!publicView&&<p className="mt-2 text-xs text-slate-400">Explore freely. Complete challenges in any order. Every discovery counts.</p>}
      {challenges===null?<p role="alert" className="mt-3 text-sm text-amber-200">Challenges temporarily unavailable. Refresh to retry.</p>:
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          {challenges.map(c=>{
            const {percent,color}=challengeProgress(c.progress,c.target);
            return <article key={c.id} className="rounded-lg border border-slate-700 bg-slate-950 p-4">
              <div className="flex items-start justify-between gap-2"><h4 className="font-semibold text-white">{c.name}</h4><span className="shrink-0 font-semibold tabular-nums" style={{color}}>{percent.toFixed(1)}%</span></div>
              <p className="mt-1 text-sm text-slate-300">{c.description}</p>
              <div role="progressbar" aria-label={c.name+" progress"} aria-valuemin={0} aria-valuemax={c.target} aria-valuenow={c.progress} aria-valuetext={c.progress+" of "+c.target+" ("+percent.toFixed(1)+"%)"} className="mt-3 h-2 overflow-hidden rounded-full" style={{backgroundColor:c.progress===0?"#492b34":"#334155"}}>
                <div className="h-full rounded-full" style={{width:(c.progress/c.target*100)+"%",backgroundColor:color}}/>
              </div>
              <div className="mt-2 flex flex-wrap justify-between gap-2 text-xs"><span className="text-slate-400">{c.progress} of {c.target} discovered</span><span className={c.completedAt?"font-semibold text-emerald-300":"text-slate-400"}>{c.completedAt?"Completed · badge unlocked":c.progress===0?"Not started":"In progress"}</span></div>
            </article>;
          })}
        </div>}
    </section>
    <section className="mb-3 rounded-xl border border-slate-700/80 bg-slate-900 p-5" aria-labelledby="achievements">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 id="achievements" className="font-bold text-white">Achievements</h3>
        {challenges!==null&&<span className="text-sm text-slate-400">{earned.length} of {challenges.length} badges unlocked</span>}
      </div>
      {challenges===null?<p role="alert" className="mt-3 text-sm text-amber-200">Achievements temporarily unavailable. Refresh to retry.</p>:
      earned.length===0?<p className="mt-2 text-sm text-slate-400">{publicView?"No badges unlocked yet.":"Complete a collection challenge to unlock its permanent badge."}</p>:
      <div className="mt-3 flex flex-wrap gap-2">{earned.map(c=><div key={c.id} className="rounded-lg border border-emerald-400/30 bg-emerald-950/40 px-3 py-2 text-sm font-semibold text-emerald-300"><span aria-hidden="true">🏅 </span>{c.name}</div>)}</div>}
    </section>
  </>;
}
