// Preserve Sammy's three approved pilot props. Other stations use separate stable
// IDs; do not add these to any locked town, cave or residential challenge.
export type FuelShopModel="cigar"|"coffee"|"pop"|"candy"|"chips"|"slushie"|"hotdog"|"chocolate"|"jerky"|"donut"|"sandwich"|"juice"|"cookies"|"pretzels"|"muffin"|"tea"|"nuts"|"granola";
export type FuelShopTarget={
 stationId:string;stationName:string;character:"larry"|"barry"|"garry";toolSide:-1|1;
 name:string;model:FuelShopModel;position:[number,number,number];size:[number,number,number];
};
export const fuelShopCollectibles:readonly FuelShopTarget[]=[
 {stationId:"FUEL-01",stationName:"Sammy's Gas & Go",character:"larry",toolSide:1,name:"Cigar box",model:"cigar",position:[-5.65,1.40,1.1],size:[.46,.20,.32]},
 {stationId:"FUEL-01",stationName:"Sammy's Gas & Go",character:"barry",toolSide:-1,name:"Takeaway coffee cup",model:"coffee",position:[5.4,1.22,1.48],size:[.28,.375,.28]},
 {stationId:"FUEL-01",stationName:"Sammy's Gas & Go",character:"garry",toolSide:-1,name:"Cherry pop can",model:"pop",position:[3.05,1.45,-.45],size:[.16,.255,.16]},
 {stationId:"FUEL-02",stationName:"Linda's Fuel & Wash",character:"larry",toolSide:1,name:"Bag of candy",model:"candy",position:[-5.65, 1.4, 1.1],size:[0.32, 0.34, 0.17]},
 {stationId:"FUEL-02",stationName:"Linda's Fuel & Wash",character:"barry",toolSide:-1,name:"Blue raspberry slushie",model:"slushie",position:[5.4, 1.22, 1.48],size:[0.26, 0.39, 0.26]},
 {stationId:"FUEL-02",stationName:"Linda's Fuel & Wash",character:"garry",toolSide:-1,name:"Barbecue chips",model:"chips",position:[3.05, 1.45, -0.45],size:[0.3, 0.34, 0.16]},
 {stationId:"FUEL-03",stationName:"Johnny's Fast Fuel",character:"larry",toolSide:1,name:"Beef jerky pouch",model:"jerky",position:[-5.65, 1.4, 1.1],size:[0.26, 0.3, 0.13]},
 {stationId:"FUEL-03",stationName:"Johnny's Fast Fuel",character:"barry",toolSide:-1,name:"Hot dog in a bun",model:"hotdog",position:[5.4, 1.22, 1.48],size:[0.4, 0.16, 0.2]},
 {stationId:"FUEL-03",stationName:"Johnny's Fast Fuel",character:"garry",toolSide:-1,name:"Bag of pretzels",model:"pretzels",position:[3.05, 1.45, -0.45],size:[0.3, 0.32, 0.16]},
 {stationId:"FUEL-04",stationName:"Mabel's Motor Mart",character:"larry",toolSide:1,name:"Maple doughnut",model:"donut",position:[-5.65, 1.4, 1.1],size:[0.3, 0.12, 0.3]},
 {stationId:"FUEL-04",stationName:"Mabel's Motor Mart",character:"barry",toolSide:-1,name:"Hot chocolate cup",model:"chocolate",position:[5.4, 1.22, 1.48],size:[0.27, 0.36, 0.25]},
 {stationId:"FUEL-04",stationName:"Mabel's Motor Mart",character:"garry",toolSide:-1,name:"Chocolate chip cookies",model:"cookies",position:[3.05, 1.45, -0.45],size:[0.28, 0.25, 0.14]},
 {stationId:"FUEL-05",stationName:"Eddie's Pit Stop",character:"larry",toolSide:1,name:"Wrapped sandwich",model:"sandwich",position:[-5.65, 1.4, 1.1],size:[0.32, 0.2, 0.24]},
 {stationId:"FUEL-05",stationName:"Eddie's Pit Stop",character:"barry",toolSide:-1,name:"Orange juice bottle",model:"juice",position:[5.4, 1.22, 1.48],size:[0.21, 0.35, 0.21]},
 {stationId:"FUEL-05",stationName:"Eddie's Pit Stop",character:"garry",toolSide:-1,name:"Bag of trail mix",model:"nuts",position:[3.05, 1.45, -0.45],size:[0.26, 0.3, 0.14]},
 {stationId:"FUEL-06",stationName:"Purple Moose Fuel",character:"larry",toolSide:1,name:"Blueberry muffin",model:"muffin",position:[-5.65, 1.4, 1.1],size:[0.27, 0.24, 0.27]},
 {stationId:"FUEL-06",stationName:"Purple Moose Fuel",character:"barry",toolSide:-1,name:"Travel tea cup",model:"tea",position:[5.4, 1.22, 1.48],size:[0.26, 0.32, 0.26]},
 {stationId:"FUEL-06",stationName:"Purple Moose Fuel",character:"garry",toolSide:-1,name:"Granola bar",model:"granola",position:[3.05, 1.45, -0.45],size:[0.34, 0.1, 0.14]},
];
export const fuelShopSource=(stationId:string,character:FuelShopTarget["character"])=>"fuel-shop:"+stationId+":"+character;
