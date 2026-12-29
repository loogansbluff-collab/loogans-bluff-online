export const BOAT_FUEL_SECONDS=300;
export function boatFuelRemaining(startedAt:number,now:number):number {
  return Math.max(0,Math.min(BOAT_FUEL_SECONDS,BOAT_FUEL_SECONDS-(now-startedAt)/1000));
}
export function boatFuelWarning(seconds:number):"normal"|"low"|"critical"|"empty" {
  return seconds<=0?"empty":seconds<=15?"critical":seconds<=60?"low":"normal";
}
export function boatFuelTime(seconds:number):string {
  const whole=Math.ceil(Math.max(0,seconds));
  return Math.floor(whole/60)+":"+String(whole%60).padStart(2,"0");
}
