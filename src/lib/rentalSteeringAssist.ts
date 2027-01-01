// A mouse/keyboard steering gesture claims the current acceleration session.
// Only releasing W and pressing it again hands guidance back to the game.
export type SteeringSession={manual:boolean;held:boolean;blend:number};
export function advanceSteeringSession(state:SteeringSession,accelerating:boolean,steering:boolean,dt:number){
 if(!accelerating){state.held=false;state.manual=false;state.blend=0;return 0;}
 if(!state.held){state.held=true;state.manual=false;state.blend=0;}
 if(steering){state.manual=true;state.blend=0;}
 if(state.manual)return 0;
 state.blend=Math.min(1,state.blend+Math.max(0,dt)/.85);
 return state.blend;
}
export const steeringCorrection=(current:number,desired:number,blend:number,dt:number)=>{
 const err=Math.atan2(Math.sin(desired-current),Math.cos(desired-current));
 return Math.max(-.65*dt,Math.min(.65*dt,err*2.4*dt))*blend;
};
