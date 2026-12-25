// Dedicated landing/refueling sites. Keep the walk connectors pedestrian-only.
// The airport's original numbered aircraft bays remain its landing area.
export const gyroPads = [
  { id:"rentals", name:"Bluff Car Rentals", short:"CAR RENTALS", x:56,z:54,radius:7.5,yaw:0, walk:{minX:54.4,maxX:57.6,minZ:44.2,maxZ:47.1} },
  { id:"hospital", name:"Bluff General Hospital", short:"HOSPITAL", x:-331,z:-110,radius:9,yaw:Math.PI/2, walk:{minX:-323,maxX:-320.8,minZ:-111.6,maxZ:-108.4} },
  { id:"factory", name:"Bluff Sock Factory", short:"SOCK FACTORY", x:111.5,z:-186,radius:7.5,yaw:-Math.PI/2, walk:{minX:101.8,maxX:104.5,minZ:-187.6,maxZ:-184.4} },
  { id:"aquatics", name:"Community / Aquatics Centre", short:"AQUATICS CENTRE", x:23,z:-169.5,radius:7.5,yaw:-Math.PI/2, walk:{minX:13.8,maxX:16.1,minZ:-171.1,maxZ:-167.9} },
  { id:"casino", name:"Bluff Casino", short:"CASINO", x:235,z:12,radius:7.5,yaw:-Math.PI/2, walk:{minX:224.7,maxX:228.1,minZ:10.4,maxZ:13.6} },
  { id:"marina", name:"Bluff Marina", short:"MARINA", x:365,z:150,radius:7.5,yaw:-Math.PI/2, walk:{minX:354.7,maxX:358.1,minZ:148.4,maxZ:151.6} },
  { id:"golf", name:"Golf Club", short:"GOLF CLUB", x:219,z:-83,radius:7.5,yaw:Math.PI, walk:{minX:217.4,maxX:220.6,minZ:-92,maxZ:-89.95} },
] as const;
export type GyroPad = typeof gyroPads[number];
export function gyroPadAt(x:number,z:number) {
  return gyroPads.find(p=>Math.hypot(x-p.x,z-p.z)<=p.radius);
}
export function onGyroPedestrianSurface(x:number,z:number,padding=0) {
  return gyroPads.some(p=>Math.hypot(x-p.x,z-p.z)<=p.radius+padding ||
    (x>=p.walk.minX-padding&&x<=p.walk.maxX+padding&&z>=p.walk.minZ-padding&&z<=p.walk.maxZ+padding));
}
