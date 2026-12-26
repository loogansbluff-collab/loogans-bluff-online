// Shared hospital dimensions, walkable geometry and two-way elevator destinations.
export const HOSPITAL_X=-220,HOSPITAL_Z=-275,HOSPITAL_ROOF_Y=13.225,HOSPITAL_FLOOR_Y=.08;
export const HOSPITAL_ELEVATOR_X=-3.1,HOSPITAL_ELEVATOR_FRONT=-5.65;
export const HOSPITAL_ROOF_LIFT={x:-234.2,z:-268.43,front:-233.09};
export const HOSPITAL_GROUND_ARRIVAL={x:HOSPITAL_X+HOSPITAL_ELEVATOR_X,z:HOSPITAL_Z-3.8,yaw:Math.PI};
export const HOSPITAL_ROOF_ARRIVAL={x:-231.35,z:HOSPITAL_ROOF_LIFT.z,yaw:-Math.PI/2};
export type HospitalWall={x:number;z:number;w:number;d:number};
export const hospitalWalls:HospitalWall[]=[
 // Exterior shell, with the main doorway left open.
 {x:-9.5,z:9,w:13,d:.28},{x:9.5,z:9,w:13,d:.28},
 {x:-15.86,z:0,w:.28,d:18},{x:15.86,z:0,w:.28,d:18},{x:0,z:-8.86,w:32,d:.28},
 // Two wings, connected to central hall and each other via the cross corridor.
 {x:-9.4,z:2.0,w:12.8,d:.18},{x:9.4,z:2.0,w:12.8,d:.18},
 {x:-10.8,z:-2.2,w:10.2,d:.18},{x:10.8,z:-2.2,w:10.2,d:.18},
 // Elevator lobby and two adjacent elevator bays.
 {x:-5.7,z:-5.6,w:.20,d:6.5},{x:5.7,z:-5.6,w:.20,d:6.5},
 {x:0,z:-7.4,w:.22,d:3.0},
 {x:-5.0,z:-5.65,w:1.3,d:.22},{x:-1.05,z:-5.65,w:1.9,d:.22},
 {x:3.0,z:-5.65,w:5.3,d:.22}, // locked basement cabin
];
export const hospitalDesk={x:7,z:4.1,w:5.2,d:1.15};
const inRect=(x:number,z:number,a:HospitalWall,pad=0)=>Math.abs(x-a.x)<a.w/2+pad&&Math.abs(z-a.z)<a.d/2+pad;
export function hospitalGroundSurface(x:number,z:number):boolean|null{
 const a=x-HOSPITAL_X,b=z-HOSPITAL_Z;
 // The outside street and existing approaches retain their original rules.
 if(Math.abs(a)>16.4||b< -9.4||b>9.65)return null;
 if(b>=8.55&&Math.abs(a)>2.55)return false;
 if(Math.abs(a)>15.48||b< -8.48)return false;
 if(hospitalWalls.some(w=>inRect(a,b,w,.36)))return false;
 if(inRect(a,b,hospitalDesk,.40))return false;
 if(inRect(a,b,{x:-10.5,z:5.75,w:3.03,d:.72},.36))return false;
 // The space behind reception is staff-only; both ends remain visible.
 if(a>4.0&&a<10.0&&b>2.12&&b<3.66)return false;
 // Do not enter the unfinished rooms behind the cross-hall ends.
 if(b< -2.2&&Math.abs(a)>5.35)return false;
 if(b< -5.65&&a>0)return false;
 return true;
}
export function hospitalGroundHeight(x:number,z:number){
 return hospitalGroundSurface(x,z)===true&&z<=HOSPITAL_Z+9.1?HOSPITAL_FLOOR_Y:0;
}
export function hospitalGroundLiftTrigger(x:number,z:number){
 return Math.abs(x-(HOSPITAL_X+HOSPITAL_ELEVATOR_X))<.92&&z<HOSPITAL_Z-6.18&&z>HOSPITAL_Z-7.9;
}
export const airAmbulanceBillboard={x:-207.35,z:-282.65,width:4.4,height:2.45};
// Board from the external step on the pilot side, before the solid aircraft body.
export const hospitalPilotPosition={x:-210.45,z:-274.6,yaw:0};
export function hospitalPilotExit(){
 return {x:hospitalPilotPosition.x+2.65,z:hospitalPilotPosition.z+1.55*1.12,yaw:Math.PI/2};
}
export function hospitalPilotBoarding(x:number,z:number,dx:number){
 const a=hospitalPilotPosition;
 return x-a.x>=1.98&&x-a.x<=3.25&&Math.abs(z-a.z-1.55*1.12)<1.0&&dx<-.003;
}
export function hospitalRoofWalk(x:number,z:number,aircraftParked=true){
 if(Math.abs(x-HOSPITAL_X)>15.55||Math.abs(z-HOSPITAL_Z)>8.5)return false;
 const e=HOSPITAL_ROOF_LIFT;
 const sign=airAmbulanceBillboard;
 if(Math.abs(x-sign.x)<sign.width/2+.32&&Math.abs(z-sign.z)<.40)return false;
 // Two roof housings; only the emergency cabin has an open east-facing entry.
 if(Math.abs(z+281.57)<1.88&&Math.abs(x+234.2)<1.44)return false;
 if(Math.abs(z-e.z)<1.86&&x<e.front+.34){
   if(x<e.x-.70||Math.abs(z-e.z)>.90)return false;
 }
 // Helicopter remains parked, with clearance to walk around its body.
 if(aircraftParked&&Math.abs(x+210.45)<2.0&&Math.abs(z+274.6)<5.4)return false;
 return true;
}
export function hospitalRoofLiftTrigger(x:number,z:number){
 const e=HOSPITAL_ROOF_LIFT;
 return Math.abs(z-e.z)<.76&&x<e.front-.42&&x>e.x-.7;
}
