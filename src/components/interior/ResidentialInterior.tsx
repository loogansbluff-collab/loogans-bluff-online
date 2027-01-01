"use client";
import { useEffect,useMemo,useRef,useState } from "react";
import { useFrame,useThree } from "@react-three/fiber";
import { Box3,Group,Ray,Vector3,CanvasTexture,SRGBColorSpace,RepeatWrapping } from "three";
import { useGameStore,GUEST_COLLECTION_NOTICE_MS } from "@/state/gameStore";
import { residentialSource,type ResidentialPilot } from "@/data/residentialPreview";
import { COLLECTIBLE_SHAKE_MS,collectibleShakeOffset } from "@/lib/collectibleShake";
import { nextResidentialJoke } from "@/data/residentialHumour";
import DoorwayMessage from "@/components/scene/DoorwayMessage";
import CeilingDisc from "./fixtures/CeilingDisc";
import { item } from "./mainStreetItems";
import MainStreetProp from "./MainStreetProp";
import { NewInteriorControls } from "./NewShopInterior";


type Vec=[number,number,number];
type Piece={p:Vec;s:Vec;c:string;solid?:boolean};
const foundThisPreview=new Set<string>();
function pieces(p:ResidentialPilot):Piece[]{
  const w=p.wood,f=p.fabric;
  return [
    // Upholstered sofa: separate seat, back and arms; no coplanar overlapping faces.
    {p:[-3.92,.26,1.3],s:[1.48,.48,2.7],c:w,solid:true},
    {p:[-3.88,.56,1.3],s:[1.28,.16,2.16],c:f,solid:true},
    {p:[-4.58,.95,1.3],s:[.23,.92,2.38],c:f,solid:true},
    ...[-1,1].map(n=>({p:[-3.88,.71,1.3+n*1.24] as Vec,s:[1.37,.46,.24] as Vec,c:f,solid:true})),
    ...[-1,1].flatMap(x=>[-1,1].map(z=>({p:[-3.92+x*.52,.065,1.3+z*1.1] as Vec,s:[.13,.13,.13] as Vec,c:w}))),
    // Bed, mattress, pillow and quilt; separate upper faces.
    {p:[-2.9,.31,-4.75],s:[2.75,.62,2],c:w,solid:true},
    {p:[-2.9,.69,-4.75],s:[2.65,.16,1.93],c:"#f0e9db",solid:true},
    {p:[-2.9,.835,-5.43],s:[1.85,.17,.42],c:"#faf5e9"},
    {p:[-2.9,.84,-4.34],s:[2.62,.14,1.05],c:f},
    {p:[-2.9,.87,-5.78],s:[2.72,.83,.12],c:w,solid:true},
    // Kitchen worktop, separate cabinet faces and handles.
    {p:[2.9,.43,-4.78],s:[3.4,.86,1.65],c:w,solid:true},
    {p:[2.9,.93,-4.78],s:[3.44,.14,1.72],c:"#d3c6ab",solid:true},
    ...[-1,0,1].flatMap(n=>[
      {p:[2.9+n*1.08,.46,-3.93] as Vec,s:[1.02,.7,.045] as Vec,c:f},
      {p:[2.9+n*1.08+.33,.52,-3.885] as Vec,s:[.045,.17,.045] as Vec,c:"#bfa475"}
    ]),
    // Sideboard: original target height retained.
    {p:[3.85,.37,-2.5],s:[1.85,.74,.95],c:w,solid:true},
    {p:[3.85,.78,-2.5],s:[1.89,.08,.98],c:"#b3916e",solid:true},
    ...[-1,1].flatMap(n=>[
      {p:[3.85+n*.45,.39,-2.008] as Vec,s:[.82,.59,.035] as Vec,c:f},
      {p:[3.85+n*.45,.43,-1.977] as Vec,s:[.15,.045,.035] as Vec,c:"#c2a77c"}
    ]),
    // Dining table has legs and clearance; collision uses tabletop footprint.
    {p:[2.75,.99,.3],s:[1.8,.12,1.6],c:"#c6a477",solid:true},
    ...[-1,1].flatMap(x=>[-1,1].map(z=>({p:[2.75+x*.71,.465,.3+z*.60] as Vec,s:[.13,.93,.13] as Vec,c:w}))),
    ...[-1,1].flatMap(n=>{
      const z=.3+n*1.27;
      return [
        {p:[2.75,.49,z] as Vec,s:[.75,.11,.70] as Vec,c:f,solid:true},
        {p:[2.75,.84,z+n*.32] as Vec,s:[.69,.60,.105] as Vec,c:w,solid:true},
        ...[-1,1].flatMap(x=>[-1,1].map(a=>({p:[2.75+x*.30,.22,z+a*.27] as Vec,s:[.085,.44,.085] as Vec,c:w}))),
      ];
    }),
    {p:[0,.016,.6],s:[2.2,.024,3.8],c:p.fabric},
    // Baseboards stop at the actual doorway; no duplicate wall surfaces.
    {p:[-4.84,.10,0],s:[.08,.20,11.65],c:w},
    {p:[4.84,.10,0],s:[.08,.20,11.65],c:w},
    {p:[0,.10,-5.84],s:[9.70,.2,.08],c:w},
    ...[-1,1].map(n=>({p:[n*2.9,.1,5.84] as Vec,s:[3.8,.20,.08] as Vec,c:w})),
    // Picture moved clear of the ceiling and doorway.
    {p:[0,2.1,-5.84],s:[1.20,.80,.06],c:w},
    {p:[0,2.1,-5.795],s:[1.04,.64,.025],c:"#536d78"}
  ];
}
export default function ResidentialInterior({pilot}:{pilot:ResidentialPilot}){
  const {camera}=useThree();
  const [exitLines]=useState(()=>nextResidentialJoke(pilot.lot,"exit"));
  const floorMap=useMemo(()=>{
    const canvas=document.createElement("canvas");canvas.width=canvas.height=256;const ctx=canvas.getContext("2d")!;
    ctx.fillStyle=pilot.floor;ctx.fillRect(0,0,256,256);
    for(let i=0;i<5;i++){ctx.fillStyle=i%2?"#ffffff11":"#0000000f";ctx.fillRect(0,i*51,256,51);ctx.fillStyle="#20160e55";ctx.fillRect(0,i*51,256,2);ctx.fillRect(i%2?135:13,i*51,2,51);}
    const map=new CanvasTexture(canvas);map.colorSpace=SRGBColorSpace;map.wrapS=map.wrapT=RepeatWrapping;map.repeat.set(3,6);return map;
  },[pilot.floor]);
  useEffect(()=>()=>floorMap.dispose(),[floorMap]);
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
      foundThisPreview.add(id);
      useGameStore.setState({collectionNotice:(already?"Already found in this preview: ":"Preview discovery: ")+t.name+" — no points saved.",guestCollectionNoticeUntil:Date.now()+GUEST_COLLECTION_NOTICE_MS});
    };
    window.addEventListener("loogans-interior-impact",impact);return()=>window.removeEventListener("loogans-interior-impact",impact);
  },[pilot]);
  const box=(p:Vec,s:Vec,c:string,key:string|number)=><mesh key={key} position={p}><boxGeometry args={s}/><meshStandardMaterial color={c} roughness={.9}/></mesh>;
  return <>
    <ambientLight intensity={.85}/>
    <CeilingDisc position={[0,2.89,0]} radius={.36} emissiveColor="#fff1d7" lightColor="#fff1d7" intensity={22} distance={15}/>
    <NewInteriorControls blocked={blocked}/>
    {box([0,-.06,0],[10,.12,12],pilot.floor,"floor")}
    <mesh position={[0,.003,0]} rotation={[-Math.PI/2,0,0]}><planeGeometry args={[9.8,11.8]}/><meshStandardMaterial map={floorMap} roughness={.9}/></mesh>
    {box([0,1.5,-5.95],[10,3,.1],pilot.wall,"back")}
    {box([-4.95,1.5,0],[.1,3,12],pilot.wall,"left")}
    {box([4.95,1.5,0],[.1,3,12],pilot.wall,"right")}
    {box([-2.95,1.5,5.95],[4.1,3,.1],pilot.wall,"fl")}
    {box([2.95,1.5,5.95],[4.1,3,.1],pilot.wall,"fr")}
    {box([0,2.65,5.95],[1.8,.7,.1],pilot.wall,"header")}
    {box([0,3.05,0],[10,.1,12],"#e9e2d4","ceiling")}
    <mesh position={[0,1.15,6.02]}><planeGeometry args={[1.8,2.3]}/><meshBasicMaterial color="#080e1b" side={2} toneMapped={false}/></mesh>
    <DoorwayMessage kind="exit" customLines={exitLines} position={[0,1.5,5.99]} rotation={[0,Math.PI,0]} width={1.78}/>
    {[-1,1].map(n=><group key={n} position={[n*4.885,1.85,n===1?.7:-.2]} rotation={[0,-n*Math.PI/2,0]}>
      {box([0,0,0],[1.95,1.30,.045],"#778f9c","frame")}
      {box([0,0,.032],[1.72,1.08,.024],"#a5d0e4","glass")}
      {box([0,0,.053],[.065,1.08,.035],pilot.wood,"mullion")}
      {box([0,0,.054],[1.72,.065,.035],pilot.wood,"cross")}
      {box([0,-.63,.085],[2.02,.07,.22],pilot.wood,"sill")}
    </group>)}
    {furniture.map((p,i)=>box(p.p,p.s,p.c,i))}
    {targets.map((t,i)=><group key={i} ref={g=>{groups.current[i]=g}}><MainStreetProp item={t} active={false} searched={false}/></group>)}
  </>;
}
