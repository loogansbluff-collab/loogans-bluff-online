// A small shared spatial index for visible scenery, not a scene-wide raycast.
// Tree placements and bridge supports are registered by their renderers.
export type FlightBox={x:number;z:number;low:number;high:number;hx:number;hz:number;yaw?:number;walkCameraIgnore?:boolean};
type Tree={x:number;z:number;y?:number;height:number;radius:number;kind:string;far?:boolean};
type Entry={kind:"box";box:FlightBox}|{kind:"tree";tree:Tree};
type Point={x:number;y:number;z:number};
export type FlightObstacleKind="helicopter"|"gyro";
const cell=24,bins=new Map<string,Set<Entry>>();
const key=(x:number,z:number)=>x+":"+z;
function register(entries:Entry[]){
  const links:{id:string;entry:Entry}[]=[];
  for(const entry of entries){
    const b=entry.kind==="box"?entry.box:entry.tree;
    const r=entry.kind==="box"?Math.hypot(entry.box.hx,entry.box.hz):entry.tree.radius*1.25;
    for(let ix=Math.floor((b.x-r)/cell);ix<=Math.floor((b.x+r)/cell);ix++)for(let iz=Math.floor((b.z-r)/cell);iz<=Math.floor((b.z+r)/cell);iz++){
      const id=key(ix,iz);let set=bins.get(id);if(!set){set=new Set();bins.set(id,set);}set.add(entry);links.push({id,entry});
    }
  }
  return ()=>{for(const {id,entry} of links){const set=bins.get(id);set?.delete(entry);if(set?.size===0)bins.delete(id);}};
}
export function registerFlightBoxes(boxes:FlightBox[]){return register(boxes.map(box=>({kind:"box" as const,box})));}
export function registerFlightTrees(trees:Tree[]){return register(trees.map(tree=>({kind:"tree" as const,tree})));}
const clamp=(v:number,a:number,b:number)=>Math.max(a,Math.min(b,v));
function diskBox(x:number,z:number,r:number,low:number,high:number,b:FlightBox,margin:number){
  if(low>b.high+margin||high<b.low-margin)return false;
  const dx=x-b.x,dz=z-b.z,c=Math.cos(b.yaw??0),s=Math.sin(b.yaw??0);
  const lx=c*dx-s*dz,lz=s*dx+c*dz;
  return Math.hypot(Math.max(0,Math.abs(lx)-b.hx),Math.max(0,Math.abs(lz)-b.hz))<=r+margin;
}
function diskTree(x:number,z:number,r:number,low:number,high:number,t:Tree,margin:number){
  const base=t.y??0,lo=(low-margin-base)/t.height,hi=(high+margin-base)/t.height;
  if(lo>1.04||hi<0)return false;
  const d=Math.hypot(x-t.x,z-t.z);
  if(lo<.97&&d<=r+margin+t.radius*.13)return true;
  if(t.kind==="fir"){
    const levels=t.far?3:6;
    for(let k=0;k<levels;k++){
      const a=k/(levels-1),y=.20+a*.59,bottom=y-.035,top=Math.min(1,y+(t.far?.42:.32)-a*.12);
      if(lo>top||hi<bottom)continue;
      const width=(1-a*.77)*1.04;
      const radius=t.radius*width*(1-clamp((lo-y)/(top-y),0,1))+.06*t.radius;
      if(d<=r+margin+radius)return true;
    }
    return false;
  }
  // Broadleaf crowns taper toward their top and bottom; retain open space
  // below the branches except for the narrow trunk.
  const crown=t.kind==="birch"?.79:t.kind==="linden"?.75:.69;
  const bottom=crown-.26,top=Math.min(1.07,crown+.31);
  if(lo>top||hi<bottom)return false;
  const at=clamp((bottom+top)/2,lo,hi),v=(at-(bottom+top)/2)/((top-bottom)/2);
  return d<=r+margin+t.radius*1.12*Math.sqrt(Math.max(0,1-v*v));
}
export function sceneFlightObstacleAt(p:Point,heading:number,margin=0,kind:FlightObstacleKind="helicopter"){
  const reach=(kind==="gyro"?5:8)+margin,fx=-Math.sin(heading),fz=-Math.cos(heading);
  // Body and tail as overlapping volumes. The entire spinning rotor disk
  // is tested, so a narrow mast or pillar cannot slip between blade samples.
  const shapes=kind==="gyro"?[
    // The smaller gyro has a 3.9m rotor, a rear pusher propeller and
    // tricycle wheels. Use its own dimensions rather than the ambulance's.
    {x:p.x,z:p.z,r:1.02,low:p.y-1.72,high:p.y+.65},
    {x:p.x+fx*1.45,z:p.z+fz*1.45,r:.82,low:p.y-1.45,high:p.y+.6},
    {x:p.x-fx*1.4,z:p.z-fz*1.4,r:.75,low:p.y-1.05,high:p.y+.55},
    ...[2.0,2.9,3.65].map(d=>({x:p.x-fx*d,z:p.z-fz*d,r:.85,low:p.y-1.1,high:p.y+.45})),
    {x:p.x-fx*.35,z:p.z-fz*.35,r:3.95,low:p.y+1.12,high:p.y+1.38}
  ]:[{x:p.x,z:p.z,r:1.45,low:p.y-1.35,high:p.y+1.35},
    {x:p.x+fx*2.6,z:p.z+fz*2.6,r:1.15,low:p.y-1.1,high:p.y+1.1},
    {x:p.x-fx*2.3,z:p.z-fz*2.3,r:1.15,low:p.y-1.1,high:p.y+1.1},
    ...[3.7,4.7,5.7,6.5].map(d=>({x:p.x-fx*d,z:p.z-fz*d,r:.4,low:p.y-.35,high:p.y+1.0})),
    {x:p.x,z:p.z,r:5.8,low:p.y+1.5,high:p.y+2.2}];
  for(let ix=Math.floor((p.x-reach)/cell);ix<=Math.floor((p.x+reach)/cell);ix++)for(let iz=Math.floor((p.z-reach)/cell);iz<=Math.floor((p.z+reach)/cell);iz++){
    const entries=bins.get(key(ix,iz));if(!entries)continue;
    for(const e of entries){
      for(const s of shapes){
        if(e.kind==="box"?diskBox(s.x,s.z,s.r,s.low,s.high,e.box,margin):diskTree(s.x,s.z,s.r,s.low,s.high,e.tree,margin))return true;
      }
    }
  }
  return false;
}

export function flightAreaBlocked(x:number,z:number,r:number,low:number,high:number,walkingCamera=false){
  for(let ix=Math.floor((x-r)/cell);ix<=Math.floor((x+r)/cell);ix++)for(let iz=Math.floor((z-r)/cell);iz<=Math.floor((z+r)/cell);iz++){
    const entries=bins.get(key(ix,iz));if(!entries)continue;
    for(const e of entries)if(e.kind==="box"?(!walkingCamera||!e.box.walkCameraIgnore)&&diskBox(x,z,r,low,high,e.box,0):diskTree(x,z,r,low,high,e.tree,0))return true;
  }
  return false;
}
