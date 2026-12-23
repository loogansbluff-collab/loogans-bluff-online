"use client";

import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import { BackSide, BufferGeometry, Color, Float32BufferAttribute, Group, IcosahedronGeometry } from "three";

const gradient = `
  varying float altitude;
  void main() {
    altitude = normalize(position).y;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
  }`;
const skyColor = `
  varying float altitude;
  void main() {
    float h = clamp(altitude, 0., 1.);
    vec3 blue = mix(vec3(.55,.86,1.), vec3(.055,.43,1.), smoothstep(0.,.42,h));
    gl_FragColor = vec4(mix(blue, vec3(.018,.20,.76), smoothstep(.32,1.,h)),1.);
    #include <colorspace_fragment>
  }`;

// Batch all the faceted puffs into one mesh. Fixed placement prevents jumps
// when changing between the aerial and walking cameras.
function cloudBank() {
  const puff = new IcosahedronGeometry(1, 1);
  const { position, normal } = puff.attributes;
  const vertices: number[] = [];
  const colors: number[] = [];
  const shade = new Color("#c5ddfa");
  const white = new Color("#ffffff");
  const color = new Color();
  let seed = 784;
  const random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  for (const [count, elevation, spread] of [[17, .09, .13], [11, .34, .22], [8, .68, .24], [5, 1.05, .25], [1, 1.48, 0]]) {
    for (let i = 0; i < count; i++) {
      const angle = (i + random() * .45) * Math.PI * 2 / count + elevation * 3;
      const height = elevation + random() * spread;
      const radius = 128 * Math.cos(height);
      const scale = .62 + random() * .6;
      const sin = Math.sin(angle), cos = Math.cos(angle);
      const peak = random() * 6 - 3;
      // Turn the higher banks so their silhouettes vary when viewed from below.
      const turn = height > .6 ? Math.sin(angle * 7 + height) * 1.2 : 0;
      const c = Math.cos(turn), s = Math.sin(turn);
      for (const [offset, lift, width, tall, depth] of [
        [0, 0, 15, 2.6, 6], [-8, 1.4, 6, 3.4, 5], [7, 1.6, 6, 4, 5],
        [peak, 3, 7, 4 + random() * 3, 6],
      ]) {
        for (let j = 0; j < position.count; j++) {
          const across = (offset + position.getX(j) * width) * scale;
          const along = (position.getZ(j) * depth + offset * lift * .24 + lift * 1.4) * scale;
          const x = across * c - along * s;
          const z = radius + across * s + along * c;
          const y = 128 * Math.sin(height) + (lift + position.getY(j) * tall) * scale;
          vertices.push(x * cos + z * sin, y, z * cos - x * sin);
          const light = .76 + normal.getY(j) * .65 - normal.getX(j) * .12;
          color.copy(shade).lerp(white, Math.min(1, Math.max(0, light)));
          colors.push(color.r, color.g, color.b);
        }
      }
    }
  }
  puff.dispose();
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute(vertices, 3));
  geometry.setAttribute("color", new Float32BufferAttribute(colors, 3));
  return geometry;
}

export default function DaySky() {
  const sky = useRef<Group>(null);
  const clouds = useMemo(cloudBank, []);
  useFrame(({ camera }, delta) => {
    if (!sky.current) return;
    sky.current.position.copy(camera.position);
    sky.current.rotation.y += Math.min(delta, .1) * .006;
  });
  return (
    <group ref={sky}>
      <mesh renderOrder={-100} raycast={() => null}>
        <sphereGeometry args={[170, 48, 32]} />
        <shaderMaterial side={BackSide} depthWrite={false} vertexShader={gradient} fragmentShader={skyColor} />
      </mesh>
      <mesh geometry={clouds} renderOrder={-99} raycast={() => null}>
        <meshBasicMaterial vertexColors depthWrite={false} toneMapped={false} />
      </mesh>
    </group>
  );
}
