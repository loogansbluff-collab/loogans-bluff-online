// Separate north-west landscape insert; keep mainland and highway meshes from overlapping.
export const GOLD_START_X=-1120;
export const GOLD_NORTH=-1742;
export const GOLD_SOUTH=-542;
export function inGoldInsert(x:number,z:number){return x<GOLD_START_X&&z>GOLD_NORTH&&z<GOLD_SOUTH;}
