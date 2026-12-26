"use client";

import { useEffect, useMemo, useRef } from "react";
import { useWorldFrame } from "@/lib/useWorldFrame";
import { BufferGeometry, Float32BufferAttribute, ShaderMaterial, Vector3 } from "three";
import Bridge from "@/components/scene/Bridge";
import CountryWest from "@/components/scene/CountryWest";
import NorthGorge from "@/components/scene/NorthGorge";
import { bridgeJunction, trailWidth } from "@/lib/riverTrail";
import { BRIDGE_WALK_CENTER, BRIDGE_WALK_LIFT, BRIDGE_WALK_OUTER, BRIDGE_WALK_INNER } from "@/lib/bridgeWalkDimensions";
import { WEST_WALK_FAR_X, WEST_WALK_TOWN_X } from "@/lib/bridgePedestrian";
import { WEST_BRIDGE_WEST_X, WEST_BRIDGE_EAST_X } from "@/lib/westWorld";
import {
  riverSurfaceSections,
  WEST_APPROACH_END_X,
  WEST_APPROACH_START_X,
  WEST_APPROACH_WIDTH,
  WEST_EXIT_Z,
  WEST_FAR_TRAIL_END_X,
  WEST_FAR_TRAIL_START_X,
  WEST_FAR_TRAIL_WIDTH,
} from "@/lib/westWorld";

type StripPoint = {
  left: Vector3;
  right: Vector3;
};

function makeStripGeometry(points: StripPoint[], y: number) {
  const positions: number[] = [];
  const indices: number[] = [];

  points.forEach((point) => {
    positions.push(point.left.x, y, point.left.z);
    positions.push(point.right.x, y, point.right.z);
  });

  for (let i = 0; i < points.length - 1; i += 1) {
    const a = i * 2;
    const b = a + 1;
    const c = a + 2;
    const d = a + 3;
    indices.push(a, c, b, b, c, d);
  }

  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute(positions, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

const WATER_VERTEX_SHADER = `
  attribute float distanceAlong;
  varying float vDistance;
  varying vec3 vWorldPosition;

  void main() {
    vec4 worldPosition = modelMatrix * vec4(position, 1.0);
    vDistance = distanceAlong;
    vWorldPosition = worldPosition.xyz;
    gl_Position = projectionMatrix * viewMatrix * worldPosition;
  }
`;

const WATER_FRAGMENT_SHADER = `
  uniform float uTime;
  varying float vDistance;
  varying vec3 vWorldPosition;

  void main() {
    float flow = vDistance * 0.23 + uTime * 1.25;
    float rippleA = sin(flow + vWorldPosition.x * 0.55);
    float rippleB = sin(flow * 1.7 - vWorldPosition.x * 0.34 + uTime * 0.32);
    float ripple = smoothstep(1.15, 1.82, rippleA + rippleB);

    vec3 deepWater = vec3(0.075, 0.22, 0.29);
    vec3 riverBlue = vec3(0.11, 0.34, 0.41);
    vec3 highlight = vec3(0.34, 0.58, 0.62);

    float broadVariation = 0.5 + 0.5 * sin(vWorldPosition.z * 0.045 + uTime * 0.12);
    vec3 baseColor = mix(deepWater, riverBlue, 0.42 + broadVariation * 0.12);
    vec3 color = mix(baseColor, highlight, ripple * 0.26);

    // Break the warm reflection into short facets as the water moves.
    vec2 view = normalize(cameraPosition.xz - vWorldPosition.xz + vec2(.00001));
    float alignment = max(0., dot(view, vec2(.92388,.38268)));
    float facets = sin(vWorldPosition.z * 9. + vWorldPosition.x * 3. + uTime * 2.);
    float sparkle = smoothstep(.4, 1.6, facets + rippleA * .7 + rippleB * .45);
    color = mix(color, vec3(.88,.37,.16), .32 * pow(alignment, 5.));
    color = mix(color, vec3(1.,.81,.39), pow(alignment, 43.) * (.18 + .82 * sparkle));
    // The lake's own animated water is drawn immediately below the final
    // river reach. Ease into it naturally without changing the upstream flow.
    float backedAlpha = mix(.96, 1., smoothstep(134., 142., vWorldPosition.z));
    float alpha = backedAlpha * (1. - smoothstep(151., 192., vWorldPosition.z));
    if (alpha < .001) discard;
    gl_FragColor = vec4(color, alpha);
  }
`;

export default function WestWorld() {
  const waterMaterialRef = useRef<ShaderMaterial>(null);
  // One continuous L-shaped terrain mesh, with shared vertices at the
  // former western tile boundaries. Matches the existing town ground at y=0.
  const westGround = useMemo(() => {
    const g=new BufferGeometry();
    g.setAttribute("position",new Float32BufferAttribute([
      -648,0,-680, -198,0,-680, 198,0,-680,
      -648,0,-386, -198,0,-386, 198,0,-386,
      -648,0,198, -198,0,198,
    ],3));
    g.setIndex([0,3,1,1,3,4,1,4,2,2,4,5,3,6,4,4,6,7]);
    g.computeVertexNormals();return g;
  },[]);
  useEffect(()=>()=>westGround.dispose(),[westGround]);
  const approachLength = WEST_APPROACH_START_X - WEST_APPROACH_END_X;
  const approachCenterX = (WEST_APPROACH_START_X + WEST_APPROACH_END_X) / 2;
  // Start the yellow line beyond the ring-road pedestrian crossing.
  const crossingClearance = 1.31;
  const trailCrossingGap = trailWidth/2;
  const approachPaint = [[WEST_APPROACH_END_X,bridgeJunction.x-trailCrossingGap],[bridgeJunction.x+trailCrossingGap,WEST_APPROACH_START_X-crossingClearance]];
  const centerPaint:number[]=[];
  for(const [a,b] of approachPaint){
    const points=[a,...[bridgeJunction.x-trailCrossingGap-.55,bridgeJunction.x+trailCrossingGap+.55].filter(x=>x>a&&x<b),b];
    const half=(x:number)=>.045*Math.min(1,Math.max(0,(Math.abs(x-bridgeJunction.x)-trailCrossingGap)/.55));
    for(let i=1;i<points.length;i++){
      const l=points[i-1],h=points[i],f=half(l),g=half(h),z=WEST_EXIT_Z,y=.0585;
      centerPaint.push(l,y,z-f,l,y,z+f,h,y,z+g,l,y,z-f,h,y,z+g,h,y,z-g);
    }
  }
  const farTrailLength = WEST_FAR_TRAIL_START_X - WEST_FAR_TRAIL_END_X;
  const farTrailCenterX = (WEST_FAR_TRAIL_START_X + WEST_FAR_TRAIL_END_X) / 2;

  const { waterGeometry, westBankGeometry, eastBankGeometry } = useMemo(() => {
    const water:StripPoint[]=riverSurfaceSections.map(s=>({left:s.left,right:s.right}));
    const westBank:StripPoint[]=riverSurfaceSections.map(s=>({left:s.westOuter,right:s.left}));
    const eastBank:StripPoint[]=riverSurfaceSections.map(s=>({left:s.right,right:s.eastOuter}));
    const distances=riverSurfaceSections.flatMap(s=>[s.distance,s.distance]);
    const waterGeometry=makeStripGeometry(water,0.02);
    waterGeometry.setAttribute("distanceAlong",new Float32BufferAttribute(distances,1));
    return {
      waterGeometry,
      westBankGeometry: makeStripGeometry(westBank, 0.035),
      eastBankGeometry: makeStripGeometry(eastBank, 0.035),
    };
  }, []);

  useWorldFrame((state) => {
    if (waterMaterialRef.current) {
      waterMaterialRef.current.uniforms.uTime.value = state.clock.elapsedTime;
    }
  });

  return (
    <group>
      <mesh geometry={westGround}>
        <meshStandardMaterial color="#314a35" />
      </mesh>

      <mesh position={[approachCenterX, 0.024, WEST_EXIT_Z]}>
        <boxGeometry args={[approachLength, 0.045, WEST_APPROACH_WIDTH]} />
        <meshStandardMaterial color="#53575a" roughness={0.95} />
      </mesh>

      <mesh position={[farTrailCenterX, 0.024, WEST_EXIT_Z]}>
        <boxGeometry args={[farTrailLength, 0.045, WEST_FAR_TRAIL_WIDTH]} />
        <meshStandardMaterial color="#53575a" roughness={0.95} />
      </mesh>

      {/* Solid to the bridge, then a short no-passing run before the straight. */}
      <mesh>
        <bufferGeometry><bufferAttribute attach="attributes-position" args={[new Float32Array(centerPaint),3]}/></bufferGeometry>
        <meshStandardMaterial color="#ffc548" flatShading />
      </mesh>
      <mesh position={[WEST_FAR_TRAIL_START_X - 2.5, 0.053, WEST_EXIT_Z]}>
        <boxGeometry args={[5, 0.011, 0.09]} />
        <meshStandardMaterial color="#ffc548" />
      </mesh>
      {Array.from({ length: 3 }, (_, i) => {
        const spacing = (farTrailLength - 5) / 3;
        const x = WEST_FAR_TRAIL_START_X - 5 - (i + 0.5) * spacing;
        return (
          <mesh key={i} position={[x, 0.053, WEST_EXIT_Z]}>
            <boxGeometry args={[spacing * 0.56, 0.011, 0.09]} />
            <meshStandardMaterial color="#ffc548" />
          </mesh>
        );
      })}

      {/* Landings run outside the driving deck. Leave the existing gravel
          river-trail crossing open, then meet the town-side sidewalk. */}
      {[[WEST_WALK_FAR_X,WEST_BRIDGE_WEST_X],[WEST_BRIDGE_EAST_X,bridgeJunction.x-trailWidth/2],[bridgeJunction.x+trailWidth/2,WEST_WALK_TOWN_X]].map(([from,to],i)=><mesh key={i} position={[(from+to)/2,(.0465+BRIDGE_WALK_LIFT)/2,WEST_EXIT_Z+BRIDGE_WALK_CENTER]}>
        <boxGeometry args={[to-from,.0465+BRIDGE_WALK_LIFT,BRIDGE_WALK_OUTER-BRIDGE_WALK_INNER]}/>
        <meshStandardMaterial color="#bcbab1" roughness={.93}/>
      </mesh>)}
      <CountryWest />

      <mesh geometry={waterGeometry}>
        <shaderMaterial
          ref={waterMaterialRef}
          vertexShader={WATER_VERTEX_SHADER}
          fragmentShader={WATER_FRAGMENT_SHADER}
          uniforms={{ uTime: { value: 0 } }}
          polygonOffset polygonOffsetUnits={-2}
          transparent
          depthWrite={false}
        />
      </mesh>
      <mesh geometry={westBankGeometry}>
        <meshStandardMaterial color="#6a5b3d" roughness={0.9} />
      </mesh>
      <mesh geometry={eastBankGeometry}>
        <meshStandardMaterial color="#6a5b3d" roughness={0.9} />
      </mesh>

      <NorthGorge />
      <Bridge />
    </group>
  );
}
