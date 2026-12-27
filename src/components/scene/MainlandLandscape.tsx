"use client";

import { useEffect,useMemo } from "react";
import { BufferGeometry,Color,Float32BufferAttribute } from "three";
import TreeScenery,{type TreePlacement} from "./TreeScenery";
import { isMainlandExtension,mainlandBlend,mainlandHeight,mainlandSurfaceHeight,mainlandWoodland,mainlandX,mainlandZ,inletTerrainColumns,inletTerrainRows,inletGridX } from "@/lib/mainlandTerrain";
import { westInletCoastX,WORLD_SCENERY_EDGE } from "@/lib/ocean";
import { inGoldInsert } from "@/lib/goldTrailBounds";
import { inWestTerrain } from "@/lib/westHighway";
import { inGorgeBounds,GORGE_RIDGE_POINTS } from "@/lib/northGorge";
import { forestMountainHeight } from "@/lib/forestTerrain";

export function mainlandGeometry(){
  const pos:number[]=[],colors:number[]=[],indices:number[]=[];
  const original=new Color("#314a35"),forest=new Color("#34543a"),grass=new Color("#78934c"),
    shaded=new Color("#50734d"),distant=new Color("#59786c"),col=new Color();
  const nx=mainlandX.length;
  for(let j=0;j<mainlandZ.length;j++)for(let i=0;i<nx;i++){
    const x=mainlandX[i],z=mainlandZ[j],y=mainlandHeight(x,z);
    const woods=mainlandWoodland(x,z),blend=mainlandBlend(x,z);
    const patch=.5+.5*Math.sin(x*.019+z*.013+Math.sin(z*.018));
    col.copy(grass).lerp(shaded,patch*.55).lerp(forest,woods*.93);
    col.lerp(distant,Math.min(.73,Math.max(0,Math.hypot(x,z)-750)/2400));
    col.lerp(original,1-blend);
    pos.push(x,y,z);colors.push(col.r,col.g,col.b);
    if(i&&j&&isMainlandExtension((x+mainlandX[i-1])/2,(z+mainlandZ[j-1])/2)&&!inGorgeBounds((x+mainlandX[i-1])/2,(z+mainlandZ[j-1])/2)&&!inWestTerrain((x+mainlandX[i-1])/2,(z+mainlandZ[j-1])/2)&&!inGoldInsert((x+mainlandX[i-1])/2,(z+mainlandZ[j-1])/2)){
      const d=j*nx+i,b=d-nx,a=b-1,c=d-1;
      indices.push(a,c,b,b,c,d);
    }
  }
  // Additional soft green headland behind the original coastal mountain gap.
  // The coastline follows the exact same trapezoid sections as the ocean.
  const coastCols=inletTerrainColumns,coastRows=inletTerrainRows;
  const edge=WORLD_SCENERY_EDGE,offset=pos.length/3,nc=coastCols.length;
  for(let j=0;j<coastRows.length;j++)for(let i=0;i<nc;i++){
    const [z,shoreX]=coastRows[j],x=inletGridX(coastCols[i],shoreX);
    const y=mainlandHeight(x,z),woods=mainlandWoodland(x,z),blend=mainlandBlend(x,z);
    const patch=.5+.5*Math.sin(x*.019+z*.013+Math.sin(z*.018));
    col.copy(grass).lerp(shaded,patch*.55).lerp(forest,woods*.93);
    col.lerp(distant,Math.min(.73,Math.max(0,Math.hypot(x,z)-750)/2400));
    col.lerp(original,1-blend);
    pos.push(x,y,z);colors.push(col.r,col.g,col.b);
    if(i&&j){const d=offset+j*nc+i,b=d-nc,a=b-1,c=d-1;indices.push(a,c,b);if(shoreX>-edge)indices.push(b,c,d);}
  }
  const g=new BufferGeometry();
  g.setAttribute("position",new Float32BufferAttribute(pos,3));
  g.setAttribute("color",new Float32BufferAttribute(colors,3));
  g.setIndex(indices);g.computeVertexNormals();g.computeBoundingSphere();return g;
}
export function mainlandTrees(){
  let seed=82072;
  const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  const trees:TreePlacement[]=[];
  // Actual lightweight, instanced woodland in the near and middle distance.
  // Farther hills use colour patches rather than thousands of extra objects.
  for(let z=-1450;z<180;z+=17)for(let x=-1700;x<1100;x+=17){
    const px=x+(rand()-.5)*12,pz=z+(rand()-.5)*12;
    if(inGoldInsert(px,pz)||inGorgeBounds(px,pz)||inWestTerrain(px,pz)||!isMainlandExtension(px,pz)||mainlandBlend(px,pz)<.035)continue;
    const y=mainlandSurfaceHeight(px,pz),woods=mainlandWoodland(px,pz);
    if(y<.5||forestMountainHeight(px,pz)>y+1||rand()>woods*.70)continue;
    const height=6+rand()*7;
    trees.push({x:px,z:pz,y:y-.18,kind:"fir",height,radius:height*.22,far:true,variant:rand()*1000});
  }
  // Scatter the same low-detail firs over the new west inlet headland.
  // Leave the coast and clear meadow patches open, just like the airport hills.
  for(let z=210;z<=1240;z+=23)for(let x=-2350;x<=-660;x+=23){
    const px=x+(rand()-.5)*16,pz=z+(rand()-.5)*16;
    if(!isMainlandExtension(px,pz)||px>westInletCoastX(pz)-15||Math.hypot(px,pz)>2350)continue;
    const y=mainlandSurfaceHeight(px,pz),woods=mainlandWoodland(px,pz);
    if(y<1.5||rand()>.13+woods*.52)continue;
    const height=6+rand()*7;
    trees.push({x:px,z:pz,y:y-.15,kind:"fir",height,radius:height*.22,far:true,variant:rand()*1000});
  }
  // Fill the wilderness just beyond the unfinished ridge trail, preserving
  // the existing gorge and reserving a clear corridor for a later trail.
  const end=GORGE_RIDGE_POINTS[GORGE_RIDGE_POINTS.length-1];
  for(let x=end.x-125;x<=end.x+85;x+=13)for(let z=end.z-125;z<=end.z-10;z+=13){
    const px=x+(rand()-.5)*6,pz=z+(rand()-.5)*6;
    if(inGoldInsert(px,pz)||inGorgeBounds(px,pz)||!isMainlandExtension(px,pz)||Math.abs(px-end.x)<10||trees.some(t=>Math.hypot(t.x-px,t.z-pz)<6))continue;
    const y=mainlandSurfaceHeight(px,pz),h=8+rand()*6;
    trees.push({x:px,z:pz,y:y-.09,height:h,radius:h*.21,kind:"fir",far:true,variant:rand()*1000});
  }
  return trees;
}
export default function MainlandLandscape(){
  const ground=useMemo(mainlandGeometry,[]),trees=useMemo(mainlandTrees,[]);
  useEffect(()=>()=>ground.dispose(),[ground]);
  return <group>
    <mesh geometry={ground} raycast={()=>null}><meshStandardMaterial vertexColors roughness={1}/></mesh>
    <TreeScenery trees={trees} tileSize={256}/>
  </group>;
}
