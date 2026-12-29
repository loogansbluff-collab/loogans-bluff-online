"use client";

import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import { forestWeather, enchantedForestBlend, ADVENTURE_END_Z, smoothStep } from "@/lib/southAdventure";
import { westWeather } from "@/lib/westHighway";
import { westLightningVisual } from "@/lib/westStormLightning";
import { useGameStore } from "@/state/gameStore";
import { BackSide, BufferGeometry, Color, Float32BufferAttribute, Group, IcosahedronGeometry, ShaderMaterial } from "three";

const gradient = `
  varying vec3 skyRay;
  void main() {
    skyRay = mat3(modelMatrix) * position;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
    gl_Position.z=gl_Position.w*.999999;
  }`;
const mountainClouds = `
  float mountainHash(vec2 p){return fract(sin(dot(p,vec2(137.4,271.9)))*43758.5453);}
  float mountainNoise(vec2 p){
    vec2 i=floor(p), f=fract(p);f=f*f*(3.-2.*f);
    return mix(mix(mountainHash(i),mountainHash(i+vec2(1.,0.)),f.x),
      mix(mountainHash(i+vec2(0.,1.)),mountainHash(i+vec2(1.,1.)),f.x),f.y);
  }
  float mountainFbm(vec2 p){
    float v=0.,a=.54;
    for(int i=0;i<5;i++){v+=a*mountainNoise(p);p=p*2.04+vec2(4.7,1.9);a*=.48;}
    return v;
  }
  vec3 mountainOvercast(vec3 ray,float time){
    // Ray-based mapping is continuous at the zenith and around the horizon;
    // the layers drift overhead rather than revealing a blue opening.
    vec2 p=ray.xz/(.58+max(0.,ray.y));
    float broad=mountainFbm(p*4.1+vec2(time*.021,-time*.010));
    float middle=mountainFbm(p*8.2+vec2(-time*.015,time*.009)+vec2(3.8,7.2));
    float billow=smoothstep(.22,.80,broad*.65+middle*.35);
    float folds=pow(max(0.,1.-abs(middle-.49)*2.),2.);
    vec3 slate=mix(vec3(.022,.024,.028),vec3(.102,.107,.115),billow);
    slate*=.76+.20*folds+.12*max(0.,ray.y);
    float cycle=mod(time,23.);
    float flash=smoothstep(0.,.07,cycle)*(1.-smoothstep(.13,.32,cycle));
    // Lightning briefly brightens the existing cloud texture, without
    // clearing the overcast or exposing the ordinary daytime sky.
    return slate+vec3(.10,.105,.12)*flash*(.45+.55*billow);
  }
`;

const skyColor = `
  varying vec3 skyRay;
  uniform float uTime;
  uniform float uForest;
  uniform float uEnchanted;
  uniform float uDeepForest;
  uniform float uWest; uniform float uOvercast;
  uniform float uWestFlash; uniform vec3 uWestLightningColor;
  float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
  float noise2(vec2 p){
    vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
    return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);
  }
  float fbm(vec2 p){
    float v=0., a=.5;
    for(int i=0;i<5;i++){v+=a*noise2(p);p=p*2.04+vec2(3.2,8.1);a*=.5;}
    return v;
  }
  ${mountainClouds}
  void main() {
    vec3 ray = normalize(skyRay);
    float h = clamp(ray.y, 0., 1.);
    vec3 blue = mix(vec3(.55,.86,1.), vec3(.055,.43,1.), smoothstep(0.,.42,h));
    vec3 day = mix(blue, vec3(.018,.20,.76), smoothstep(.32,1.,h));
    // North is -Z and west is -X. Fix the sun to compass bearing 292.5°.
    vec3 sun = normalize(vec3(-.92388, .083, -.38268));
    float d = length(ray - sun);
    float dusk = smoothstep(-.15, .85, dot(ray.xz, sun.xz)) * (1. - smoothstep(.02,.42,h));
    vec3 horizon = mix(vec3(1.,.36,.095),vec3(.98,.18,.20),smoothstep(.01,.15,h));
    horizon = mix(horizon,vec3(.28,.12,.44),smoothstep(.10,.33,h));
    vec3 sky = mix(day, horizon, dusk);
    sky = mix(sky, vec3(1.,.68,.24), .8 * exp(-6.5*d));
    sky += vec3(.32,.18,.045) * exp(-22.*d);
    float aa = max(.0008, fwidth(d));
    sky = mix(sky, vec3(1.,.94,.63), 1. - smoothstep(.032-aa,.032+aa,d));
    // A distant storm stays fixed on the southern horizon; the northwest
    // sunset and ordinary daytime sky remain untouched.
    float south=smoothstep(.32,.86,ray.z)*(1.-smoothstep(.47,.8,h))*(1.-uWest);
    vec2 uv=vec2(atan(ray.x, max(.001,ray.z)),h);
    float cloud=fbm(uv*vec2(7.,12.)+vec2(uTime*.015,0.));
    float bank=smoothstep(.26,.58,cloud+.24*(1.-h));
    vec3 storm=mix(vec3(.14,.20,.29),vec3(.39,.43,.49),cloud);
    sky=mix(sky,storm,south*(.58+.42*bank));
    // A brief forked flash, not a full-screen strobe.
    float cycle=mod(uTime,23.);
    float flash=smoothstep(0.,.07,cycle)*(1.-smoothstep(.13,.32,cycle));
    float boltX=-.19+.12*sin(floor(uTime/23.)*2.17);
    float zig=boltX+.02*sin(h*70.)+.011*sin(h*145.);
    float bolt=1.-smoothstep(.0015,.005,abs(uv.x-zig));
    bolt*=smoothstep(.025,.05,h)*(1.-smoothstep(.36,.40,h));
    float fork=1.-smoothstep(.001,.003,abs(uv.x-zig-(.24-h)*.4));
    fork*=smoothstep(.05,.085,h)*(1.-smoothstep(.19,.23,h));
    sky+=south*flash*(vec3(.19,.21,.28)*exp(-11.*abs(uv.x-boltX))+vec3(.85,.89,1.)*max(bolt,fork*.8));
    vec3 grey=mix(vec3(.43,.48,.53),vec3(.72,.76,.79),mountainFbm(ray.xz*5.+vec2(uTime*.005,0.)));
    sky=mix(sky,grey,uOvercast);
    sky+=uWestLightningColor*uWestFlash*uOvercast*.13;
    if(uForest>.0001)sky=mix(sky,mountainOvercast(ray,uTime),smoothstep(0.,1.,uForest));
    if(uEnchanted>.0001){
      vec3 night=mix(vec3(.018,.042,.065),vec3(.008,.011,.032),smoothstep(0.,.8,h));
      float veil=fbm(ray.xz*5.+vec2(uTime*.008,ray.y*3.));
      night+=vec3(.032,.020,.060)*smoothstep(.35,.8,veil);
      vec2 starUV=vec2(atan(ray.x,ray.z),ray.y)*vec2(94.,90.);
      float starSeed=hash(floor(starUV));
      float star=(1.-smoothstep(.07,.24,length(fract(starUV)-.5)))*step(mix(.974,.930,uDeepForest),starSeed)*smoothstep(.035,.27,h);
      night+=vec3(.42,.62,.83)*star*(.7+.3*sin(uTime*1.1+starSeed*300.))*(1.+.35*uDeepForest);
      sky=mix(sky,night,uEnchanted);
    }
    gl_FragColor = vec4(sky,1.);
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
      const height = Math.max(.165, elevation + random() * spread);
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
  const drift = useRef<Group>(null);
  const stormMaterial = useRef<ShaderMaterial>(null);
  const daylightCloudMaterial = useRef<ShaderMaterial>(null);
  const forestBlend = useRef(0),enchantedBlend=useRef(0),westBlend=useRef(0);
  const uniforms = useMemo(() => ({uTime:{value:0},uForest:{value:0},uEnchanted:{value:0},uDeepForest:{value:0},uWest:{value:0},uOvercast:{value:0},uWestFlash:{value:0},uWestLightningColor:{value:new Color("#ff9145")}}),[]);
  const cloudUniforms=useMemo(()=>({uForest:{value:0},uTime:{value:0},uWestCloud:{value:1},uWest:{value:0}}),[]);
  const clouds = useMemo(cloudBank, []);
  useFrame(({ camera, clock }, delta) => {
    if (!sky.current) return;
    sky.current.position.copy(camera.position);
    // R3F copies uniform objects into ShaderMaterial. Always update the
    // actual material uniforms, not the initial React prop objects.
    const gameMode=useGameStore.getState().mode;
    const weather=(gameMode==="street"||gameMode==="flight")
      ? forestWeather(camera.position.x,camera.position.z) : 0;
    // Let the overcast settle ahead of the heaviest rainfall.
    const west=westWeather(camera.position.x);
    const wanted=Math.min(1,weather*2)*(1-west.west);
    westBlend.current+=(west.overcast-westBlend.current)*Math.min(1,delta*2);
    forestBlend.current+=(wanted-forestBlend.current)*Math.min(1,delta*3);
    enchantedBlend.current+=(((gameMode==="street"||gameMode==="flight")?enchantedForestBlend(camera.position.x,camera.position.z):0)-enchantedBlend.current)*Math.min(1,delta*2.5);
    const blend=Math.max(forestBlend.current,enchantedBlend.current);
    for (const material of [stormMaterial.current,daylightCloudMaterial.current]) {
      if (!material) continue;
      material.uniforms.uTime.value=clock.elapsedTime;
      material.uniforms.uForest.value=blend;
    }
    if(stormMaterial.current){
      stormMaterial.current.uniforms.uEnchanted.value=enchantedBlend.current;
      stormMaterial.current.uniforms.uDeepForest.value=enchantedBlend.current*smoothStep((camera.position.z-(ADVENTURE_END_Z-38))/27);
      stormMaterial.current.uniforms.uWest.value=west.west;
      stormMaterial.current.uniforms.uOvercast.value=westBlend.current;
      stormMaterial.current.uniforms.uWestFlash.value=westLightningVisual.flash;
      (stormMaterial.current.uniforms.uWestLightningColor.value as Color).set(westLightningVisual.color);
    }
    if(daylightCloudMaterial.current){
      daylightCloudMaterial.current.uniforms.uWestCloud.value=1-westBlend.current;
      daylightCloudMaterial.current.uniforms.uWest.value=west.west;
    }
    if (drift.current) {
      // At full overcast, only the continuous storm-cloud dome remains.
      drift.current.visible=blend<.985&&westBlend.current<.985;
      drift.current.rotation.y += Math.min(delta, .1) * .006;
    }
  });
  return (
    <group ref={sky}>
      <mesh renderOrder={-100} raycast={() => null}>
        <sphereGeometry args={[170, 48, 32]} />
        <shaderMaterial ref={stormMaterial} uniforms={uniforms} side={BackSide} depthWrite={false} vertexShader={gradient} fragmentShader={skyColor} />
      </mesh>
      <group ref={drift}>
      <mesh geometry={clouds} renderOrder={-99} raycast={() => null}>
        <shaderMaterial ref={daylightCloudMaterial} vertexColors transparent depthWrite={false} toneMapped={false} uniforms={cloudUniforms}
          vertexShader={`varying vec3 vTint; varying vec3 vRay; void main(){vTint=color;vRay=mat3(modelMatrix)*position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_Position.z=gl_Position.w*.999998;}`}
          fragmentShader={`uniform float uForest; uniform float uTime; uniform float uWestCloud; uniform float uWest; varying vec3 vTint; varying vec3 vRay; ${mountainClouds}
          void main(){vec3 r=normalize(vRay);float s=smoothstep(.30,.88,r.z)*(1.-smoothstep(.45,.75,r.y))*(1.-uWest);vec3 cloud=mix(vTint,vTint*vec3(.32,.37,.47),s);
          if(uForest>.0001)cloud=mix(cloud,mountainOvercast(r,uTime),smoothstep(0.,1.,uForest));
          gl_FragColor=vec4(cloud,mix(uWestCloud,1.,uForest));
          #include <colorspace_fragment>
          }`} />
      </mesh>
      </group>
    </group>
  );
}

