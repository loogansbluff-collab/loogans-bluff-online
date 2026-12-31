import type {TownMissionProgress} from "@/lib/playerDatabase";

export default function TownMissionList({missions}:{missions:TownMissionProgress[]|null}){
  const complete=missions?.filter(m=>m.completedAt!==null).length??0;
  const earned=missions?.reduce((total,m)=>total+(m.completedAt?m.bonus:0),0)??0;
  return <section className="mb-3 rounded-xl border border-slate-700/80 bg-slate-900 p-5" aria-labelledby="town-missions">
    <div className="flex flex-wrap items-center justify-between gap-2">
      <h3 id="town-missions" className="font-bold text-white">Missions — Town Discovery</h3>
      {missions!==null&&<span className="text-sm text-slate-400">{complete} of {missions.length} completed · <span className="text-emerald-300">{earned} bonus points earned</span></span>}
    </div>
    <p className="mt-2 text-xs text-slate-400">Optional objectives. Complete them in any order while exploring freely.</p>
    {missions===null?<p role="alert" className="mt-3 text-sm text-amber-200">Missions temporarily unavailable. Refresh to retry.</p>:
      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        {missions.map(m=><article key={m.id} className="rounded-lg border border-slate-700 bg-slate-950 p-4">
          <div className="flex items-start justify-between gap-2"><h4 className="font-semibold text-white">{m.name}</h4><span className="shrink-0 text-sm font-semibold text-emerald-300">+{m.bonus} points</span></div>
          <p className="mt-1 text-sm text-slate-300">{m.description}</p>
          <progress className="mt-3 h-2 w-full accent-emerald-400" aria-label={m.name+" progress"} value={m.progress} max={m.target}/>
          <div className="mt-2 flex flex-wrap justify-between gap-2 text-xs"><span className="text-slate-400">{m.progress} of {m.target}</span><span className={m.completedAt?"font-semibold text-emerald-300":"text-slate-400"}>{m.completedAt?"Completed · bonus awarded":"In progress"}</span></div>
        </article>)}
      </div>}
  </section>;
}
