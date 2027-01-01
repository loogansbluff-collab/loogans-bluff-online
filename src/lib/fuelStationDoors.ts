import {westFuelStations,westFuelPoint,westFuelLocal,westGroundHeight,westHighwayWalk,westHighwaySignBlocked,type WestFuelStation} from "./westHighway";

// Station facade and the interior portal share these dimensions.
export const FUEL_SHOP_DOOR={a:0,b:25,width:1.8,height:2.3,openRange:3.6,readRange:3.35} as const;
// A full 5.4-unit chase camera must fit between the player and facade.
// Keep all exit candidates on the clear centre forecourt, away from pumps.
export const FUEL_SHOP_EXIT_OFFSETS=[[0,18],[1.6,18],[-1.6,18],[0,17],[1.6,17],[-1.6,17]] as const;
export function fuelStationDoorOpen(a:number,b:number){
 return Math.abs(a)<1.7&&b>FUEL_SHOP_DOOR.b-FUEL_SHOP_DOOR.openRange&&b<FUEL_SHOP_DOOR.b;
}
export const FUEL_SHOP_ROOM={halfWidth:8.8,halfDepth:3.35,spawnZ:2.25} as const;
export const fuelShopId=(s:WestFuelStation)=>s.id+"-SHOP";
export function fuelShopStation(id:string|null|undefined){return westFuelStations.find(s=>fuelShopId(s)===id);}
export function fuelStationEntryAt(x:number,z:number,dx:number,dz:number){
 for(const station of westFuelStations){
  if(Math.hypot(x-station.x,z-station.z)>35)continue;
  const a=westFuelLocal(station,x,z),b=westFuelLocal(station,x+dx,z+dz);
  if(b.b>a.b+.001&&a.b<=24.48&&b.b>=24.14&&a.b>=23.85&&Math.abs(b.a)<.67)return station;
 }
}
export function fuelStationExitPose(station:WestFuelStation,blocked?:(x:number,z:number)=>boolean){
 const p=FUEL_SHOP_EXIT_OFFSETS.map(([a,b])=>westFuelPoint(station,a,b)).find(q=>westHighwayWalk(q.x,q.z)&&!westHighwaySignBlocked(q.x,q.z)&&!blocked?.(q.x,q.z));
 if(!p)return;
 return {...p,y:westGroundHeight(p.x,p.z),yaw:Math.atan2(station.nx,station.nz)};
}
const jokes={
 entrance:[
 ["WELCOME TO SAMMY'S","Our fuel is faster","than our service."],
 ["COME INSIDE","The coffee is older","than the highway."],
 ["PULL UP A PUMP","Our prices are low.","So are our standards."],
 ],
 exit:[
 ["THANKS FOR STOPPING","If the coffee rattles,","it isn't decaf."],
 ["DRIVE SAFELY","We're not coming","to tow you home."],
 ["COME BACK SOON","Preferably with","a full wallet."],
 ],
} as const;
// Separate joke cycles for each brand, preserving Sammy's original messages.
const stationJokes:Record<string,{entrance:readonly (readonly string[])[];exit:readonly (readonly string[])[];sign:readonly string[]}>={
 "FUEL-02":{entrance:[["COME ON IN","Our car wash removes","everything but dents."],["LINDA'S WELCOMES YOU","Candy is cheaper","than therapy."],["FILL UP","Your car gets a bath.","You get a slushie."]],exit:[["THANKS FOR STOPPING","Mind the brain freeze."],["DRIVE SAFELY","Clean car, dirty jokes."],["SEE YOU AGAIN","Bring the mud back."]],sign:["Clean cars.","Questionable snacks."]},
 "FUEL-03":{entrance:[["WELCOME TO JOHNNY'S","Fast fuel.","Slow hot dogs."],["COME ON IN","The hot dogs have","their own mileage."],["PIT STOP","We sell fuel.","Not racing licences."]],exit:[["THANKS FOR STOPPING","Don't race the hot dog."],["DRIVE SAFELY","The jerky can wait."],["COME BACK SOON","Our hot dogs will."]],sign:["Fast fuel.","Patient hot dogs."]},
 "FUEL-04":{entrance:[["WELCOME TO MABEL'S","Hot chocolate cures","cold steering wheels."],["COME ON IN","Our cookies have","no speed limit."],["SNACK BREAK","Doughnuts count","as spare tires."]],exit:[["DRIVE SAFELY","Save a cookie for later."],["THANKS FOR STOPPING","Watch the chocolate."],["SEE YOU SOON","No crumbs in the rental."]],sign:["Coffee optional.","Doughnuts mandatory."]},
 "FUEL-05":{entrance:[["WELCOME TO EDDIE'S","Pit stop, not a pit fall."],["COME ON IN","Sandwiches assembled","by qualified loafers."],["FILL UP","Even your stomach","has a fuel gauge."]],exit:[["DRIVE SAFELY","Don't eat the road."],["THANKS FOR STOPPING","Keep the crumbs local."],["COME BACK SOON","We missed your appetite."]],sign:["Fuel for cars.","Fuel for loafers."]},
 "FUEL-06":{entrance:[["PURPLE MOOSE FUEL","No actual moose","operate our pumps."],["COME ON IN","The muffins are wild.","The moose are not."],["LAST STOP","Even moose need","a tea break."]],exit:[["DRIVE SAFELY","No antlers required."],["THANKS FOR STOPPING","Watch for real moose."],["SEE YOU AGAIN","Purple suits you."]],sign:["No moose parking.","Antlers extra."]}
};
const nextIndex=new Map<string,number>();
export function nextFuelDoorJoke(kind:keyof typeof jokes,stationId="FUEL-01"):readonly string[]{
 const lines=(stationJokes[stationId]??jokes)[kind],key=stationId+":"+kind;
 const prior=nextIndex.get(key),index=prior===undefined?Math.floor(Math.random()*lines.length):(prior+1)%lines.length;
 nextIndex.set(key,index);return lines[index];
}
export function fuelStationSignJoke(stationId:string):readonly string[]{
 return stationJokes[stationId]?.sign??["Our fuel is faster","than our service."];
}

// Deliberate look into the doorway, not merely passing within opening range.
// Use a render-only eye view; keep the player's selected V mode unchanged.
export function fuelStationDoorEye(x:number,z:number,forwardX:number,forwardZ:number){
 for(const s of westFuelStations){
  if(Math.hypot(x-s.x,z-s.z)>35)continue;
  const p=westFuelLocal(s,x,z),distance=FUEL_SHOP_DOOR.b-p.b;
  if(distance<.4||distance>FUEL_SHOP_DOOR.readRange||Math.abs(p.a)>.9)continue;
  const length=Math.hypot(p.a,distance),lookLength=Math.hypot(forwardX,forwardZ);
  if(lookLength<.01)continue;
  const inward=(-p.a*(forwardX*s.tx+forwardZ*s.tz)+distance*(forwardX*s.nx+forwardZ*s.nz))/(length*lookLength);
  if(inward>.88)return true;
 }
 return false;
}
