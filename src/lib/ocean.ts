// Open ocean is the same geometry used by the visual sea and the boat navigator.
// The small outer margins allow a speedboat to round the western/northern
// shore and the southern mountains, instead of hitting the flight limit on land.
export const OCEAN_LEVEL=.012;
export const OCEAN_NORTH_SHORE=198;
const edge=6200;
export const oceanRects=[
  [-edge,edge,OCEAN_NORTH_SHORE,edge],
  [432,edge,-edge,OCEAN_NORTH_SHORE],
  [198,432,-edge,-386],
  [-648,198,-edge,-680],
  [-edge,-648,-edge,OCEAN_NORTH_SHORE],
] as const;
export const BOAT_BOUNDS={west:-710,east:638,north:-740,south:920} as const;
export function isOceanWater(x:number,z:number){
  return oceanRects.some(([xmin,xmax,zmin,zmax])=>x>=xmin&&x<=xmax&&z>=zmin&&z<=zmax);
}
export const cargoShips=[
  {x:337,z:382,yaw:.6,scale:1},
  {x:610,z:590,yaw:-.4,scale:1.28},
] as const;
export const distantSailboat={x:250,z:560,yaw:.8} as const;
export const cruisingSailboats=[
  {x:6,z:253,yaw:.34,scale:1.15,hull:"#37586f",sail:"#faf2cf"},
  {x:83,z:342,yaw:-.65,scale:1.28,hull:"#743b33",sail:"#f1f6fa"},
  {x:-148,z:263,yaw:2.65,scale:1.20,hull:"#29444f",sail:"#f4f4e9"},
  {x:-174,z:360,yaw:2.28,scale:1.34,hull:"#694139",sail:"#e6eef6"},
] as const;
export const cargoDrift=(t:number)=>Math.sin(t*.035)*5;
export function cruisingPose(b:typeof cruisingSailboats[number],i:number,t:number){
  const phase=t*.12+i*1.8;
  return {x:b.x+Math.sin(phase)*4,z:b.z+Math.cos(phase)*3,yaw:b.yaw+Math.sin(phase)*.12};
}
