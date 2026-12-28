// Asphalt-shingle chart: authentic North American colour families.
// Start with five deliberately different neighbours, then rotate deterministically.
export const roofPalette=[
  {name:"Charcoal",color:"#45474a"},{name:"Patriot Red",color:"#8a4945"},{name:"Pewter Gray",color:"#777d80"},{name:"Hunter Green",color:"#425849"},{name:"Weathered Wood",color:"#796e60"},
  {name:"Slate",color:"#646b71"},{name:"Onyx Black",color:"#313438"},{name:"Estate Gray",color:"#85817b"},{name:"Weathered Gray",color:"#68635c"},{name:"Shakewood",color:"#987b59"},{name:"Barkwood",color:"#604b3c"},{name:"Mission Brown",color:"#70503e"},{name:"Hickory",color:"#8c6749"},{name:"Brownwood",color:"#866c51"},{name:"Driftwood",color:"#918d80"},{name:"Desert Tan",color:"#b1a080"},{name:"Sand Blend",color:"#baae91"},{name:"Merlot",color:"#6f4049"},{name:"Country Blue",color:"#536b80"}
] as const;
export function ruralRoofColor(id:number){return roofPalette[(Math.max(1,id)-1)%roofPalette.length];}
export type RuralHomeSpec={id:number;style:string;width:number;depth:number;height:number;rise:number;cx:number;cz:number;siding:string;trim:string;porchWidth:number;porchDepth:number;garage?:{x:number;w:number;d:number;h:number;rise:number};chimney:boolean;shutters:boolean};
export const ruralHomes:readonly RuralHomeSpec[]=[
  {id:2,style:"Weathered cottage",width:7.4,depth:6.5,height:2.8,rise:1.65,cx:0,cz:-2.2,siding:"#a08b6d",trim:"#e1d6bb",porchWidth:3.8,porchDepth:1.3,chimney:true,shutters:true},
  {id:3,style:"Two-storey family home",width:8.0,depth:7.5,height:5.0,rise:1.55,cx:-1.7,cz:-2.4,siding:"#83a2ae",trim:"#e8e5d7",porchWidth:4.6,porchDepth:1.35,garage:{x:4.5,w:4.3,d:6.3,h:2.7,rise:1.28},chimney:false,shutters:false},
  {id:4,style:"Cedar country lodge",width:9.4,depth:7.1,height:3.35,rise:2.5,cx:0,cz:-2.25,siding:"#9b704e",trim:"#dfccab",porchWidth:8.5,porchDepth:1.9,chimney:true,shutters:false},
  {id:5,style:"Cream ranch bungalow",width:10.1,depth:6.7,height:2.7,rise:1.24,cx:0,cz:-2.05,siding:"#d5c5a8",trim:"#f0e7d5",porchWidth:4.9,porchDepth:1.45,chimney:true,shutters:true},
];
export function ruralHomeSpec(id:number){return ruralHomes.find(h=>h.id===id);}
export function builtRuralLot(id:number){return id===1||!!ruralHomeSpec(id);}
export function ruralHomeSolid(spec:RuralHomeSpec,x:number,z:number){
  const within=(cx:number,cz:number,w:number,d:number)=>Math.abs(x-cx)<=w/2+.25&&Math.abs(z-cz)<=d/2+.25;
  if(within(spec.cx,spec.cz,spec.width,spec.depth))return true;
  if(spec.garage&&within(spec.garage.x,spec.cz,spec.garage.w,spec.garage.d))return true;
  // Porch side rails; the centre opening remains walkable.
  const front=spec.cz+spec.depth/2+spec.porchDepth;
  return Math.abs(z-front)<.22&&Math.abs(x-spec.cx)<spec.porchWidth/2+.20&&Math.abs(x-spec.cx)>.76;
}
