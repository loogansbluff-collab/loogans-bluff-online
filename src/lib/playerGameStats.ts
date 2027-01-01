import townChallenges from "../data/townChallenges.json" with {type:"json"};

import caveChallenge from "../data/goldCaveChallenge.json" with {type:"json"};
const {members: _caveMembers,...caveDef}=caveChallenge;

export type TownChallengeProgress={id:string;name:string;description:string;target:number;progress:number;completedAt:string|null};

function nonnegativeInteger(value:unknown):number{
  if(typeof value!=="number"&&(typeof value!=="string"||!/^\d+$/.test(value)))throw new Error("Invalid game statistic");
  const n=Number(value);
  if(!Number.isSafeInteger(n)||n<0)throw new Error("Invalid game statistic");
  return n;
}
export function readTownChallengeProgress(rows:unknown):TownChallengeProgress[]{
  if(!Array.isArray(rows))throw new Error("Invalid challenge progress");
  // Preview deployments never modify the production database. Until the approved
  // publication seeds the cave badge, show only the existing locked town rows.
  const includeCaves=rows.some(r=>r?.challenge_id===caveDef.id)||process.env.VERCEL_ENV==="production";
  return [...townChallenges,...(includeCaves?[caveDef]:[])].map(def=>{
    const matches=rows.filter(r=>r?.challenge_id===def.id);
    if(matches.length!==1)throw new Error("Invalid challenge progress");
    const row=matches[0];
    const progress=nonnegativeInteger(row.progress);
    if(nonnegativeInteger(row.target)!==def.target||progress>def.target)throw new Error("Invalid challenge progress");
    const completedAt=typeof row.completedAt==="string"&&row.completedAt?row.completedAt:null;
    if((progress===def.target)!==(completedAt!==null))throw new Error("Invalid challenge badge");
    return {...def,progress,completedAt};
  });
}
export function readPublicGameStats(row:{points?:unknown;discoveries?:unknown;challenges?:unknown}){
  const points=nonnegativeInteger(row.points),discoveries=nonnegativeInteger(row.discoveries);
  const challenges=readTownChallengeProgress(row.challenges);
  if(challenges.reduce((count,c)=>count+c.progress,0)>discoveries)throw new Error("Invalid discovery total");
  return {points,discoveries,challenges};
}
