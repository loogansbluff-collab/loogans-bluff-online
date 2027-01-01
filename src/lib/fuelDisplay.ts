// Show actual fuel loss immediately without changing the tank or consumption.
export function formatFuelPercent(fraction:number){
 const f=Number.isFinite(fraction)?Math.max(0,Math.min(1,fraction)):0;
 if(f===1)return "100%";
 if(f===0)return "0.0%";
 return (Math.max(1,Math.min(999,Math.floor(f*1000+1e-9)))/10).toFixed(1)+"%";
}
