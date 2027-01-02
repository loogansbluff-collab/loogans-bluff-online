// Sizes are shared by the render model and contact detector. Keep every
// vehicle narrower than a lane on the existing 4.2-unit highway.
export const TRAFFIC_FLEET={
 police:{name:"Police cruiser",width:1.68,length:3.95,height:1.34,color:"#18232b"},
 ambulance:{name:"Highway ambulance",width:1.82,length:4.75,height:2.12,color:"#f5f1e7"},
 farmer:{name:"Farmer's pickup",width:1.76,length:4.65,height:1.62,color:"#72503b"},
 tow:{name:"Tow truck",width:1.84,length:5.15,height:1.84,color:"#e1a827"},
 bus:{name:"Passenger bus",width:1.89,length:7.15,height:2.45,color:"#e9b74a"},
 logging:{name:"Logging truck",width:1.88,length:7.40,height:2.45,color:"#526e46"},
 sedan:{name:"Family sedan",width:1.65,length:3.65,height:1.36,color:"#4e91bb"},
 suv:{name:"SUV",width:1.82,length:4.22,height:1.78,color:"#637a92"},
 delivery:{name:"Delivery van",width:1.82,length:4.60,height:2.04,color:"#ece4cc"},
 livestock:{name:"Livestock truck",width:1.88,length:6.80,height:2.49,color:"#b8b9af"},
} as const;
export type TrafficKind=keyof typeof TRAFFIC_FLEET;
export const TRAFFIC_KINDS=Object.keys(TRAFFIC_FLEET) as TrafficKind[];
export type TrafficDimensions={width:number;length:number};
export const trafficKind=(value:string|null):TrafficKind=>value&&Object.prototype.hasOwnProperty.call(TRAFFIC_FLEET,value)?value as TrafficKind:"police";
const mod=(v:number,n:number)=>((v%n)+n)%n;
export function fleetKind(index:number,direction:1|-1){
 return TRAFFIC_KINDS[mod(index*3+(direction===1?0:5),TRAFFIC_KINDS.length)];
}
const variants=["#d9d7d0","#347db1","#9e3738","#527450","#a28e65","#484d54","#b79652"];
export function trafficColor(kind:TrafficKind,index:number){
 return kind==="sedan"||kind==="suv"||kind==="farmer"?variants[mod(index,variants.length)]:TRAFFIC_FLEET[kind].color;
}
