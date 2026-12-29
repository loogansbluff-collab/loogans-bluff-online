export type IdlePose={headYaw:number;scratchSide:-1|0|1;scratch:number;scratchWiggle:number};
export const IDLE_DELAY=2.4;
export const IDLE_INTERVAL=3.15;
const ease=(x:number)=>{const t=Math.max(0,Math.min(1,x));return t*t*(3-2*t);};
export function avatarIdlePose(seconds:number):IdlePose{
  if(seconds<IDLE_DELAY)return {headYaw:0,scratchSide:0,scratch:0,scratchWiggle:0};
  const elapsed=seconds-IDLE_DELAY,index=Math.floor(elapsed/IDLE_INTERVAL),t=elapsed%IDLE_INTERVAL;
  // +X is the avatar's left. Alternate the glance, then scratch with the
  // opposite hand on two of every three beats rather than constantly.
  const direction=index%2===0?1:-1;
  const glance=ease(t/.5)*ease((2.8-t)/.48);
  const scratch=index%3===0?0:ease((t-.55)/.42)*ease((2.35-t)/.42);
  return {headYaw:direction*1.65*glance,scratchSide:scratch>0?(direction===1?-1:1):0,scratch,scratchWiggle:Math.sin(t*24)*.018*scratch};
}
