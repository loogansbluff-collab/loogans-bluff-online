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
// The navigation boundary and visible perimeter buoys share these exact limits.
export function insideBoatBounds(x:number,z:number){
  const b=BOAT_BOUNDS;
  return x>=b.west&&x<=b.east&&z>=b.north&&z<=b.south;
}

// Small recreational craft only. Their anchor positions/yaw are fixed;
// their renderers bob and rock vertically instead of drifting into the player.
export const scenicSailboats=[
  {x:6,z:253,yaw:.34,scale:1.15,hull:"#37586f",sail:"#faf2cf"},
  {x:83,z:342,yaw:-.65,scale:1.28,hull:"#743b33",sail:"#f1f6fa"},
  {x:-148,z:263,yaw:2.65,scale:1.20,hull:"#29444f",sail:"#f4f4e9"},
  {x:-174,z:360,yaw:2.28,scale:1.34,hull:"#694139",sail:"#e6eef6"},
  {x:250,z:560,yaw:.8,scale:1.10,hull:"#515e83",sail:"#faf3df"},
] as const;
export const scenicMotorboats=[
  {x:337,z:382,yaw:.6,scale:1.04,hull:"#b8483c"},
  {x:585,z:560,yaw:-.4,scale:1.10,hull:"#427aa0"},
] as const;

// Shared, conservative horizontal footprints, matching the two boat models
// (which point along local +X). The slight margin absorbs the visual rocking.
export const scenicVesselFootprints=[
  ...scenicSailboats.map(b=>({x:b.x,z:b.z,yaw:b.yaw,hx:4.52*b.scale,hz:1.42*b.scale})),
  ...scenicMotorboats.map(b=>({x:b.x,z:b.z,yaw:b.yaw,hx:4.02*b.scale,hz:1.43*b.scale})),
];
