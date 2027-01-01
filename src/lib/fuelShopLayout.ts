type Vec=[number,number,number];
type Fixture={p:Vec;s:Vec;kind:string;label:string};
export const fuelShopFixtures:readonly Fixture[]=[
 {p:[-6.5,1.15,-2.72],s:[3.8,2.3,.72],kind:"shelf",label:"MOTOR OIL & AUTO"},
 {p:[-2.2,1.15,-2.72],s:[3.6,2.3,.72],kind:"shelf",label:"SNACKS"},
 {p:[2.25,1.15,-2.72],s:[3.6,2.3,.72],kind:"shelf",label:"ROAD TRIP ESSENTIALS"},
 {p:[6.4,1.2,-2.69],s:[3.4,2.4,.82],kind:"cooler",label:"ICE COLD POP"},
 {p:[-6.45,.64,1.2],s:[3.05,1.28,.87],kind:"counter",label:"CHECKOUT"},
 {p:[6.35,.55,1.2],s:[3.0,1.1,.85],kind:"coffee",label:"FRESHISH COFFEE"},
 {p:[-2.75,.72,-.45],s:[2.1,1.44,.78],kind:"island",label:"CANDY & CHIPS"},
 {p:[2.75,.72,-.45],s:[2.1,1.44,.78],kind:"island",label:"TRAVEL SNACKS"},
];
export function fuelShopBlocked(x:number,z:number){
 return fuelShopFixtures.some(({p,s})=>Math.abs(x-p[0])<s[0]/2+.38&&Math.abs(z-p[2])<s[2]/2+.38);
}
