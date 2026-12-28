// Asphalt-shingle chart: authentic North American colour families.
// Start with five deliberately different neighbours, then rotate deterministically.
export const roofPalette=[
  {name:"Charcoal",color:"#45474a"},{name:"Patriot Red",color:"#8a4945"},{name:"Pewter Gray",color:"#777d80"},{name:"Hunter Green",color:"#425849"},{name:"Weathered Wood",color:"#796e60"},
  {name:"Slate",color:"#646b71"},{name:"Onyx Black",color:"#313438"},{name:"Estate Gray",color:"#85817b"},{name:"Weathered Gray",color:"#68635c"},{name:"Shakewood",color:"#987b59"},{name:"Barkwood",color:"#604b3c"},{name:"Mission Brown",color:"#70503e"},{name:"Hickory",color:"#8c6749"},{name:"Brownwood",color:"#866c51"},{name:"Driftwood",color:"#918d80"},{name:"Desert Tan",color:"#b1a080"},{name:"Sand Blend",color:"#baae91"},{name:"Merlot",color:"#6f4049"},{name:"Country Blue",color:"#536b80"}
] as const;
// Interleave cool, warm and accent hues rather than running through each family in blocks.
const roofSequence=[0,1,2,3,4,5,9,18,10,6,14,17,11,7,15,12,8,16,13] as const;
export function ruralRoofColor(id:number){return roofPalette[roofSequence[(Math.max(1,id)-1)%roofSequence.length]];}
export const RURAL_LAST_BUILDABLE=612;
export type RuralHomeSpec={id:number;style:string;width:number;depth:number;height:number;rise:number;cx:number;cz:number;siding:string;trim:string;porchWidth:number;porchDepth:number;garage?:{x:number;w:number;d:number;h:number;rise:number};chimney:boolean;shutters:boolean;unfinished?:boolean};
const approvedHomes:readonly RuralHomeSpec[]=[
  {id:2,style:"Weathered cottage",width:7.4,depth:6.5,height:2.8,rise:1.65,cx:0,cz:-2.2,siding:"#a08b6d",trim:"#e1d6bb",porchWidth:3.8,porchDepth:1.3,chimney:true,shutters:true},
  {id:3,style:"Two-storey family home",width:8.0,depth:7.5,height:5.0,rise:1.55,cx:-1.7,cz:-2.4,siding:"#83a2ae",trim:"#e8e5d7",porchWidth:4.6,porchDepth:1.35,garage:{x:4.5,w:4.3,d:6.3,h:2.7,rise:1.28},chimney:false,shutters:false},
  {id:4,style:"Cedar country lodge",width:9.4,depth:7.1,height:3.35,rise:2.5,cx:0,cz:-2.25,siding:"#9b704e",trim:"#dfccab",porchWidth:8.5,porchDepth:1.9,chimney:true,shutters:false},
  {id:5,style:"Cream ranch bungalow",width:10.1,depth:6.7,height:2.7,rise:1.24,cx:0,cz:-2.05,siding:"#d5c5a8",trim:"#f0e7d5",porchWidth:4.9,porchDepth:1.45,chimney:true,shutters:true},
];
// Finite architecture profiles with independent siding and footprint variation.
// Neighbouring houses alternate height, frontage, garage and porch style.
const plans:readonly Omit<RuralHomeSpec,"id"|"siding"|"trim">[]=[
  {style:"Timber cabin",width:6.5,depth:6.3,height:2.75,rise:2.0,cx:0,cz:-2.1,porchWidth:4.1,porchDepth:1.42,chimney:true,shutters:false},
  {style:"Prairie ranch",width:10.4,depth:6.5,height:2.75,rise:1.14,cx:0,cz:-2.0,porchWidth:6.7,porchDepth:1.55,chimney:false,shutters:true},
  {style:"Farmhouse and garage",width:8.1,depth:7.2,height:3.25,rise:2.1,cx:-1.85,cz:-2.3,porchWidth:5.6,porchDepth:1.52,garage:{x:4.43,w:4.4,d:6.6,h:2.7,rise:1.2},chimney:true,shutters:true},
  {style:"Two-level cottage",width:8.1,depth:7.1,height:5.05,rise:2.2,cx:0,cz:-2.1,porchWidth:4.9,porchDepth:1.44,chimney:true,shutters:false},
  {style:"Compact rural shack",width:5.8,depth:5.9,height:2.6,rise:1.16,cx:0,cz:-1.9,porchWidth:3.1,porchDepth:1.22,chimney:false,shutters:true},
  {style:"Woodland chalet",width:9.2,depth:7.2,height:3.35,rise:2.75,cx:0,cz:-2.4,porchWidth:8.1,porchDepth:1.94,chimney:true,shutters:false},
  {style:"Garage bungalow",width:7.5,depth:6.85,height:2.8,rise:1.44,cx:-2.0,cz:-2.3,porchWidth:4.7,porchDepth:1.45,garage:{x:3.9,w:4.3,d:6.2,h:2.65,rise:1.2},chimney:false,shutters:false},
  {style:"Tall country house",width:7.4,depth:6.9,height:4.85,rise:1.7,cx:0,cz:-2.0,porchWidth:6.4,porchDepth:1.3,chimney:false,shutters:true},
  {style:"Long low homestead",width:11,depth:6.1,height:2.65,rise:1.16,cx:0,cz:-2.0,porchWidth:6.1,porchDepth:1.65,chimney:true,shutters:false},
  {style:"Mountain lodge and garage",width:7.8,depth:7.05,height:3.4,rise:2.5,cx:-1.7,cz:-2.15,porchWidth:5.7,porchDepth:1.76,garage:{x:4.4,w:4.4,d:6.65,h:2.75,rise:1.57},chimney:true,shutters:true},
];
const sidings=["#a08b6d","#83a2ae","#9b704e","#d5c5a8","#929f85","#a9a5a0","#b7a18a","#7a8891","#b5c3c7","#b29a82","#c1bd9d","#a5918a","#9caaa5","#b0aaa0"];
const trims=["#e1d6bb","#e8e5d7","#dfccab","#f0e7d5","#e8dfcf","#e2e2da"];
function generatedHome(id:number):RuralHomeSpec{
  const idx=id-6;
  const plan=plans[(idx*3+Math.floor(idx/10)*2)%plans.length];
  const variant=((idx*7)%5-2)*.12;
  return {...plan,id,width:plan.width+variant,depth:plan.depth-variant*.5,
    siding:sidings[(idx*5+Math.floor(idx/14))%sidings.length],trim:trims[(idx*7+1)%trims.length]};
}
// Lots past the signed highway roadblock remain surveyed and reserved.
// The final accessible property is intentionally unfinished, with no roof.
export const ruralHomes:readonly RuralHomeSpec[]=[
  ...approvedHomes,
  ...Array.from({length:RURAL_LAST_BUILDABLE-6},(_,i)=>generatedHome(i+6)),
  {id:RURAL_LAST_BUILDABLE,style:"Unfinished construction",width:8,depth:6.9,height:2.55,rise:0,cx:-1,cz:-2.0,siding:"#ae9976",trim:"#d9c299",porchWidth:4.4,porchDepth:1.2,chimney:false,shutters:false,unfinished:true}
];
export function ruralHomeSpec(id:number){return Number.isInteger(id)&&id>=2&&id<=RURAL_LAST_BUILDABLE?ruralHomes[id-2]:undefined;}
export function builtRuralLot(id:number){return id===1||!!ruralHomeSpec(id);}
export function ruralHomeSolid(spec:RuralHomeSpec,x:number,z:number){
  const within=(cx:number,cz:number,w:number,d:number)=>Math.abs(x-cx)<=w/2+.25&&Math.abs(z-cz)<=d/2+.25;
  if(within(spec.cx,spec.cz,spec.width,spec.depth))return true;
  if(spec.unfinished)return within(5.8,-1.4,2.8,3.5)||within(5.3,2.9,1.5,1.5)||within(-5.8,2.5,1.0,1.7);
  if(spec.garage&&within(spec.garage.x,spec.cz,spec.garage.w,spec.garage.d))return true;
  // Porch side rails; the centre opening remains walkable.
  const front=spec.cz+spec.depth/2+spec.porchDepth;
  return Math.abs(z-front)<.22&&Math.abs(x-spec.cx)<spec.porchWidth/2+.20&&Math.abs(x-spec.cx)>.76;
}
