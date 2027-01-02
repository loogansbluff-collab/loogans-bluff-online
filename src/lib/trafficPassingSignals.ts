import type {TrafficKind} from "./trafficFleet";
import type {TrafficPose} from "./westTraffic";

export const HORN_RADIUS=78, HORN_TRIGGER=48;
export const hornProfile=(kind:TrafficKind)=>{
 const heavy=["bus","logging","livestock","tow"].includes(kind);
 const frequency=({police:420,ambulance:395,farmer:345,tow:181,bus:170,logging:145,sedan:510,suv:385,delivery:320,livestock:158})[kind];
 return {heavy,frequency,duration:heavy?1.55:1.1};
};
export function hornEnvelope(kind:TrafficKind,elapsed:number){
 const {heavy,duration}=hornProfile(kind);
 if(elapsed<0||elapsed>=duration)return 0;
 const cycle=heavy?1.0:.27,on=heavy?.78:.15,local=elapsed%cycle;
 if(local>=on)return 0;
 return Math.min(1,local/.025,(on-local)/.045);
}
export function hornVolume(kind:TrafficKind,elapsed:number,distance:number){
 return hornEnvelope(kind,elapsed)*(hornProfile(kind).heavy?.23:.17)*Math.max(0,1-distance/HORN_RADIUS)**1.4;
}
export function approachingTraffic(car:TrafficPose,x:number,z:number){
 return (x-car.x)*-Math.sin(car.yaw)+(z-car.z)*-Math.cos(car.yaw);
}
// Deterministic occasional high/low flashes in the approaching headlamps,
// not a screen-wide strobe or an extra dynamic light per vehicle.
export function passingHeadlightHigh(car:TrafficPose,x:number,z:number){
 let hash=0;for(const c of car.id)hash=(Math.imul(hash,31)+c.charCodeAt(0))|0;
 const ahead=approachingTraffic(car,x,z),distance=Math.hypot(car.x-x,car.z-z);
 return Math.abs(hash)%3===0&&ahead>8&&distance<58&&Math.floor((58-distance)/9)%2===0;
}
