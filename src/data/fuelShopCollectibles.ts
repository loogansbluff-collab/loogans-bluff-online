// Only Sammy's three approved pilot props. Future stations use separate stable
// IDs; do not add these to any locked town, cave or residential challenge.
export type FuelShopModel="cigar"|"coffee"|"pop";
export type FuelShopTarget={
 stationId:string;stationName:string;character:"larry"|"barry"|"garry";toolSide:-1|1;
 name:string;model:FuelShopModel;position:[number,number,number];size:[number,number,number];
};
export const fuelShopCollectibles:readonly FuelShopTarget[]=[
 {stationId:"FUEL-01",stationName:"Sammy's Gas & Go",character:"larry",toolSide:1,name:"Cigar box",model:"cigar",position:[-5.65,1.40,1.1],size:[.46,.20,.32]},
 {stationId:"FUEL-01",stationName:"Sammy's Gas & Go",character:"barry",toolSide:-1,name:"Takeaway coffee cup",model:"coffee",position:[5.4,1.22,1.48],size:[.28,.375,.28]},
 {stationId:"FUEL-01",stationName:"Sammy's Gas & Go",character:"garry",toolSide:-1,name:"Cherry pop can",model:"pop",position:[3.05,1.45,-.45],size:[.16,.255,.16]},
];
export const fuelShopSource=(stationId:string,character:FuelShopTarget["character"])=>"fuel-shop:"+stationId+":"+character;
