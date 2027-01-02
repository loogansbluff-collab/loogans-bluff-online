"use client";
import {useEffect} from "react";
import {useGameStore} from "@/state/gameStore";

export default function RentalRecoveryNotice(){
 const notice=useGameStore(s=>s.rentalRecoveryNotice),mode=useGameStore(s=>s.mode);
 useEffect(()=>{
  if(!notice)return;
  const clear=()=>{if(useGameStore.getState().rentalRecoveryNotice===notice)useGameStore.setState({rentalRecoveryNotice:null});};
  if(mode!==(notice.reason==="arrest"?"interior":notice.reason==="traffic"?"street":"drive")){clear();return;}
  const timer=window.setTimeout(clear,Math.max(0,notice.until-Date.now()));
  return ()=>window.clearTimeout(timer);
 },[notice,mode]);
 if(!notice||mode!==(notice.reason==="arrest"?"interior":notice.reason==="traffic"?"street":"drive"))return null;
 return <div role="status" aria-live="polite" className="pointer-events-none fixed inset-x-0 top-24 z-[85] flex justify-center px-4">
  <div className="relative max-w-lg rounded-2xl border border-amber-400/70 bg-slate-950/90 px-5 py-3 text-center text-white shadow-xl">
   <p className="text-xs font-bold uppercase tracking-wide text-amber-300">{notice.station}</p>
   <p className="mt-1 text-base font-semibold">{notice.message}</p>
   <span aria-hidden="true" className="absolute -bottom-2 left-1/2 h-4 w-4 -translate-x-1/2 rotate-45 border-b border-r border-amber-400/70 bg-slate-950/90"/>
  </div>
 </div>;
}
