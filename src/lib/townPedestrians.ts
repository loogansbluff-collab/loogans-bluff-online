import { navigationNodes,navigationEdges,opposite,routePosition,type NavEdge } from "./townNavigation";

export type DialogueCharacter = "larry" | "barry" | "garry";
export type BackgroundId = "jogger" | "drunk" | "dogWalker" | "cyclist" | "businessman" | "pensioner" | "shopper";
export type PedestrianId = "grandma" | "diver" | "pilot" | BackgroundId;
export const backgroundNames:Record<BackgroundId,string> = {
  jogger:"Miles O'Breath",drunk:"Jack Daniels Jr.",dogWalker:"Anita Leash",cyclist:"Lance Flatmire",
  businessman:"Bill Overdue",pensioner:"Walter Grumble",shopper:"Penny Less",
};
export const backgroundIds=Object.keys(backgroundNames) as BackgroundId[];
export function isBackgroundResident(id:PedestrianId):id is BackgroundId {return id in backgroundNames;}

type Pedestrian={
  x:number;z:number;ground:number;yaw:number;moving:boolean;
  speed:number;radius?:number;longRadius?:number;
  edge:number;from:number;distance:number;blockedFor:number;
};
const profiles:Record<PedestrianId,{speed:number;radius?:number;longRadius?:number}>={
  grandma:{speed:1.25},pilot:{speed:1.08},diver:{speed:.88},jogger:{speed:2.8},
  drunk:{speed:.68},dogWalker:{speed:1.1,radius:1.03},
  cyclist:{speed:3.2,radius:.71,longRadius:1.22},businessman:{speed:1.65},
  pensioner:{speed:.67},shopper:{speed:1.02},
};
const ids=Object.keys(profiles) as PedestrianId[];
const isAlley=(e:NavEdge)=>e.kind==="alley";
function allowed(id:PedestrianId,e:NavEdge){
  // The cyclist spawns on asphalt and may only choose road edges thereafter.
  // Walking residents retain their old paths and never join the road graph.
  if(id==="cyclist")return e.kind==="road";
  if(e.kind==="road")return false;
  return !(isAlley(e)&&(id==="dogWalker"||id==="jogger"));
}
const allEdges=navigationEdges.map((_,i)=>i);
const choose=<T,>(items:T[])=>items[Math.floor(Math.random()*items.length)];
function weighted(edges:number[]){
  const sum=edges.reduce((v,i)=>v+navigationEdges[i].length,0);
  let n=Math.random()*sum;
  for(const i of edges){n-=navigationEdges[i].length;if(n<=0)return i;}
  return edges[edges.length-1];
}
export const pedestrianResidents={} as Record<PedestrianId,Pedestrian>;
// A page session owns one set of positions. Component mounts, aerial/walk 
// switches and camera changes never recreate this table.
for(const id of ids){
  let candidates=allEdges.filter(i=>allowed(id,navigationEdges[i])&&navigationEdges[i].length>2);
  if(id==="diver"){const alleys=candidates.filter(i=>isAlley(navigationEdges[i]));if(alleys.length)candidates=alleys;}
  else if(id==="drunk"){const shopWalks=candidates.filter(i=>navigationEdges[i].kind==="sidewalk"&&[navigationNodes[navigationEdges[i].a],navigationNodes[navigationEdges[i].b]].every(n=>n.z>5));if(shopWalks.length&&Math.random()<.5)candidates=shopWalks;}
  let edge=weighted(candidates),from=navigationEdges[edge].a,distance=0,pose=routePosition(edge,from,0);
  // Avoid overlapping or clustering residents when the initial town scene appears.
  for(let i=0;i<45;i++){
    edge=weighted(candidates);const e=navigationEdges[edge];
    from=Math.random()<.5?e.a:e.b;distance=e.length*(.13+.74*Math.random());
    pose=routePosition(edge,from,distance);
    if(Object.values(pedestrianResidents).every(p=>Math.hypot(p.x-pose.x,p.z-pose.z)>5))break;
  }
  pedestrianResidents[id]={...pose,...profiles[id],edge,from,distance,moving:false,blockedFor:0};
}
const residents=Object.values(pedestrianResidents);
const COLLISION_RADIUS=.76,STOP_RADIUS=1.12;
export function pedestrianTransitionBlocked(x:number,z:number,nx:number,nz:number){
  return residents.some(p=>{
    const r=p.radius??COLLISION_RADIUS,long=p.longRadius??r;
    const sin=Math.sin(p.yaw),cos=Math.cos(p.yaw);
    const depth=(px:number,pz:number)=>{
      const dx=px-p.x,dz=pz-p.z;
      return ((dx*cos-dz*sin)/r)**2+((dx*sin+dz*cos)/long)**2;
    };
    const before=depth(x,z),after=depth(nx,nz);
    return after<1&&after<=before+1e-9;
  });
}
function nextEdge(id:PedestrianId,p:Pedestrian){
  const at=opposite(p.edge,p.from),links=navigationNodes[at].links.filter(i=>allowed(id,navigationEdges[i]));
  const choices=links.filter(i=>i!==p.edge);
  let options=choices.length?choices:links;
  if(id==="diver"&&Math.random()<.72){
    const alley=options.filter(i=>isAlley(navigationEdges[i]));if(alley.length)options=alley;
  }
  if((id==="cyclist"||id==="jogger")&&Math.random()<.60){
    const longer=options.filter(i=>navigationEdges[i].length>7);if(longer.length)options=longer;
  }
  if(!options.length)return;
  p.edge=choose(options);p.from=at;p.distance=0;
  const start=routePosition(p.edge,p.from,0);p.yaw=start.yaw;
}
function reverse(p:Pedestrian){
  p.from=opposite(p.edge,p.from);
  p.distance=navigationEdges[p.edge].length-p.distance;
  p.yaw=routePosition(p.edge,p.from,p.distance).yaw;
}
export function advancePedestrian(id:PedestrianId,delta:number,active:boolean,playerX:number,playerZ:number){
  const p=pedestrianResidents[id];p.moving=false;
  if(!active){p.blockedFor=0;return p;}
  const dt=Math.min(delta,.08);
  const stop=Math.max(STOP_RADIUS,(p.longRadius??p.radius??COLLISION_RADIUS)+.27);
  if(Math.hypot(playerX-p.x,playerZ-p.z)<stop){p.blockedFor=0;return p;}
  const e=navigationEdges[p.edge];
  const distance=Math.min(e.length,p.distance+dt*p.speed);
  const next=routePosition(p.edge,p.from,distance);
  if(Math.hypot(playerX-next.x,playerZ-next.z)<stop){p.blockedFor=0;return p;}
  // Residents yield to one another. If a narrow lane produces a face-to-face
  // standoff, reverse along the same edge rather than walking through a model.
  const other=residents.find(q=>q!==p&&Math.hypot(next.x-q.x,next.z-q.z)<
    ((p.longRadius??p.radius??COLLISION_RADIUS)+(q.longRadius??q.radius??COLLISION_RADIUS))*.61&&
    Math.hypot(next.x-q.x,next.z-q.z)<=Math.hypot(p.x-q.x,p.z-q.z)+.001);
  if(other){
    p.blockedFor+=dt;
    if(p.blockedFor>.65+ids.indexOf(id)*.095){reverse(p);p.blockedFor=0;}
    return p;
  }
  p.blockedFor=0;p.distance=distance;
  p.x=next.x;p.z=next.z;p.ground=next.ground;p.yaw=next.yaw;p.moving=true;
  if(distance>=e.length)nextEdge(id,p);
  return p;
}
export function pedestrianRouteYaw(id:PedestrianId){return pedestrianResidents[id].yaw;}
export const pedestrianDialogues = {
  grandma: {
    larry: "Larry, check the laundromat. Someone may have left coins in a dryer's coin compartment.",
    barry: "Barry, try searching the air compressor inside the hardware store.",
    garry: "Garry, check the sweets counter at the theatre. There may be a gold-wrapped treat waiting for you.",
  },
  pilot: {
    larry: "Larry, take the hospital elevator to the rooftop. There's a helicopter up there you can fly.",
    barry: "Barry, rent a gyrocopter at the airport. You can discover new places from the air.",
    garry: "Garry, land your gyrocopter on an available public landing pad to refill its fuel tank.",
  },
  jogger: {
    larry: "Larry, follow the Gold Rush Trail. Some smaller pathways lead to hidden caves.",
    barry: "Barry, look for the Scenic River Walk entrances at the northwest and southwest corners of town.",
    garry: "Garry, press L to switch on your flashlight when exploring dark places.",
  },
  drunk: {
    larry: "Larry, check the dumpster behind the sports bar. There might be something a sports fan would treasure.",
    barry: "Barry, try searching the broken jukebox inside the pawnshop.",
    garry: "Garry, explore the motel rooms. Previous guests may have left things in their luggage and bags.",
  },
  dogWalker: {
    larry: "Larry, be careful around moose. Get too close and they might knock you off the trail.",
    barry: "Barry, wolf pups may run back to their den when you approach. Give them some space.",
    garry: "Garry, use the gravel footpath beside the West Highway and cross only at the marked pedestrian crossings.",
  },
  cyclist: {
    larry: "Larry, rent a car and head west towards the hospital. You'll get there faster than walking.",
    barry: "Barry, keep driving west beyond the airport. There are named properties, mountains and lakes to discover.",
    garry: "Garry, cross the east bridge and follow the signs to the marina. You can operate a speedboat there.",
  },
  businessman: {
    larry: "Larry, press Q or G to use your left or right tool while facing an object you want to search.",
    barry: "Barry, a searchable object shakes when the correct tool makes contact. Watch for that movement.",
    garry: "Garry, if an object won't respond to your tools, try switching to another character to search it.",
  },
  pensioner: {
    larry: "Larry, follow the signs towards Mount Everstorm. Respect the closed sections of the mountain trail.",
    barry: "Barry, thunderstorms can shake the helicopter cockpit. Watch for bridges and other obstacles.",
    garry: "Garry, look for a golf cart at the golf course. You can use it to explore the cart paths.",
  },
  shopper: {
    larry: "Larry, look inside the dumpster behind the medical clinic. There may be something useful in a first-aid kit.",
    barry: "Barry, use the Town Directory from the town view to locate businesses you haven't visited.",
    garry: "Garry, search the vinyl records in the Music Hall. You may discover a signed record.",
  },
  diver: {
    larry: "Larry, jump onto a dumpster lid, then drop into its open side to search inside.",
    barry: "Barry, check the dumpster behind the barbershop. I heard there's a gold comb hidden there.",
    garry: "Garry, look for an oil jug in the dumpster behind Skeeter's Gas. It may hide an unusual find.",
  },
} satisfies Record<PedestrianId,Record<DialogueCharacter,string>>;
const TALK_ENTER=1.24,TALK_LEAVE=1.65;
export function pedestrianConversationActive(id:PedestrianId,wasTalking:boolean,active:boolean,playerX:number,playerZ:number){
  if(!active)return false;
  const p=pedestrianResidents[id];
  const extra=Math.max(0,(p.longRadius??p.radius??COLLISION_RADIUS)-COLLISION_RADIUS);
  return Math.hypot(playerX-p.x,playerZ-p.z)<=(wasTalking?TALK_LEAVE:TALK_ENTER)+extra;
}

