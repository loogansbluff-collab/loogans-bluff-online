export const WILDLIFE_COMBAT_ENABLED=false;
export type WildlifeKind="bear"|"wolf"|"deer"|"elk"|"moose"|"goat"|"fox"|"coyote"|"rabbit";
export type EncounterPhase="idle"|"warning"|"charge"|"recover"|"retreat";
export const wildlifeTraits:Record<WildlifeKind,{size:number;color:string;shade:string;speed:number;hp:number;damage:number}>={
 bear:{size:1.3,color:"#62432d",shade:"#3b2b22",speed:4.7,hp:5,damage:22},
 wolf:{size:.88,color:"#858681",shade:"#4c514e",speed:6.2,hp:3,damage:14},
 deer:{size:1.05,color:"#b47e51",shade:"#e0c39a",speed:8,hp:0,damage:0},
 elk:{size:1.38,color:"#9a6c45",shade:"#574332",speed:8,hp:0,damage:0},
 moose:{size:1.65,color:"#58402c",shade:"#362a20",speed:6,hp:0,damage:0},
 goat:{size:.72,color:"#c7c2b0",shade:"#77766a",speed:5,hp:0,damage:0},
 fox:{size:.6,color:"#c65b29",shade:"#e5d4ba",speed:6.6,hp:0,damage:0},
 coyote:{size:.74,color:"#9a8b66",shade:"#d8c6a8",speed:6.8,hp:0,damage:0},
 rabbit:{size:.35,color:"#8f8070",shade:"#d9ccbd",speed:4.5,hp:0,damage:0},
};
export const roadsideKinds:WildlifeKind[]=["deer","rabbit","moose","fox","goat","coyote","rabbit","elk"];
export const WILDLIFE_REACH=3.15;
export function toolCanHit(dx:number,dy:number,dz:number,fx:number,fy:number,fz:number){
 const d=Math.hypot(dx,dy,dz);
 return d<=WILDLIFE_REACH&&d>.001&&(dx*fx+dy*fy+dz*fz)/d>.62;
}


// A deterministic patrol moves at measured distance per second, pauses at
// both ends, and turns around without snapping or following the player.
export type WildlifePoint={x:number;z:number};
export function wildlifeRoute(points:WildlifePoint[]){
 const distance=[0];for(let i=1;i<points.length;i++)distance.push(distance[i-1]+Math.hypot(points[i].x-points[i-1].x,points[i].z-points[i-1].z));
 return {points,distance,length:distance[distance.length-1]??0};
}
export type WildlifeRoute=ReturnType<typeof wildlifeRoute>;
export function wildlifePatrol(route:WildlifeRoute,time:number,speed:number,pause=3){
 const travel=route.length/Math.max(.1,speed),cycle=2*(travel+pause);
 if(!route.length)return {...route.points[0],dx:0,dz:-1,speed:0,returning:false};
 const t=((time%cycle)+cycle)%cycle,returning=t>=travel+pause,leg=returning?t-travel-pause:t;
 const moving=leg<travel,d=returning?route.length-Math.min(route.length,leg*speed):Math.min(route.length,leg*speed);
 let lo=0,hi=route.distance.length-1;while(hi-lo>1){const mid=(lo+hi)>>1;if(route.distance[mid]<=d)lo=mid;else hi=mid;}
 const a=route.points[lo],b=route.points[hi],l=route.distance[hi]-route.distance[lo],u=l>0?(d-route.distance[lo])/l:0,sign=returning?-1:1;
 return {x:a.x+(b.x-a.x)*u,z:a.z+(b.z-a.z)*u,dx:(b.x-a.x)*sign,dz:(b.z-a.z)*sign,speed:moving?speed:0,returning};
}
export const peacefulSpeed:Record<WildlifeKind,number>={bear:1.55,wolf:2.2,deer:2.25,elk:1.95,moose:1.6,goat:1.65,fox:2.6,coyote:2.5,rabbit:1.8};
