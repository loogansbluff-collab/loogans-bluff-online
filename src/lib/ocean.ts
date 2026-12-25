// Bluff is a mainland coastal town. Only the southern sea and the eastern
// coastal arm remain open water; the north and west connect to the mainland.
// Keep the water renderer and boat navigation on this same survey.
export const OCEAN_LEVEL=.012;
export const OCEAN_NORTH_SHORE=198;
export const WORLD_SCENERY_EDGE=6200;
export const EAST_COAST_X=432;
export const EAST_COAST_HEAD_Z=-386;
const edge=WORLD_SCENERY_EDGE;
export const oceanRects=[
  [EAST_COAST_X,edge,EAST_COAST_HEAD_Z,OCEAN_NORTH_SHORE],
] as const;
// Surveyed west headland curves away from a small sheltered inlet. The
// same cross sections drive the mainland mesh, ocean mesh and boat limits.
export const westInletShore=[
  [198,-648],[220,-660],[245,-673],[275,-687],[310,-710],
  [350,-755],[410,-840],[500,-995],[650,-1250],[900,-1680],
  [1200,-2100],[1800,-3100],[2800,-4700],[3700,-edge],[edge,-edge],
] as const;
export function westInletCoastX(z:number){
  if(z<=westInletShore[0][0])return westInletShore[0][1];
  for(let i=1;i<westInletShore.length;i++){
    const [z1,x1]=westInletShore[i],[z0,x0]=westInletShore[i-1];
    if(z<=z1)return x0+(x1-x0)*(z-z0)/(z1-z0);
  }
  return -edge;
}
export const BOAT_BOUNDS={west:-710,east:638,north:EAST_COAST_HEAD_Z,south:920} as const;
export function isOceanWater(x:number,z:number){
  if(z>=OCEAN_NORTH_SHORE&&z<=edge&&x>=westInletCoastX(z)&&x<=edge)return true;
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
