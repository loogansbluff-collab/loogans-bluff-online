import {goldSurface,type GoldDen} from "./westGoldTrail";
// Back of chamber, away from the guardian's centreline and the rock walls.
export function goldCaveItemPlacement(den:GoldDen,number:number){
  const x=den.x+(number%2===0?-.72:.72),z=den.z-2.1;
  return {x,z,y:goldSurface(x,z)+.035};
}
