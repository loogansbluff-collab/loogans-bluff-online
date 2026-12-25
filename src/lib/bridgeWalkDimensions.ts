// The original traffic deck is unchanged. The south-side footway is outside
// its guardrail and has its own outer railing.
export const BRIDGE_WALK_INNER=2.1;
export const BRIDGE_WALK_OUTER=3.9;
export const BRIDGE_WALK_CENTER=(BRIDGE_WALK_INNER+BRIDGE_WALK_OUTER)/2;
export const BRIDGE_WALK_LIFT=.12;
export function bridgeWalkOffset(offset:number){
  return offset>=BRIDGE_WALK_INNER+.24&&offset<=BRIDGE_WALK_OUTER-.30;
}
