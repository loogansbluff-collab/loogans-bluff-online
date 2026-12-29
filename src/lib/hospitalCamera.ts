// Detailed walking-camera geometry for the hospital. Aircraft keep their
// original solid-building collision box; pedestrian restrictions are never
// used to obstruct the rendering camera.
import { HOSPITAL_X,HOSPITAL_Z,HOSPITAL_ROOF_Y,HOSPITAL_ROOF_LIFT,HOSPITAL_ELEVATOR_X,HOSPITAL_ELEVATOR_FRONT,hospitalWalls,hospitalDesk,airAmbulanceBillboard,hospitalPilotPosition } from "./hospitalInterior";
import { HOSPITAL_WALK_PROFILE,HOSPITAL_ROOF_PROFILE,HOSPITAL_APPROACH_PROFILE,OUTDOOR_WALK_PROFILE } from "./thirdPersonCamera";

type Box={x:number;z:number;w:number;d:number;low:number;high:number};
const box=(x:number,z:number,w:number,d:number,low:number,high:number):Box=>({x,z,w,d,low,high});
const roof=HOSPITAL_ROOF_Y,e=HOSPITAL_ROOF_LIFT;
const staticBoxes:Box[]=[
  ...hospitalWalls.map(w=>({...w,low:.08,high:4.04})),
  box(0,0,32.3,18.27,3.96,roof),
  box(hospitalDesk.x,hospitalDesk.z,hospitalDesk.w+.18,hospitalDesk.d+.16,0,1.31),
  box(hospitalDesk.x+1.15,3.95,.55,.12,1.3,1.72),
  box(-10.5,5.6,3.03,.72,0,1.21),
  // Signs suspended over the hospital walkways.
  box(0,1.87,5.1,.065,3.02,3.51),
  box(0,-2.76,5.2,.065,2.99,3.57),
  box(0,9.05,6.18,.26,3.68,3.88),
  box(HOSPITAL_ELEVATOR_X,HOSPITAL_ELEVATOR_FRONT,2.55,.26,2.56,2.76),
  // Rooftop staff elevator and open-sided emergency elevator.
  box(-14.2,-6.57,2.28,3.12,roof,roof+3.57),
  box(e.x-HOSPITAL_X-1.04,e.z-HOSPITAL_Z,.2,3.05,roof,roof+3.5),
  ...[-1,1].map(s=>box(e.x-HOSPITAL_X,e.z-HOSPITAL_Z+s*1.43,2.2,.19,roof,roof+3.5)),
  box(e.x-HOSPITAL_X,e.z-HOSPITAL_Z,2.28,3.12,roof+3.45,roof+3.57),
  box(e.front-HOSPITAL_X,e.z-HOSPITAL_Z,.26,2.55,roof+2.48,roof+2.76),
  box(airAmbulanceBillboard.x-HOSPITAL_X,airAmbulanceBillboard.z-HOSPITAL_Z,airAmbulanceBillboard.width,.12,roof+.625,roof+3.08),
  ...[-1,1].flatMap(s=>[box(0,s*8.84,31.7,.09,roof,roof+1.18),box(s*15.84,0,.09,17.68,roof,roof+1.18)]),
];
const doors=[
  {x:0,z:9.05,w:5.9,h:3.6,base:.08,radius:5.6,roof:false},
  {x:HOSPITAL_ELEVATOR_X,z:HOSPITAL_ELEVATOR_FRONT+.03,w:2.27,h:2.48,base:.08,radius:3.5,roof:false},
  {x:e.front-HOSPITAL_X,z:e.z-HOSPITAL_Z,w:2.27,h:2.48,base:roof,radius:3.5,roof:true},
];
function overlaps(b:Box,x:number,z:number,r:number,low:number,high:number){
  return low<=b.high&&high>=b.low&&Math.hypot(Math.max(0,Math.abs(x-b.x)-b.w/2),Math.max(0,Math.abs(z-b.z)-b.d/2))<=r;
}
export function hospitalCameraProfile(x:number,y:number,z:number){
  const a=Math.abs(x-HOSPITAL_X),b=z-HOSPITAL_Z;
  if(a<=16.4&&b>=-9.4&&b<=9.65){
    if(y>roof)return HOSPITAL_ROOF_PROFILE;
    if(y<4)return HOSPITAL_WALK_PROFILE;
  }
  // Keep compact collision recovery active across the entire approach and
  // beyond one normal camera boom from the hospital shell. Turning away
  // from a closed service door must not cross into the outdoor fallback.
  if(y<4&&a<=22.7&&b>=-15.7&&b<=18.7)return HOSPITAL_APPROACH_PROFILE;
  return OUTDOOR_WALK_PROFILE;
}
export function hospitalCameraBlocked(x:number,z:number,r:number,low:number,high:number,eyeX:number,eyeY:number,eyeZ:number,aircraftParked:boolean){
  const a=x-HOSPITAL_X,b=z-HOSPITAL_Z;
  if(Math.abs(a)>19||Math.abs(b)>12)return false;
  if(staticBoxes.some(v=>overlaps(v,a,b,r,low,high)))return true;
  // Same eye-trigger distances as the independently animated sliding doors.
  // Treat closed panels as camera obstacles, leaving the open passage clear.
  for(const d of doors){
    const onLevel=d.roof?eyeY>12:eyeY<5.5;
    const open=onLevel&&Math.hypot(eyeX-HOSPITAL_X-d.x,eyeZ-HOSPITAL_Z-d.z)<d.radius;
    if(!open&&overlaps(box(d.x,d.z,d.roof?.13:d.w,d.roof?d.w:.13,d.base,d.base+d.h),a,b,r,low,high))return true;
  }
  if(aircraftParked&&overlaps(box(hospitalPilotPosition.x-HOSPITAL_X,hospitalPilotPosition.z-HOSPITAL_Z,3.6,9.8,roof+.25,roof+3.1),a,b,r,low,high))return true;
  return false;
}
