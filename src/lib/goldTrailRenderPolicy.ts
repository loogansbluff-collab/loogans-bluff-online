import { GOLD_NORTH,GOLD_SOUTH } from "./goldTrailBounds";

// Maintain a wide buffer for approaching aircraft, including the two-second
// obstacle-warning look-ahead. Hysteresis avoids repeatedly swapping detail.
export function goldTrailNeedsDetail(z:number,previous:boolean){
  const distance=Math.max(GOLD_NORTH-z,z-GOLD_SOUTH,0);
  return distance<=(previous?530:500);
}
export function goldTrailFullRadius(near:boolean,flight:boolean){
  return near?(flight?3:5):-1;
}
export function goldTrailLiveWildlife(altitudeAboveGround:number,wasLive:boolean){
  return altitudeAboveGround<=(wasLive?85:55);
}

// Upgrade at most one new full-detail chunk per rendered frame of flight.
// On foot the exact existing window is applied immediately (including QA
// spawns), so a player never walks into an incomplete cave or trail.
export function goldTrailWantedChunks(center:number,radius:number,count:number){
  const chunks:number[]=[];
  if(radius>=0)for(let i=Math.max(0,center-radius);i<=Math.min(count-1,center+radius);i++)chunks.push(i);
  return chunks;
}
export function stepGoldTrailChunks(current:number[],wanted:number[],center:number,flight:boolean){
  if(!flight)return current.length===wanted.length&&current.every((v,i)=>v===wanted[i])?current:wanted;
  const next=wanted.filter(i=>!current.includes(i)).sort((a,b)=>Math.abs(a-center)-Math.abs(b-center))[0];
  if(next!==undefined)return [...current,next].sort((a,b)=>a-b);
  const old=current.filter(i=>!wanted.includes(i)).sort((a,b)=>Math.abs(b-center)-Math.abs(a-center))[0];
  return old===undefined?current:current.filter(i=>i!==old);
}
