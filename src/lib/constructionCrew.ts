// The three unfinished-house workers have independent looping job routes.
// Local site coordinates match the existing wall, lumber stack and cement mixer.
export type CrewJob="hammer"|"boards"|"mixer";
export const constructionCrew=[
 {job:"hammer",name:"Hank the Hammer",hat:"#d34238",vest:"#f9a52a",skin:"#d2a181",hair:"#6c4b35",shirt:"#4a585d",jokes:[
   "Don't blame me, the boss is hungover today.",
   "Measure twice, cut once. The boss measures once and orders twice.",
   "I'm hammering the same nail until somebody pays me."
 ]},
 {job:"boards",name:"Bill the Board Guy",hat:"#397ec0",vest:"#f7a32c",skin:"#b9805f",hair:"#382b25",shirt:"#364d66",jokes:[
   "It's not my fault. They didn't pay us for last week's work.",
   "This is the last board. After that, we're building with thoughts and prayers.",
   "I was told to carry the lumber, not the entire company."
 ]},
 {job:"mixer",name:"Murray the Mixer",hat:"#f4d23b",vest:"#c0e346",skin:"#e0b294",hair:"#655c53",shirt:"#56564f",jokes:[
   "The cement mixer is the only thing here going anywhere.",
   "The boss said concrete plans. Apparently he meant theoretical concrete.",
   "We're mixing concrete, not miracles. You want a roof, talk to the accountant."
 ]}
] as const;
export type CrewMember=(typeof constructionCrew)[number];
export type CrewPose={x:number;z:number;yaw:number;walking:boolean;activity:"hammer"|"lift"|"carry"|"drop"|"mix"|"walk";board:number;motion:number};
const mix=(a:number,b:number,p:number)=>a+(b-a)*p;
function walk(ax:number,az:number,bx:number,bz:number,p:number,activity:CrewPose["activity"]="walk"):CrewPose{
 return {x:mix(ax,bx,p),z:mix(az,bz,p),yaw:Math.atan2(bx-ax,bz-az),walking:true,activity,board:activity==="carry"?1:-1,motion:p};
}
export function constructionPose(job:CrewJob,time:number):CrewPose{
 if(job==="hammer"){
   const t=time%13;
   if(t<5)return {x:-2.1,z:2.12,yaw:Math.PI,walking:false,activity:"hammer",board:-1,motion:t};
   if(t<7)return walk(-2.1,2.12,.50,2.12,(t-5)/2);
   if(t<11)return {x:.50,z:2.12,yaw:Math.PI,walking:false,activity:"hammer",board:-1,motion:t-7};
   return walk(.50,2.12,-2.1,2.12,(t-11)/2);
 }
 if(job==="boards"){
   const t=time%14;
   if(t<3)return {x:6.55,z:.10,yaw:Math.atan2(5.8-6.55,-1.4-.1),walking:false,activity:"lift",board:t/3,motion:t/3};
   if(t<6.5)return walk(6.55,.1,3.85,.75,(t-3)/3.5,"carry");
   if(t<9)return {x:3.85,z:.75,yaw:-Math.PI/2,walking:false,activity:"drop",board:1-(t-6.5)/2.5,motion:(t-6.5)/2.5};
   if(t<12)return walk(3.85,.75,6.55,.1,(t-9)/3);
   return {x:6.55,z:.1,yaw:Math.atan2(5.8-6.55,-1.4-.1),walking:false,activity:"walk",board:-1,motion:0};
 }
 const t=time%15;
 if(t<6)return {x:6.65,z:3.55,yaw:Math.atan2(5.3-6.65,2.9-3.55),walking:false,activity:"mix",board:-1,motion:t};
 if(t<8.5)return walk(6.65,3.55,6.65,2,(t-6)/2.5);
 if(t<12)return {x:6.65,z:2,yaw:Math.atan2(5.3-6.65,2.9-2),walking:false,activity:"mix",board:-1,motion:t-8.5};
 return walk(6.65,2,6.65,3.55,(t-12)/3);
}
/** Dialogue follows the closest person, with a leave-radius hysteresis to
 * avoid repeatedly showing a different joke while standing in one spot. */
export function constructionConversation(positions:readonly {x:number;z:number}[],active:number|null,x:number,z:number){
 const distance=(i:number)=>Math.hypot(positions[i].x-x,positions[i].z-z);
 if(active!==null&&distance(active)<=3.25)return active;
 let nearest:number|null=null,d=2.45;
 for(let i=0;i<positions.length;i++){const howFar=distance(i);if(howFar<d){nearest=i;d=howFar;}}
 return nearest;
}

