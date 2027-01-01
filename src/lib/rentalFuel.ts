// Fuel belongs to the rented vehicle for this game session, not to a cockpit mount.
export const RENTAL_HIGHWAY_RANGE_KM:Readonly<Record<string,number>>={"CAR-01":480,"CAR-02":320,"CAR-03":400,"CAR-04":240,"CAR-05":160};
const fuelByCar=new Map<string,number>();
const clamp=(n:number)=>Math.max(0,Math.min(1,n));
export const getRentalFuel=(id:string)=>fuelByCar.get(id)??1;
export function setRentalFuel(id:string,fuel:number){fuelByCar.set(id,clamp(fuel));}
export function resetRentalFuel(id:string){fuelByCar.set(id,1);}
export function consumeRentalFuel(fuel:number,distance:number,tankDistance:number){return clamp(fuel-Math.max(0,distance)/Math.max(1,tankDistance));}
export function refillRentalFuel(fuel:number,dt:number,atPump:boolean,stopped:boolean,drivingInput:boolean){
 return atPump&&stopped&&!drivingInput?clamp(fuel+Math.max(0,dt)*.55):fuel;
}
