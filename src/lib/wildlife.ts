export type WildlifeKind="bear"|"wolf"|"deer"|"moose"|"goat"|"fox"|"coyote"|"rabbit";
export type EncounterPhase="idle"|"warning"|"charge"|"recover"|"retreat";
export const wildlifeTraits:Record<WildlifeKind,{size:number;color:string;shade:string;speed:number;hp:number;damage:number}>={
 bear:{size:1.3,color:"#62432d",shade:"#3b2b22",speed:4.7,hp:5,damage:22},
 wolf:{size:.88,color:"#858681",shade:"#4c514e",speed:6.2,hp:3,damage:14},
 deer:{size:1.05,color:"#b47e51",shade:"#e0c39a",speed:8,hp:0,damage:0},
 moose:{size:1.65,color:"#58402c",shade:"#362a20",speed:6,hp:0,damage:0},
 goat:{size:.72,color:"#c7c2b0",shade:"#77766a",speed:5,hp:0,damage:0},
 fox:{size:.6,color:"#c65b29",shade:"#e5d4ba",speed:6.6,hp:0,damage:0},
 coyote:{size:.74,color:"#9a8b66",shade:"#d8c6a8",speed:6.8,hp:0,damage:0},
 rabbit:{size:.35,color:"#8f8070",shade:"#d9ccbd",speed:4.5,hp:0,damage:0},
};
export const roadsideKinds:WildlifeKind[]=["deer","rabbit","moose","fox","goat","coyote","rabbit","deer"];
export const WILDLIFE_REACH=3.15;
export function toolCanHit(dx:number,dy:number,dz:number,fx:number,fy:number,fz:number){
 const d=Math.hypot(dx,dy,dz);
 return d<=WILDLIFE_REACH&&d>.001&&(dx*fx+dy*fy+dz*fz)/d>.62;
}
