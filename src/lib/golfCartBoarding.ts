import { golfCarts,cartPose,cartPosition } from "./golfCartPaths";
import { useGameStore } from "@/state/gameStore";
export function tryBoardGolfCart(x:number,z:number,dx:number,dz:number){
  if(useGameStore.getState().mode!=="street")return false;
  const len=Math.hypot(dx,dz);if(len<.001)return false;
  for(const cart of golfCarts){
    const p=cartPose(cartPosition(cart.id)),a=p.x-x,b=p.z-z,d=Math.hypot(a,b);
    if(d>2.45||d<.1||(a*dx+b*dz)/(d*len)<.45)continue;
    useGameStore.setState({mode:"golfCart",golfCartId:cart.id,selectedId:null,streetEntry:null,streetEntryYaw:null});return true;
  }
  return false;
}
