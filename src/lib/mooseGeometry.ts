import { ExtrudeGeometry, Shape, SphereGeometry, CylinderGeometry, Matrix4, Quaternion, Vector3, BufferGeometry, Float32BufferAttribute } from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

export type MooseVec=[number,number,number];
type Part={geometry:BufferGeometry;color:string};
export const MOOSE_COAT="#503827",MOOSE_SHOULDER="#493124",MOOSE_LEG="#82715a",MOOSE_ANTLER="#b9a382";
const sphere=new SphereGeometry(1,18,12);
const up=new Vector3(0,1,0);
function oval(color:string,p:MooseVec,s:MooseVec,angle=0):Part{
 const geometry=sphere.clone();
 geometry.scale(...s);geometry.rotateX(angle);geometry.translate(...p);
 return {geometry,color};
}
function tapered(color:string,a:MooseVec,b:MooseVec,ra:number,rb:number):Part{
 const av=new Vector3(...a),bv=new Vector3(...b),delta=bv.clone().sub(av);
 const geometry=new CylinderGeometry(rb,ra,delta.length(),10,1);
 const q=new Quaternion().setFromUnitVectors(up,delta.normalize());
 geometry.applyMatrix4(new Matrix4().makeRotationFromQuaternion(q));
 geometry.translate(...av.add(bv).multiplyScalar(.5).toArray());
 return {geometry,color};
}
// An irregular, unified palm with distinct pointed tines, rather than an oval
// plate on a stalk. This outline is sculpted in x/y, then curved in depth.
export const mooseAntlerOutline:readonly [number,number][]=[
 [0,-.055],[.16,-.03],[.27,.03],[.39,.08],[.48,.12],
 [.57,.045],[.71,.055],[.655,.17],[.76,.20],[.93,.17],[.89,.275],
 [1.075,.32],[.94,.37],[.89,.41],[1.045,.54],[.88,.505],[.79,.48],
 [.84,.69],[.72,.62],[.64,.53],[.62,.755],[.52,.60],[.48,.47],
 [.39,.64],[.34,.47],[.35,.34],[.23,.44],[.25,.26],[.16,.16],[0,.065]
];
export function makeMooseAntlerGeometry(){
 const shape=new Shape();mooseAntlerOutline.forEach(([x,y],i)=>i?shape.lineTo(x,y):shape.moveTo(x,y));shape.closePath();
 const g=new ExtrudeGeometry(shape,{depth:.065,bevelEnabled:true,bevelSegments:3,steps:1,bevelSize:.018,bevelThickness:.014,curveSegments:1});
 const p=g.attributes.position,n=g.attributes.normal;
 for(let i=0;i<p.count;i++){
  const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
  // Palms sweep backward and shallowly cup; the ends rise out of the beam.
  p.setXYZ(i,x*.88,y*.75,z-.032 + x*.12 + y*.22 + .075*Math.sin(x*Math.PI));
  const nx=n.getX(i),ny=n.getY(i),nz=n.getZ(i),slope=.12+.075*Math.PI*Math.cos(x*Math.PI);
  const normal=new Vector3((nx-slope*nz)/.88,(ny-.22*nz)/.75,nz).normalize();n.setXYZ(i,normal.x,normal.y,normal.z);
 }
 p.needsUpdate=true;n.needsUpdate=true;g.computeBoundingBox();g.computeBoundingSphere();return g;
}
function merged(parts:Part[]){
 const buckets=new Map<string,BufferGeometry[]>();
 for(const part of parts){
  const list=buckets.get(part.color)??[];
  const g=part.geometry.index?part.geometry.toNonIndexed():part.geometry;
  list.push(g);buckets.set(part.color,list);
  if(g!==part.geometry)part.geometry.dispose();
 }
 return Array.from(buckets,([color,geometries])=>{
  const geometry=mergeGeometries(geometries,false);
  geometries.forEach(g=>g.dispose());
  geometry.computeBoundingBox();geometry.computeBoundingSphere();return {color,geometry};
 });
}
export const mooseBody=merged([
 oval(MOOSE_COAT,[0,1.04,.12],[.35,.37,.69],.04),
 oval(MOOSE_SHOULDER,[0,1.18,-.39],[.36,.48,.39],.16),
 oval("#58412d",[0,1.055,.55],[.30,.31,.32],-.10),
 oval(MOOSE_SHOULDER,[0,1.02,-.55],[.27,.31,.25],.15),
 oval("#4a3426",[0,1.38,-.54],[.29,.47,.31],-.55),
 // The throat bell (dewlap) is characteristic of a bull moose.
 oval("#3f2d22",[0,1.12,-.81],[.095,.24,.105],-.22),
 // The short tail stub barely extends beyond the rump.
 oval("#3d2d22",[0,1.10,.865],[.085,.11,.085],-.38)
]);
// Cross-section loft: a continuous moose head instead of a stack of spheres.
function headLoft():Part{
 const sections=[
  [.22,.12,.012,.014],[.17,.12,.135,.16],[.065,.11,.203,.23],
  [-.11,.095,.218,.23],[-.245,.055,.194,.20],[-.36,-.015,.161,.165],
  [-.49,-.074,.162,.155],[-.62,-.104,.176,.154],[-.73,-.112,.16,.14],
  [-.80,-.115,.119,.108],[-.835,-.12,.012,.012]
 ];
 const pos:number[]=[],indices:number[]=[],segments=28,rings=(sections.length-1)*4+1;
 const interpolate=(a:number,b:number,c:number,d:number,t:number)=>.5*((2*b)+(-a+c)*t+(2*a-5*b+4*c-d)*t*t+(-a+3*b-3*c+d)*t*t*t);
 for(let r=0;r<rings;r++){
  const k=Math.min(sections.length-2,Math.floor(r/4)),t=r/4-k;
  const [z,y,w,h]=sections[k].map((_,i)=>interpolate(sections[Math.max(0,k-1)][i],sections[k][i],sections[k+1][i],sections[Math.min(sections.length-1,k+2)][i],t));
  for(let j=0;j<segments;j++){
   const a=j*Math.PI*2/segments;pos.push(Math.cos(a)*w,y+Math.sin(a)*h,z);
   if(r<rings-1){const i=r*segments+j,jj=r*segments+(j+1)%segments;indices.push(i,i+segments,jj,jj,i+segments,jj+segments);}
  }
 }
 const rear=pos.length/3;pos.push(0,.12,.22);const nose=pos.length/3;pos.push(0,-.12,-.835);
 for(let j=0;j<segments;j++){const next=(j+1)%segments,last=(rings-1)*segments;indices.push(rear,j,next,nose,last+next,last+j);}
 const geometry=new BufferGeometry();geometry.setAttribute("position",new Float32BufferAttribute(pos,3));geometry.setIndex(indices);geometry.setAttribute("uv",new Float32BufferAttribute(new Float32Array(pos.length/3*2),2));geometry.computeVertexNormals();
 return {geometry,color:"#5b4130"};
}
export const mooseHead=merged([
 headLoft(),
 oval("#453429",[0,-.13,-.735],[.131,.104,.10],-.10),
 oval("#4d3728",[0,-.192,-.52],[.13,.066,.19],-.04),
 ...[-1,1].flatMap(side=>[
  oval("#443125",[side*.178,.101,-.20],[.036,.061,.067]),
  oval("#251c17",[side*.202,.105,-.224],[.019,.026,.030]),
  oval("#b6a38b",[side*.218,.114,-.236],[.004,.006,.006]),
  oval("#261e18",[side*.12,-.075,-.794],[.025,.018,.015]),
  tapered(MOOSE_ANTLER,[side*.14,.255,-.012],[side*.31,.30,.015],.075,.065)
 ])
]);
export const mooseEar=merged([
 oval("#614731",[0,.143,0],[.075,.19,.052],.08),
 oval("#9e8971",[0,.153,-.032],[.052,.145,.023],.08)
]);
// Rigid upper legs with sculpted hocks, independent lower leg and hooves.
export function makeMooseLeg(front:boolean){
 const upperLength=front?.48:.44,lowerLength=front?.42:.46;
 const jointZ=front?-.022:.09;
 const top=merged([
  oval(front?"#4f3826":"#59412e",[0,-.10,front?0:.04],[front?.118:.157,.29,front?.135:.175],front?0:-.22),
  tapered("#68543d",[0,-.13,0],[0,-upperLength,jointZ],.083,.047),
  oval(MOOSE_LEG,[0,-upperLength,jointZ],[.060,.08,.058])
 ]);
 const bottom=merged([
  tapered(MOOSE_LEG,[0,0,0],[0,-lowerLength+.06,-.025],.047,.034),
  oval("#77654f",[0,-lowerLength+.07,-.025],[.045,.055,.045]),
  ...[-1,1].map(s=>oval("#302a22",[s*.028,-lowerLength+.035,-.05],[.027,.045,.075],-.10))
 ]);
 return {top,bottom,upperLength,lowerLength,jointZ};
}
export const mooseFrontLeg=makeMooseLeg(true),mooseRearLeg=makeMooseLeg(false);
export const mooseAntler=makeMooseAntlerGeometry();
export function mooseGait(time:number,speed:number,index:number){
 const stride=Math.min(1,Math.max(0,speed/1.6));
 if(stride===0)return {hip:0,knee:0};
 // Slow ungulate walk: four separate footfalls, diagonals offset.
 const phase=time*5.8+[0,Math.PI*1.1,Math.PI,Math.PI*.1][index];
 return {hip:Math.sin(phase)*.34*stride,knee:Math.max(0,Math.sin(phase-.6))*.40*stride};
}
