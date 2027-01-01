// Stable IDs and tool assignments for the first three West Highway homes.
// Pilot inventory uses permanent source IDs; no residential challenge is published yet.
export type ResidentialCharacter="larry"|"barry"|"garry";
export type ResidentialTarget={
  character:ResidentialCharacter;toolSide:-1|1;name:string;model:string;
  position:[number,number,number];size:[number,number,number];turn?:number;
};
export type ResidentialPilot={lot:number;wall:string;floor:string;fabric:string;wood:string;targets:ResidentialTarget[]};
export const residentialPilots:ResidentialPilot[]=[
  {lot:1,wall:"#e3d4bd",floor:"#8d6747",fabric:"#786044",wood:"#71472c",targets:[
    {character:"larry",toolSide:1,name:"Old cedar storage trunk",model:"trunk",position:[-3.75,0,-2.25],size:[1.47,.86,.87]},
    {character:"barry",toolSide:-1,name:"Vintage tabletop radio",model:"radio",position:[3.85,.82,-2.5],size:[1.32,.91,.56]},
    {character:"garry",toolSide:1,name:"Ceramic flowerpot",model:"flowers",position:[3.75,0,3.55],size:[1.02,1.29,.89]},
  ]},
  {lot:2,wall:"#d9c5a9",floor:"#775a40",fabric:"#66785e",wood:"#70523c",targets:[
    {character:"larry",toolSide:-1,name:"Weathered wooden toolbox",model:"woodbox",position:[-3.75,0,-2.25],size:[1.13,.73,.62]},
    {character:"barry",toolSide:1,name:"Old electric fan",model:"fan",position:[3.85,.82,-2.5],size:[1.04,1.64,.71]},
    {character:"garry",toolSide:-1,name:"Wicker laundry basket",model:"laundry",position:[3.75,0,3.55],size:[1.18,.94,.84]},
  ]},
  {lot:3,wall:"#d4e0e5",floor:"#aa8867",fabric:"#526b83",wood:"#8f6847",targets:[
    {character:"larry",toolSide:1,name:"Family keepsake chest",model:"chest",position:[-3.75,0,-2.25],size:[1.43,1.1,1.05]},
    {character:"barry",toolSide:-1,name:"Family television",model:"tv",position:[3.85,.82,-2.5],size:[1.54,1.34,.57]},
    {character:"garry",toolSide:1,name:"Travel suitcase",model:"case",position:[3.75,0,3.55],size:[1.14,.94,.54]},
  ]},
];
export const residentialId=(lot:number)=>"WEST-HOME-"+String(lot).padStart(3,"0");
export const residentialSource=(lot:number,character:ResidentialCharacter)=>"residential:"+String(lot).padStart(3,"0")+":"+character;
export function residentialPilot(id:string|null|undefined){return residentialPilots.find(p=>residentialId(p.lot)===id);}
// Approved live pilot, limited to the three lots above. Account access is gated by the inventory API.
export const residentialPilotEnabled=()=>true;
