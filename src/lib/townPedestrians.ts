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
    larry: "Hey Larry! Rent a car at the rental lot and explore the countryside.",
    barry: "Hey Barry! Head to the airport and rent a gyrocopter.",
    garry: "Hey Garry! Head to the marina and rent a speedboat.",
  },
  pilot: {
    larry: "Hey Larry! Low on fuel? Touch down on a public landing pad to refuel.",
    barry: "Hey Barry! Cross the west bridge and follow the highway to the airport.",
    garry: "Hey Garry! Hold S over a marked landing pad to land. Press W to fly again!",
  },
  jogger:{
    larry:"Watch where you're going, Larry! I'm running from my responsibilities!",
    barry:"Out of the way, Barry! I'm training for absolutely nothing!",
    garry:"Move, Garry! I know nothing, saw nothing and I'm saying nothing!",
  },
  drunk:{
    larry:"Morning, Larry! Or is it tomorrow already?",
    barry:"Watch it, Barry! The sidewalk is moving enough as it is.",
    garry:"Garry, I'm not lost. The town is!",
  },
  dogWalker:{
    larry:"Watch your step, Larry! My dog has no clues either.",
    barry:"Barry, that's a leash, not a fishing line!",
    garry:"No treats for you, Garry. They're for the dog!",
  },
  cyclist:{
    larry:"Watch out, Larry! My brakes cost more than my bike.",
    barry:"Barry, I'd give you a clue, but I'm two-tired.",
    garry:"Garry! The pedals go round, not my patience!",
  },
  businessman:{
    larry:"Larry, I'm late for a meeting about another meeting.",
    barry:"Barry, I've got nothing useful. That's company policy!",
    garry:"Garry, I'd invoice you for this conversation, but you look broke.",
  },
  pensioner:{
    larry:"Watch it, Larry! I'm not old, I'm historically significant.",
    barry:"Barry, I know plenty. I'm just not telling!",
    garry:"Garry, get off my imaginary lawn!",
  },
  shopper:{
    larry:"Larry, I'm window shopping. Windows are all I can afford!",
    barry:"Barry, no clues here. Not even a good sale.",
    garry:"Garry, this bag is empty. Just like my wallet!",
  },
  diver: {
    larry: "Hey Larry! Jump onto a dumpster lid, then drop into the open side.",
    barry: "Hey Barry! Search inside buildings and use your tools on objects.",
    garry: "Hey Garry! Search around buildings with your tools. Just don't eat what you find!",
  },
} satisfies Record<PedestrianId,Record<DialogueCharacter,string>>;
const TALK_ENTER=1.24,TALK_LEAVE=1.65;
export function pedestrianConversationActive(id:PedestrianId,wasTalking:boolean,active:boolean,playerX:number,playerZ:number){
  if(!active)return false;
  const p=pedestrianResidents[id];
  const extra=Math.max(0,(p.longRadius??p.radius??COLLISION_RADIUS)-COLLISION_RADIUS);
  return Math.hypot(playerX-p.x,playerZ-p.z)<=(wasTalking?TALK_LEAVE:TALK_ENTER)+extra;
}

