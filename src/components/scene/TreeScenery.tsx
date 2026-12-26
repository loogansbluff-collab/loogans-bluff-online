"use client";

import { useEffect, useLayoutEffect, useMemo, useRef } from "react";
import { BufferGeometry, Color, CylinderGeometry, Float32BufferAttribute, IcosahedronGeometry, InstancedMesh, Matrix4, Object3D, Quaternion, Vector3 } from "three";

import { registerFlightTrees } from "@/lib/flightSceneObstacles";

export type TreeKind = "linden" | "oak" | "birch" | "fir";
export type TreePlacement = {x:number;z:number;y?:number;height:number;radius:number;kind:TreeKind;yaw?:number;far?:boolean;variant?:number};

type V = [number,number,number];
const up=new Vector3(0,1,0);
const fract=(n:number)=>n-Math.floor(n);
const hash=(x:number)=>fract(Math.sin(x*127.1+311.7)*43758.5453);

// One normalized, vertex-coloured model per species and detail tier.
// Bark, tapering branches and irregular leaf masses are baked together,
// then instanced. No per-tree React nodes or wind update callbacks.
export function treeModel(kind:TreeKind,far:boolean){
  const p:number[]=[],c:number[]=[],n:number[]=[];
  const tint=new Color(), base=new Color();
  const matrix=new Matrix4(), normal=new Vector3(), point=new Vector3();
  const temp=new Object3D();
  function add(g:BufferGeometry,at:V,scale:V,color:string,rough=0,rotation?:Quaternion){
    const plain=g.index?g.toNonIndexed():g, ps=plain.attributes.position,ns=plain.attributes.normal;
    temp.position.set(...at);temp.scale.set(...scale);temp.quaternion.copy(rotation??new Quaternion());temp.updateMatrix();matrix.copy(temp.matrix);
    base.set(color);
    for(let j=0;j<ps.count;j++){
      const x=ps.getX(j),y=ps.getY(j),z=ps.getZ(j);
      const h=hash(x*3.83+y*9.37+z*18.13);
      const bump=1+rough*(h-.5);
      point.set(x*bump,y*bump,z*bump).applyMatrix4(matrix);
      p.push(point.x,point.y,point.z);
      normal.set(ns.getX(j)/scale[0],ns.getY(j)/scale[1],ns.getZ(j)/scale[2]).applyQuaternion(temp.quaternion).normalize();
      n.push(normal.x,normal.y,normal.z);
      tint.copy(base).multiplyScalar(.83+.25*h+.09*Math.max(0,y));c.push(tint.r,tint.g,tint.b);
    }
    if(plain!==g)plain.dispose();g.dispose();
  }
  function branch(a:V,b:V,r0:number,r1:number,bark:string){
    const start=new Vector3(...a),end=new Vector3(...b),delta=end.clone().sub(start);
    const q=new Quaternion().setFromUnitVectors(up,delta.clone().normalize());
    add(new CylinderGeometry(r1,r0,delta.length(),far?5:7),start.clone().lerp(end,.5).toArray() as V,[1,1,1],bark,0,q);
  }
  const birch=kind==="birch";
  const bark=birch?"#b7b2a0":kind==="fir"?"#77604a":"#75604a";
  if(kind==="fir"){
    branch([0,0,0],[.035,.97,.014],.10,.012,bark);
    // Uneven drooping branch whorls, not stacked perfectly straight cones.
    const levels=far?3:6, sides=far?7:10;
    for(let k=0;k<levels;k++){
      const t=k/(levels-1),y=.20+t*.59,w=(1-t*.77)*(1-.035*Math.sin(k*2.7));
      const low=y-.035,high=Math.min(1,y+(far?.42:.32)-t*.12), cx=.045*Math.sin(k*2.8),cz=.025*Math.cos(k*1.7);
      const palette=["#315d42","#406e48","#2c553d","#4d7650"];
      const col=new Color(palette[k%palette.length]);
      for(let i=0;i<sides;i++){
        const angle=(j:number)=>j*Math.PI*2/sides+k*.57;
        const ring=(j:number,inner:boolean):V=>{
          const a=angle(j),r=w*(.83+.17*hash(j+13*k))*(inner?.64:1);
          return [cx+Math.cos(a)*r,inner?low+.055:low+(.018*hash(j+7*k)),cz+Math.sin(a)*r];
        };
        const a=ring(i,false),b=ring(i+1,false),a2=ring(i,true),b2=ring(i+1,true);
        const faces:V[][]=far?[[b,a,[cx,high,cz]],[a,b,[cx,low+.035,cz]]]:[[b,a,[cx,high,cz]],[a,b,a2],[a2,b,b2],[a2,b2,[cx,low+.075,cz]]];
        for(const tri of faces){
          const va=new Vector3(...tri[0]),vb=new Vector3(...tri[1]),vc=new Vector3(...tri[2]);
          const no=vb.clone().sub(va).cross(vc.clone().sub(va)).normalize();
          tint.copy(col).multiplyScalar(.79+.37*hash(i+11*k)+.12*Math.max(0,no.y));
          for(const v of tri){p.push(...v);n.push(no.x,no.y,no.z);c.push(tint.r,tint.g,tint.b);}
        }
      }
    }
  }else{
    const street=kind==="linden",crown=street?.75:birch?.79:.69;
    const r=birch?.068:street?.09:.12;
    branch([0,0,0],[.018,crown+.08,-.015],r,.025,bark);
    const palette=birch?["#638842","#85a851","#547c3c"]:street?["#42763e","#5d9046","#75994c"]:["#436e35","#63863d","#749447"];
    const count=far?5:7;
    for(let j=0;j<count;j++){
      const angle=j*2.399963, a=.39+.27*hash(j+21),bx=Math.cos(angle)*a,bz=Math.sin(angle)*a;
      const y=crown+(.10*hash(j+12)-.045);
      if(!far) branch([.008,crown-(street?.15:.25),0],[bx,y+.03,bz],r*.45,r*.075,bark);
      const wide=(birch?.39:.50)*(.82+.28*hash(j+7));
      const tall=(street?.17:birch?.20:.22)*(1+.2*hash(j+2));
      add(new IcosahedronGeometry(1,far?0:1),[bx,y,bz],[wide,tall,wide*(.88+.2*hash(j+17))],palette[j%3],.30);
    }
    add(new IcosahedronGeometry(1,far?0:1),[.04,crown+.12,-.03],[.51,street?.15:.18,.47],palette[1],.28);
    if(birch&&!far){
      for(let k=0;k<6;k++){
        const a=k*2.4,y=.13+k*.085,radius=r*(1-y*.69);
        const mark=new Quaternion().setFromAxisAngle(up,a);
        add(new IcosahedronGeometry(1,0),[Math.cos(a)*radius,y,Math.sin(a)*radius],[.011,.009,.041],"#685f50",0,mark);
      }
    }
  }
  const geo=new BufferGeometry();
  geo.setAttribute("position",new Float32BufferAttribute(p,3));
  geo.setAttribute("normal",new Float32BufferAttribute(n,3));
  geo.setAttribute("color",new Float32BufferAttribute(c,3));
  geo.computeBoundingSphere();
  return geo;
}

function InstanceTile({geometry,trees}:{geometry:BufferGeometry;trees:TreePlacement[]}){
  const ref=useRef<InstancedMesh>(null);
  useLayoutEffect(()=>{
    const mesh=ref.current;if(!mesh)return;
    const dummy=new Object3D(),color=new Color();
    trees.forEach((tree,i)=>{
      const v=tree.variant??(tree.x*13.43+tree.z*17.12);
      dummy.position.set(tree.x,tree.y??0,tree.z);
      dummy.rotation.set(0,tree.yaw??hash(v)*Math.PI*2,0);
      dummy.scale.set(tree.radius,tree.height,tree.radius*(.90+.16*hash(v+1)));
      dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix);
      const brightness=.87+.22*hash(v+3);
      color.setRGB(brightness*(.97+.06*hash(v+4)),brightness,brightness*(.95+.07*hash(v+5)));
      mesh.setColorAt(i,color);
    });
    mesh.instanceMatrix.needsUpdate=true;if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true;
    mesh.computeBoundingBox();mesh.computeBoundingSphere();
  },[geometry,trees]);
  return <instancedMesh ref={ref} args={[geometry,undefined,trees.length]} raycast={()=>null}>
    <meshStandardMaterial vertexColors roughness={.94}/>
  </instancedMesh>;
}

// Small soft canopy shadows, baked onto flat grass and gravel instead of
// enabling costly real-time shadow maps across the whole world.
function canopyShade(trees:TreePlacement[]){
  const vertices:number[]=[],rgba:number[]=[];
  const dark=new Color("#192d27");
  for(const t of trees){
    if(t.far||(t.y??0)>.05)continue;
    const x=t.x-.38*t.radius,z=t.z-.24*t.radius,r=t.radius*1.12;
    const rings=[0,.48,1],alphas=[.22,.16,0],sides=12;
    const add=(angle:number,ring:number)=>{
      const d=r*rings[ring];
      vertices.push(x+Math.cos(angle)*d,.051,z+Math.sin(angle)*d*.86);
      rgba.push(dark.r,dark.g,dark.b,alphas[ring]);
    };
    for(let j=0;j<sides;j++){
      const a=j*Math.PI*2/sides,b=(j+1)*Math.PI*2/sides;
      add(a,0);add(b,1);add(a,1);
      add(a,1);add(b,1);add(a,2);
      add(a,2);add(b,1);add(b,2);
    }
  }
  const g=new BufferGeometry();g.setAttribute("position",new Float32BufferAttribute(vertices,3));g.setAttribute("color",new Float32BufferAttribute(rgba,4));return g;
}

export default function TreeScenery({trees,tileSize=128,groundShade=false}:{trees:TreePlacement[];tileSize?:number;groundShade?:boolean}){
  const {models,tiles}=useMemo(()=>{
    const models=new Map<string,BufferGeometry>(),tiles=new Map<string,{model:string;trees:TreePlacement[]}>();
    for(const t of trees){
      const model=t.kind+":"+Boolean(t.far);
      if(!models.has(model))models.set(model,treeModel(t.kind,Boolean(t.far)));
      const id=model+":"+Math.floor(t.x/tileSize)+":"+Math.floor(t.z/tileSize);
      let tile=tiles.get(id);if(!tile){tile={model,trees:[]};tiles.set(id,tile);}
      tile.trees.push(t);
    }
    return {models,tiles};
  },[trees,tileSize]);
  useLayoutEffect(()=>registerFlightTrees(trees),[trees]);
  const shade=useMemo(()=>groundShade?canopyShade(trees):null,[groundShade,trees]);
  useEffect(()=>()=>models.forEach(g=>g.dispose()),[models]);
  useEffect(()=>()=>shade?.dispose(),[shade]);
  return <group>{shade&&<mesh geometry={shade} raycast={()=>null}><meshBasicMaterial vertexColors transparent depthWrite={false} polygonOffset polygonOffsetFactor={-1}/></mesh>}{Array.from(tiles,([id,tile])=><InstanceTile key={id} geometry={models.get(tile.model)!} trees={tile.trees}/>)}</group>;
}
