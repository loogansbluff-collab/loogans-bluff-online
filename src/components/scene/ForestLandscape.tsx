"use client";

import { useMemo, useEffect } from "react";
import { BufferGeometry, Color, DoubleSide, Float32BufferAttribute } from "three";
import TreeScenery, {type TreeKind,type TreePlacement} from "./TreeScenery";
import { gorgeHeight,nearGorgeChannel,nearGorgeLookout,gorgeViewClear } from "@/lib/northGorge";
import { benches, entranceSigns, warning, nearTrail, trailPaths, goldRushSign, goldRushSignHalfWidth } from "@/lib/riverTrail";
import { nearCountryWestRoad, nearWestAirport, nearRiver, riverSamples, WEST_EXIT_Z, WEST_RIVER_BANK_WIDTH } from "@/lib/westWorld";
import { RING_EDGE_X } from "@/lib/streetDimensions";
import { nearSkywalk } from "@/lib/southAdventure";
import { ranges,rangeHeight,type Range } from "@/lib/forestTerrain";
import { clipRaisedTriangles } from "@/lib/coastalMesh";
import { OCEAN_LEVEL } from "@/lib/ocean";
export { forestMountainHeight } from "@/lib/forestTerrain";
import { TREES } from "@/lib/townDecor";
import { onPerimeterFootpath } from "@/lib/perimeterSidewalks";
import { nearAirportFootpath } from "@/lib/airportFootpath";
import { returnSignTreeBlocked } from "@/lib/bullSignClearance";
import { facilitySceneryClear } from "@/lib/northFacilities";
import { onGyroPedestrianSurface } from "@/lib/gyroPads";

const clamp=(v:number)=>Math.max(0,Math.min(1,v));
function rng(seed:number){let s=seed>>>0;return()=>((s=(Math.imul(s,1664525)+1013904223)>>>0)/4294967296);}
const fixtures=[...benches,...entranceSigns,warning];
function clearFixture(x:number,z:number,padding:number){
  return fixtures.every(t=>Math.hypot(x-t.x,z-t.z)>padding);
}
function bankAt(z:number){
  let closest=riverSamples[0];
  for(const p of riverSamples)if(Math.abs(p.z-z)<Math.abs(closest.z-z))closest=p;
  return closest;
}
type Plant={x:number;z:number;size:number;angle:number;type:number};
export function landscape(){
  const rand=rng(71029), trees:TreePlacement[]=[],plants:Plant[]=[];
  // Use a spatial grid so a random grove cannot stack several trunks together.
  const occupied=new Map<string,TreePlacement[]>();
  const cell=6;
  const key=(x:number,z:number)=>Math.floor(x/cell)+","+Math.floor(z/cell);
  function put(x:number,z:number,kind:TreeKind,height:number,radius:number,far=false){
    if(gorgeViewClear(x,z,radius+1)||nearGorgeChannel(x,z,radius+3)||nearGorgeLookout(x,z,radius+2)||nearAirportFootpath(x,z,radius+.75)||onPerimeterFootpath(x,z,radius+.65)||facilitySceneryClear(x,z,3)||onGyroPedestrianSurface(x,z,radius+2)||nearRiver(x,z,WEST_RIVER_BANK_WIDTH+radius+.65)||nearSkywalk(x,z,radius+.8)||nearCountryWestRoad(x,z,radius+1.65)||nearWestAirport(x,z,radius+2.25))return;
    if(Math.abs(z-WEST_EXIT_Z)<7 && x<-RING_EDGE_X && x>-118)return;
    // Broadleaf canopy can arch over the pathway; low conifer branches cannot.
    const trailGap=kind==="fir"||height<6.5?radius*1.1+1.55:2.45;
    if(nearTrail(x,z,trailGap)||!clearFixture(x,z,2.6))return;
    if(TREES.some(t=>Math.hypot(x-t.position[0],z-t.position[2])<radius+1.8))return;
    const ix=Math.floor(x/cell),iz=Math.floor(z/cell);
    for(let dx=-1;dx<=1;dx++)for(let dz=-1;dz<=1;dz++){
      for(const t of occupied.get((ix+dx)+","+(iz+dz))??[]){
        if(Math.hypot(t.x-x,t.z-z)<Math.max(2.7,(t.radius+radius)*.66))return;
      }
    }
    const tree:TreePlacement={x,z,y:gorgeHeight(x,z),kind,height,radius,far,variant:rand()*1000};
    trees.push(tree);const id=key(x,z);const list=occupied.get(id)??[];list.push(tree);occupied.set(id,list);
  }
  // Town-side river strip: small, individually spaced trees with river views.
  // Leave a maintained open verge beside the street and all connector entrances.
  for(let z=-185;z<=49;z+=6.6){
    const p=bankAt(z);
    for(let x=-48;x>=p.x+p.radius+WEST_RIVER_BANK_WIDTH+1;x-=6.8){
      const px=x+(rand()-.5)*2.8,pz=z+(rand()-.5)*3.1;
      if(px>-45 || rand()<.32)continue;
      const kind=rand()<.58?"linden":rand()<.58?"birch":"fir";
      put(px,pz,kind,4.3+rand()*1.7,1.2+rand()*.65);
    }
  }
  // North: Canadian-style evergreen valley, mixed with occasional white birch.
  // Closest rows are detailed, distant hillside stands use lighter tree models.
  for(let z=-202;z>=-486;z-=5.9){
    const p=bankAt(z), left=p.x-71,right=Math.min(53,p.x+112);
    for(let x=left;x<=right;x+=6.1){
      const px=x+(rand()-.5)*4.0,pz=z+(rand()-.5)*3.8;
      if(rand()<.12+.10*Math.sin(px*.08+pz*.06))continue;
      const kind=rand()<.84?"fir":"birch";
      const far=!nearTrail(px,pz,24);
      const h=kind==="fir"?7.5+rand()*6.7:7.0+rand()*3.7;
      put(px,pz,kind,h,kind==="fir"?h*(.19+rand()*.045):1.8+rand()*.7,far);
    }
  }
  // Distant forest follows the northwest bend without filling the river channel.
  for(let z=-491;z>=-602;z-=9){
    const p=bankAt(z);
    for(let x=p.x-46;x<=p.x+63;x+=8.6){
      if(rand()<.12)continue;
      put(x+(rand()-.5)*4,z+(rand()-.5)*4,"fir",10+rand()*7,2.6+rand()*1.5,true);
    }
  }
  // South: mature leafy woodland, bright birch and spreading oaks. The first
  // line begins behind the yellow-pole forecourt, not on the landing stage.
  for(let z=54;z<=195;z+=6.1){
    for(let x=-77;x<=224;x+=6.7){
      const px=x+(rand()-.5)*3.8,pz=z+(rand()-.5)*3.1;
      if(pz<52.5 || rand()<.18)continue;
      const p=bankAt(pz);
      if(px<p.x+p.radius+WEST_RIVER_BANK_WIDTH+1)continue;
      const kind=rand()<.64?"oak":rand()<.70?"birch":"fir";
      const h=kind==="oak"?7+rand()*4:kind==="birch"?6.4+rand()*4:7.2+rand()*3;
      const radius=kind==="oak"?2.3+rand()*1.0:kind==="birch"?1.45+rand()*.70:1.7+rand()*.65;
      const far=!nearTrail(px,pz,17)&&Math.abs(px)>24&&pz>80;
      put(px,pz,kind,h,radius,far);
    }
  }
  // Extend a few low-detail evergreens into the western skyline.
  for(let z=-440;z<195;z+=10){
    for(let x=-370;x<=-280;x+=15){
      if(rand()<.27)continue;
      put(x+rand()*5,z+rand()*5,"fir",10+rand()*7,2.7+rand()*1.2,true);
    }
  }
  // Ferns, grass tufts and leaf litter along the gravel edges. Scatter them
  // outside the walk surface, signs and benches only.
  for(const path of trailPaths){
    let last=path[0];
    for(let i=1;i<path.length-1;i++){
      const p=path[i];if(Math.hypot(p.x-last.x,p.z-last.z)<2.1)continue;last=p;
      const a=path[i-1],b=path[i+1],dx=b.x-a.x,dz=b.z-a.z,len=Math.hypot(dx,dz);
      if(len===0)continue;
      for(const side of [-1,1]){
        const d=1.65+rand()*1.6,x=p.x-dz/len*d*side,z=p.z+dx/len*d*side;
        if(nearGorgeChannel(x,z,2)||nearGorgeLookout(x,z,1.2)||x>-RING_EDGE_X-.6 || nearTrail(x,z,1.8)||nearRiver(x,z,WEST_RIVER_BANK_WIDTH+.55)||
          Math.abs(z-WEST_EXIT_Z)<6.0||!clearFixture(x,z,1.75))continue;
        plants.push({x,z,size:.45+rand()*.65,angle:rand()*Math.PI*2,type:rand()<.65?0:1});
        if(rand()<.23&&!nearTrail(x+.4,z+.3,1.8)&&clearFixture(x+.4,z+.3,1.75))plants.push({x:x+.4,z:z+.3,size:.38+rand()*.28,angle:rand()*6.28,type:1});
      }
    }
  }
  // A few intentional shoreline trees on each rounded corner of the river
  // mouth, after the ordinary forest is placed. Use the shared clearance
  // tests so roots/canopies stay on land and the Skywalk remains clear.
  const cornerCandidates=[
    [[-108,188],[-113,193],[-115,184],[-107,181],[-119,190],[-121,185]],
    [[-57,190],[-53,193],[-59,183],[-50,185],[-47,191],[-55,179],[-44,185],[-48,177]],
  ];
  for(let side=0;side<cornerCandidates.length;side++){
    let added=0;
    for(const [x,z] of cornerCandidates[side]){
      const before=trees.length,kind:TreeKind=added===0?"birch":"oak";
      put(x,z,kind,added===0?7.6:8.7,added===0?1.8:2.35);
      if(trees.length>before)added++;
      if(added===2)break;
    }
  }
  // Carry the north river's evergreen banks beyond the bend to the new
  // mainland seam. Original forest placements keep their existing seed.
  for(let z=-610;z>=-670;z-=8){
    const p=bankAt(z);
    for(let x=p.x-65;x<=p.x+76;x+=8.6){
      if(rand()<.17)continue;
      put(x+(rand()-.5)*4,z+(rand()-.5)*4,"fir",9+rand()*6,2.5+rand()*1.3,true);
    }
  }
  // Fill the approach to the future gorge with mixed mature woodland.
  // The existing clearance and instanced tree models keep the river and
  // gravel walk open without adding new mesh types.
  for(let z=-445;z>=-655;z-=6.8){
    const p=bankAt(z);
    for(const side of [-1,1])for(let d=13;d<=39;d+=7.2){
      const x=p.x+side*(d+(rand()-.5)*3.5),pz=z+(rand()-.5)*3.2;
      if(x<-644||pz<-675||rand()<.12)continue;
      const kind=rand()<.88?"fir":"birch",h=8+rand()*6;
      put(x,pz,kind,h,kind==="fir"?h*.22:2.15,!nearTrail(x,pz,24));
    }
  }
  // The new sign is taller than the old board. Clear any intersecting
  // canopy as well as trunks (including trees behind the sign plane).
  // Filter after generation so the seeded forest stays otherwise intact.
  const signC=Math.cos(goldRushSign.yaw),signS=Math.sin(goldRushSign.yaw);
  return {trees:trees.filter(t=>{
    const dx=t.x-goldRushSign.x,dz=t.z-goldRushSign.z;
    const localX=signC*dx-signS*dz,localZ=signS*dx+signC*dz;
    const edgeX=Math.max(0,Math.abs(localX)-goldRushSignHalfWidth);
    const edgeZ=Math.max(0,Math.abs(localZ)-.25);
    const intersects=Math.hypot(edgeX,edgeZ)<t.radius*(t.kind==="fir"?1.15:1.35)+.45;
    return !intersects&&!returnSignTreeBlocked(t.x,t.z,t.radius);
  }),plants};
}

function groundPlants(plants:Plant[]){
  const pos:number[]=[],colors:number[]=[];
  const tint=new Color();
  for(const {x,z,size,angle,type} of plants){
    const leaves=type===0?6:5;
    for(let i=0;i<leaves;i++){
      const a=angle+i*2.39996,dx=Math.cos(a),dz=Math.sin(a),wx=-dz,wz=dx;
      const reach=size*(type===0?.52:.32),h=size*(type===0?.39:.45);
      const points=[0,.38,.72,1].map(t=>[x+dx*reach*t,gorgeHeight(x,z)+.045+h*Math.sin(t*Math.PI*.65),z+dz*reach*t]);
      tint.set(type===0?["#588444","#72974c","#456d35"][i%3]:["#81924c","#657943"][i%2]);
      for(let j=1;j<points.length;j++){
        const l=points[j-1],r=points[j],width=size*(type===0?.12:.045)*(1-j/points.length);
        const a=[l[0]+wx*width,l[1],l[2]+wz*width],b=[l[0]-wx*width,l[1],l[2]-wz*width],c=[r[0],r[1],r[2]];
        pos.push(...a,...b,...c);for(let k=0;k<3;k++)colors.push(tint.r,tint.g,tint.b);
      }
    }
  }
  const g=new BufferGeometry();g.setAttribute("position",new Float32BufferAttribute(pos,3));g.setAttribute("color",new Float32BufferAttribute(colors,3));g.computeVertexNormals();return g;
}

function mountain(range:Range){
  const [xmin,xmax,zmin,zmax]=range.bounds,nx=Math.ceil((xmax-xmin)/6),nz=Math.ceil((zmax-zmin)/6);
  const height=(x:number,z:number)=>rangeHeight(range,x,z);
  const pos:number[]=[],colors:number[]=[],idx:number[]=[];
  const low=new Color(range.south?"#38513d":"#345447"),high=new Color(range.south?"#627467":"#71868b"),rock=new Color("#8a8e8a"),col=new Color();
  for(let j=0;j<=nz;j++)for(let i=0;i<=nx;i++){
    const x=xmin+(xmax-xmin)*i/nx,z=zmin+(zmax-zmin)*j/nz,y=height(x,z);
    const slope=Math.hypot(height(x+1,z)-height(x-1,z),height(x,z+1)-height(x,z-1))*.5;
    col.copy(low).lerp(high,clamp(y/(range.south?90:150))).lerp(rock,clamp((slope-.67)*.32)*clamp(y/70));
    col.multiplyScalar(.93+.07*Math.sin(x*.19+z*.13)*Math.cos(z*.24));
    pos.push(x,y-.035,z);colors.push(col.r,col.g,col.b);
    if(i&&j){
      const d=j*(nx+1)+i,b=d-(nx+1),a=b-1,c=d-1;
      // Flat range skirts duplicated the ground and projected over open ocean.
      // Do not submit flat triangles, especially the ones on the south coast.
      if(Math.max(pos[a*3+1],pos[c*3+1],pos[b*3+1])>OCEAN_LEVEL+.06)idx.push(a,c,b);
      if(Math.max(pos[b*3+1],pos[c*3+1],pos[d*3+1])>OCEAN_LEVEL+.06)idx.push(b,c,d);
    }
  }
  const g=new BufferGeometry();g.setAttribute("position",new Float32BufferAttribute(pos,3));g.setAttribute("color",new Float32BufferAttribute(colors,3));g.setIndex(clipRaisedTriangles(pos,colors,idx,OCEAN_LEVEL+.06));g.setAttribute("position",new Float32BufferAttribute(pos,3));g.setAttribute("color",new Float32BufferAttribute(colors,3));g.computeVertexNormals();return g;
}
export default function ForestLandscape(){
  const scene=useMemo(landscape,[]), undergrowth=useMemo(()=>groundPlants(scene.plants),[scene]), mountains=useMemo(()=>ranges.map(mountain),[]);
  useEffect(()=>()=>{undergrowth.dispose();mountains.forEach(m=>m.dispose());},[undergrowth,mountains]);
  return <group>
    {mountains.map((g,i)=><mesh key={i} geometry={g} raycast={()=>null}><meshStandardMaterial vertexColors roughness={1}/></mesh>)}
    <TreeScenery trees={scene.trees} groundShade/>
    <mesh geometry={undergrowth} raycast={()=>null}><meshStandardMaterial vertexColors side={DoubleSide} roughness={1}/></mesh>
  </group>;
}

