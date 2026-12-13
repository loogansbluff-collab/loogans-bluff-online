"use client";

import { useEffect, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { Group, Raycaster, Vector2, Vector3 } from "three";
import { useGameStore } from "@/state/gameStore";

type Kind = "pot" | "feeder" | "bin" | "crate" | "barrel" | "utility" | "bench" | "newspaper" | "rocks";
type Prop = { id: string; kind: Kind; x: number; z: number };

// Keep the central passages and every door approach clear.
const PROPS: Prop[] = [
  { id: "barber-pot", kind: "pot", x: -27, z: 33.7 },
  { id: "barber-bench", kind: "bench", x: -21.1, z: 31 },
  { id: "liquor-bin", kind: "bin", x: -19, z: 33.5 },
  { id: "liquor-news", kind: "newspaper", x: -13, z: 33.5 },
  { id: "hardware-crate", kind: "crate", x: -11.1, z: 31 },
  { id: "hardware-barrel", kind: "barrel", x: -4.7, z: 31.5 },
  { id: "pawn-feeder", kind: "feeder", x: 4.7, z: 31.5 },
  { id: "pawn-utility", kind: "utility", x: 11.2, z: 31 },
  { id: "tavern-pot", kind: "pot", x: 13, z: 33.5 },
  { id: "tavern-barrel", kind: "barrel", x: 19.1, z: 31 },
  { id: "gas-bin", kind: "bin", x: 21, z: 33.5 },
  { id: "gas-rocks", kind: "rocks", x: 27.4, z: 31.5 },
];

function Box({ p, s, color }: { p: [number,number,number]; s: [number,number,number]; color: string }) {
  return <mesh position={p}><boxGeometry args={s}/><meshStandardMaterial color={color} roughness={0.85}/></mesh>;
}
function Cylinder({ p, top, bottom, h, color }: { p: [number,number,number]; top:number; bottom:number; h:number; color:string }) {
  return <mesh position={p}><cylinderGeometry args={[top,bottom,h,16]}/><meshStandardMaterial color={color} roughness={0.85}/></mesh>;
}
function Shape({ kind }: { kind: Kind }) {
  switch(kind) {
    case "pot": return <>
      <Cylinder p={[0,.22,0]} top={.29} bottom={.19} h={.44} color="#a65d3e"/>
      <Cylinder p={[0,.43,0]} top={.30} bottom={.30} h={.08} color="#b76b48"/>
      <Cylinder p={[0,.48,0]} top={.25} bottom={.25} h={.02} color="#48362b"/>
      {[-.15,0,.15].map((x,i)=><group key={x} position={[x,0,(i%2)*.09]}><Cylinder p={[0,.65,0]} top={.014} bottom={.018} h={.34} color="#427347"/><mesh position={[0,.84,0]}><sphereGeometry args={[.105,10,8]}/><meshStandardMaterial color={["#f0bd46","#b94b7c","#f1e0cb"][i]}/></mesh></group>)}
    </>;
    case "feeder": return <>
      <Cylinder p={[0,.09,0]} top={.23} bottom={.28} h={.18} color="#66645d"/>
      <Cylinder p={[0,.77,0]} top={.045} bottom={.055} h={1.5} color="#694b35"/>
      <Box p={[0,1.45,0]} s={[.58,.07,.46]} color="#a47b4b"/>
      <Box p={[0,1.62,0]} s={[.32,.32,.28]} color="#bd9a65"/>
      <mesh position={[0,1.88,0]} rotation={[0,Math.PI/4,0]}><coneGeometry args={[.43,.29,4]}/><meshStandardMaterial color="#654032"/></mesh>
    </>;
    case "bin": return <>
      <Cylinder p={[0,.37,0]} top={.28} bottom={.23} h={.74} color="#47534e"/>
      <Cylinder p={[0,.76,0]} top={.31} bottom={.31} h={.08} color="#343e3a"/>
      <Box p={[0,.83,0]} s={[.18,.06,.07]} color="#262c29"/>
    </>;
    case "crate": return <>
      <Box p={[0,.3,0]} s={[.64,.6,.57]} color="#987047"/>
      {[-.22,0,.22].map(y=><Box key={y} p={[0,.3+y,.291]} s={[.64,.035,.025]} color="#65472e"/>)}
      {[-.26,.26].map(x=><Box key={x} p={[x,.3,.315]} s={[.075,.6,.05]} color="#b18b5c"/>)}
    </>;
    case "barrel": return <>
      <Cylinder p={[0,.39,0]} top={.29} bottom={.29} h={.78} color="#80563b"/>
      {[.12,.64].map(y=><Cylinder key={y} p={[0,y,0]} top={.31} bottom={.31} h={.065} color="#454a49"/>)}
      <Cylinder p={[0,.79,0]} top={.27} bottom={.27} h={.035} color="#a47b53"/>
    </>;
    case "utility": return <><Box p={[0,.07,0]} s={[.55,.14,.45]} color="#6e726c"/><Box p={[0,.48,0]} s={[.44,.8,.34]} color="#697b70"/><Box p={[.12,.55,.18]} s={[.055,.12,.035]} color="#303b36"/></>;
    case "bench": return <>
      {[-.29,.29].map(z=><Box key={z} p={[0,.22,z]} s={[.32,.44,.07]} color="#454947"/>)}
      <Box p={[0,.45,0]} s={[.34,.09,.85]} color="#a27a50"/>
      <Box p={[-.17,.69,0]} s={[.075,.27,.85]} color="#a27a50"/>
      {[-.33,.33].map(z=><Box key={z} p={[-.17,.55,z]} s={[.055,.48,.055]} color="#454947"/>)}
    </>;
    case "newspaper": return <><Box p={[0,.4,0]} s={[.46,.8,.38]} color="#b18b38"/><Box p={[0,.54,.2]} s={[.35,.25,.025]} color="#35434b"/><Box p={[0,.54,.22]} s={[.23,.13,.01]} color="#d7d3c2"/><Box p={[0,.35,.21]} s={[.15,.035,.025]} color="#333b3c"/></>;
    case "rocks": return <>{[[-.18,.13,0],[.12,.18,.07],[.03,.1,-.18]].map((p,i)=><mesh key={i} position={p as [number,number,number]} scale={[1,.75,1]}><dodecahedronGeometry args={[.17+i*.025,0]}/><meshStandardMaterial color="#85817a"/></mesh>)}</>;
  }
}

const MATCH: Record<Kind, { character: string; side: -1 | 1 }> = {
  crate: { character: "larry", side: -1 },
  bench: { character: "larry", side: -1 },
  barrel: { character: "larry", side: 1 },
  utility: { character: "barry", side: -1 },
  newspaper: { character: "barry", side: -1 },
  bin: { character: "barry", side: 1 },
  pot: { character: "garry", side: -1 },
  rocks: { character: "garry", side: -1 },
  feeder: { character: "garry", side: 1 },
};

export default function MainStreetProps() {
  const root = useRef<Group>(null);
  const { camera, scene } = useThree();
  const shaking = useRef(new Map<Group, number>());
  useEffect(() => {
    const ray = new Raycaster();
    const center = new Vector2(0, 0);
    const origin = new Vector3();
    const direction = new Vector3();
    const onImpact = (event: Event) => {
      const state = useGameStore.getState();
      if (state.mode !== "street" || !root.current) return;
      const detail = (event as CustomEvent<{ character: string; side: -1 | 1 }>).detail;
      if (!detail || detail.character !== state.testCharacter) return;
      camera.updateMatrixWorld();
      ray.setFromCamera(center, camera);
      ray.far = 2.8;
      const hits = ray.intersectObjects(root.current.children, true);
      // A small aim allowance helps with low objects, especially on touch screens.
      let target: Group | undefined;
      if (hits.length) {
        let node = hits[0].object;
        while (node.parent && node.parent !== root.current) node = node.parent;
        if (node instanceof Group && node.parent === root.current) target = node;
      }
      if (!target) {
        camera.getWorldPosition(origin);
        camera.getWorldDirection(direction);
        let best = 0.94;
        for (const child of root.current.children) {
          if (!(child instanceof Group)) continue;
          const offset = child.position.clone().add(new Vector3(0, 0.5, 0)).sub(origin);
          const distance = offset.length();
          if (distance > 2.5 || distance < 0.01) continue;
          const score = offset.normalize().dot(direction);
          if (score > best) { best = score; target = child; }
        }
      }
      if (!target) return;
      const prop = PROPS.find(p => p.id === target?.name);
      if (!prop) return;
      const match = MATCH[prop.kind];
      if (match.character !== detail.character || match.side !== detail.side) return;
      // Check line of sight against the actual town, not the separate HUD scene.
      camera.getWorldPosition(origin);
      const aim = hits.length ? hits[0].point.clone() : target.position.clone().add(new Vector3(0, 0.5, 0));
      direction.copy(aim).sub(origin);
      const distance = direction.length();
      if (distance > 2.8 || distance < 0.01) return;
      ray.set(origin, direction.normalize());
      ray.far = Math.max(0, distance - 0.025);
      const obstruction = ray.intersectObjects(scene.children, true).some(hit => {
        let node: typeof hit.object | null = hit.object;
        while (node) { if (node === target) return false; node = node.parent; }
        return hit.object.visible;
      });
      if (!obstruction) shaking.current.set(target, 0);
    };
    window.addEventListener("loogans-tool-impact", onImpact);
    return () => window.removeEventListener("loogans-tool-impact", onImpact);
  }, [camera, scene]);
  useFrame((_, delta) => {
    for (const [group, elapsed] of shaking.current) {
      const t = elapsed + Math.min(delta, 0.1);
      const fade = Math.max(0, 1 - t / 0.65);
      group.rotation.z = Math.sin(t * 36) * 0.13 * fade;
      group.rotation.x = Math.cos(t * 30) * 0.055 * fade;
      if (t >= 0.65) {
        group.rotation.set(0, 0, 0);
        shaking.current.delete(group);
      } else shaking.current.set(group, t);
    }
  });
  return <group ref={root} name="main-street-search-prototypes">{PROPS.map(prop=><group key={prop.id} name={prop.id} position={[prop.x,0,prop.z]}><Shape kind={prop.kind}/></group>)}</group>;
}
