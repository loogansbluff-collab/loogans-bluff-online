// Dashboard speed is a game instrument convention. World movement is
// independently scaled for a faster exploration experience.
export function flightTravelMultiplier(medical:boolean){return medical?2:1;}
export function roadTravelMultiplier(carId:string,speed:number){
  return speed>0?(carId==="CAR-05"?2:carId==="CAR-04"?1.5:1):1;
}
export function travelSubsteps(velocity:number,dt:number,maxStep:number){
  return Math.max(1,Math.ceil(Math.abs(velocity)*dt/maxStep));
}
