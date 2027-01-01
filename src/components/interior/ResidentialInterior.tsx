"use client";
import { useEffect,useMemo,useRef,useState } from "react";
import { useFrame,useThree } from "@react-three/fiber";
import { Box3,Group,Ray,Vector3 } from "three";
import { useGameStore,GUEST_COLLECTION_NOTICE_MS } from "@/state/gameStore";
import { residentialSource,type ResidentialPilot } from "@/data/residentialPreview";
import { COLLECTIBLE_SHAKE_MS,collectibleShakeOffset } from "@/lib/collectibleShake";
import { westPropertyNames } from "@/data/westPropertyNames";
import { item } from "./mainStreetItems";
import MainStreetProp from "./MainStreetProp";
import { NewInteriorControls } from "./NewShopInterior";
import { Sign } from "./ShopSearch";

type Vec=[number,number,number];
type Piece={p:Vec;s:Vec;c:string;solid?:boolean};
const foundThisPreview=new Set<string>();
function pieces(p:ResidentialPilot):Piece[]{
  const w=p.wood,f=p.fabric;
  return [
    // Sofa and cushions, bed, dining table and chairs, country kitchen and sideboard.
    {p:[-3.9,.4,1.3],s:[1.55,.8,2.7],c:f,solid:true},
    {p:[-4.6,.95,1.3],s:[.23,.9,2.7],c:f,solid:true},
    ...[-1,1].map(n=>({p:[-3.9,.7,1.3+n*1.23] as Vec,s:[1.55,.7,.23] as Vec,c:f,solid:true})),
    {p:[-2.9,.31,-4.75],s:[2.75,.62,2],c:w,solid:true},
    {p:[-2.9,.68,-4.75],s:[2.65,.2,1.93],c:"#f0e9db",solid:true},
    {p:[-2.9,.81,-5.43],s:[1.85,.17,.42],c:"#faf5e9"},
    {p:[-2.9,.81,-4.34],s:[2.62,.14,1.05],c:f},
    {p:[2.9,.45,-4.78],s:[3.4,.9,1.65],c:w,solid:true},
    {p:[2.9,.94,-4.78],s:[3.4,.13,1.65],c:"#d3c6ab"},
    {p:[3.85,.41,-2.5],s:[1.85,.82,.95],c:w,solid:true},
    {p:[2.75,.48,.3],s:[1.6,.96,1.45],c:w,solid:true},
    {p:[2.75,.99,.3],s:[1.8,.12,1.6],c:"#c6a477"},
    {p:[2.75,.38,1.55],s:[.75,.76,.7],c:w,solid:true},
    {p:[2.75,.86,1.85],s:[.75,.8,.13],c:w},
    {p:[2.75,.38,-.98],s:[.75,.76,.7],c:w,solid:true},
    {p:[2.75,.86,-1.28],s:[.75,.8,.13],c:w},
    {p:[0,.016,.6],s:[2.2,.024,3.8],c:p.fabric},
    {p:[-4.9,1.85,-.2],s:[.08,1.3,1.95],c:"#a5d0e4"},
    {p:[4.9,1.95,.7],s:[.08,1.18,1.7],c:"#a5d0e4"},
    {p:[-.6,2.3,-5.88],s:[1.05,.67,.07],c:"#536d78"},
    {p:[0,2.85,0],s:[.72,.13,.72],c:"#ffe6a9"},
  ];
}
export default function ResidentialInterior({pilot}:{pilot:ResidentialPilot}){
  const {camera}=useThree();
  const [tally,setTally]=useState(()=>pilot.targets.filter(t=>foundThisPreview.has(residentialSource(pilot.lot,t.character))).length);
  const furniture=useMemo(()=>pieces(pilot),[pilot]);
  const targets=useMemo(()=>pilot.targets.map(t=>item(t.model,t.name,"",t.toolSide===-1?"Q":"G",t.position,t.size,t.turn??0)),[pilot]);
  const obstacles=useMemo(()=>furniture.filter(p=>p.solid).map(p=>new Box3().setFromCenterAndSize(new Vector3(...p.p),new Vector3(...p.s))),[furniture]);
  const target=useRef(-1),groups=useRef<(Group|null)[]>([]),shake=useRef(new Map<number,number>());
  const ray=useMemo(()=>new Ray(),[]),hit=useMemo(()=>new Vector3(),[]);
  const blocked=(x:number,z:number)=>[...obstacles,...targets.map(t=>t.box)].some(({min,max})=>x>min.x-.32&&x<max.x+.32&&z>min.z-.32&&z<max.z+.32);
  useFrame(()=>{
    const now=performance.now();
    for(const [i,start] of shake.current){const elapsed=now-start;groups.current[i]?.position.set(...collectibleShakeOffset(elapsed));if(elapsed>=COLLECTIBLE_SHAKE_MS)shake.current.delete(i);}
    ray.origin.copy(camera.position);camera.getWorldDirection(ray.direction);
    let closest=3.65,index=-1;
    for(const box of obstacles)if(ray.intersectBox(box,hit))closest=Math.min(closest,hit.distanceTo(ray.origin));
    targets.forEach((t,i)=>{if(ray.intersectBox(t.box,hit)){const d=hit.distanceTo(ray.origin);if(d<closest){closest=d;index=i;}}});
    target.current=index;
  });
  useEffect(()=>{
    const impact=(event:Event)=>{
      if(!(event instanceof CustomEvent)||useGameStore.getState().mode!=="interior")return;
      const i=target.current,t=pilot.targets[i];if(!t)return;
      const {character,side}=event.detail??{};
      if(character!==useGameStore.getState().testCharacter||(side!==1&&side!==-1))return;
      shake.current.set(i,performance.now());
      if(character!==t.character||side!==t.toolSide)return;
      const id=residentialSource(pilot.lot,t.character),already=foundThisPreview.has(id);
      foundThisPreview.add(id);setTally(pilot.targets.filter(t=>foundThisPreview.has(residentialSource(pilot.lot,t.character))).length);
      useGameStore.setState({collectionNotice:(already?"Already found in this preview: ":"Preview discovery: ")+t.name+" — no points saved.",guestCollectionNoticeUntil:Date.now()+GUEST_COLLECTION_NOTICE_MS});
    };
    window.addEventListener("loogans-interior-impact",impact);return()=>window.removeEventListener("loogans-interior-impact",impact);
  },[pilot]);
  const box=(p:Vec,s:Vec,c:string,key:string|number)=><mesh key={key} position={p}><boxGeometry args={s}/><meshStandardMaterial color={c} roughness={.9}/></mesh>;
  return <>
    <ambientLight intensity={.85}/><pointLight position={[0,2.75,0]} intensity={22} distance={15} decay={2} color="#fff1d7"/>
    <NewInteriorControls blocked={blocked}/>
    {box([0,-.06,0],[10,.12,12],pilot.floor,"floor")}
    {box([0,1.5,-5.95],[10,3,.1],pilot.wall,"back")}
    {box([-4.95,1.5,0],[.1,3,12],pilot.wall,"left")}
    {box([4.95,1.5,0],[.1,3,12],pilot.wall,"right")}
    {box([-2.95,1.5,5.95],[4.1,3,.1],pilot.wall,"fl")}
    {box([2.95,1.5,5.95],[4.1,3,.1],pilot.wall,"fr")}
    {box([0,2.65,5.95],[1.8,.7,.1],pilot.wall,"header")}
    {box([0,3.05,0],[10,.1,12],"#e9e2d4","ceiling")}
    {box([0,1.15,6.02],[1.8,2.3,.1],pilot.wood,"door")}
    <group position={[0,2.55,5.86]} rotation={[0,Math.PI,0]}><Sign title="EXIT" line="WALK OUT OR PRESS R" width={1.8}/></group>
    <group position={[0,2.5,-5.86]}><Sign title={westPropertyNames[pilot.lot-1]} line={tally+" OF 3 PREVIEW FINDS"} width={3.4}/></group>
    {furniture.map((p,i)=>box(p.p,p.s,p.c,i))}
    {targets.map((t,i)=><group key={i} ref={g=>{groups.current[i]=g}}><MainStreetProp item={t} active={false} searched={false}/></group>)}
  </>;
}
