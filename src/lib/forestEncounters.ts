import { ENCHANTED_GROVE_Z, ENCHANTED_START_Z, GOBLIN_HIDEOUT_Z, forestSite, forestPropBlocked, onSouthAdventure } from "./southAdventure";
export const FOREST_BOUNCE_SECONDS=.38;
export const FOREST_READ_SECONDS=5;
export const FOREST_BUMP_COOLDOWN=FOREST_BOUNCE_SECONDS+FOREST_READ_SECONDS+.7;
export type DwellerId=0|1|2|3|4;
export type ForestGoodId="goblin-charm"|"goblin-token"|"goblin-relic";
export const forestGoods=[
  {id:"goblin-charm",name:"Goblin charm",...forestSite(ENCHANTED_START_Z+38,-.65)},
  {id:"goblin-token",name:"Goblin trinket",...forestSite(ENCHANTED_GROVE_Z-7,-.7)},
  {id:"goblin-relic",name:"Goblin relic",...forestSite(GOBLIN_HIDEOUT_Z+10,.8)},
] as const;
export const dwellerProfiles={
  0:{name:"Crag the Gnome",kind:"gnome",steals:false,radius:.76},
  1:{name:"Grub the Goblin",kind:"goblin",steals:true,radius:.79},
  2:{name:"Thorn the Elf",kind:"elf",steals:false,radius:.76},
  3:{name:"Snatch the Goblin",kind:"goblin",steals:true,radius:.8},
  4:{name:"Moss the Troll",kind:"troll",steals:true,radius:.94},
} as const;
export function forestBumpLine(id:DwellerId,character:string,stolen:ForestGoodId|null){
  const name=character.charAt(0).toUpperCase()+character.slice(1);
  const item=forestGoods.find(p=>p.id===stolen)?.name;
  switch(id){
    case 0:return `Watch where you're going, ${name}! I'm a gnome, not a stepping stone.`;
    case 1:return item?`Thanks for the bump, ${name}. I've stolen your ${item}!`:`Thanks for the bump, ${name}. Empty pockets? What a disappointment.`;
    case 2:return `How dare you tread my path, ${name}? Even a tree has better manners!`;
    case 3:return item?`Clumsy boots, ${name}! Your ${item} looks better in my pockets.`:`Clumsy boots, ${name}! Not a single goblin good to steal. Pathetic.`;
    case 4:return item?`You bumped the wrong troll, ${name}. Your ${item} is my toll!`:`You bumped the wrong troll, ${name}. Next time bring something worth stealing!`;
  }
}
type Impact={playerX:number;playerZ:number};
type Contact={x:number;z:number;active:boolean;latched:boolean;nextAt:number;impact:Impact|null};
const contacts=new Map<DwellerId,Contact>();
export function updateForestDweller(id:DwellerId,x:number,z:number,active:boolean,playerX:number,playerZ:number,now:number,reading=false){
  let c=contacts.get(id);
  if(!c){c={x,z,active,latched:false,nextAt:0,impact:null};contacts.set(id,c);}
  c.x=x;c.z=z;c.active=active;
  if(!active){c.latched=false;c.impact=null;return;}
  if(reading){c.latched=true;c.nextAt=Math.max(c.nextAt,now+.7);return;}
  if(now>=c.nextAt&&Math.hypot(playerX-x,playerZ-z)>dwellerProfiles[id].radius+.6)c.latched=false;
}
export function removeForestDweller(id:DwellerId){contacts.delete(id);}
export function takeForestBump(id:DwellerId){
  const c=contacts.get(id),impact=c?.impact??null;
  if(c)c.impact=null;return impact;
}
// Target the attempted step, not just nearby players or an idle player whom
// a creature patrol happens to approach. Allow movement away from an NPC.
export function forestBumpAttempt(x:number,z:number,nx:number,nz:number,now:number){
  if(z<ENCHANTED_START_Z-10||Math.abs(x+125)>70||Math.hypot(nx-x,nz-z)<1e-6)return {blocked:false,fresh:false};
  for(const [id,c] of contacts){
    if(!c.active)continue;
    const before=Math.hypot(x-c.x,z-c.z),after=Math.hypot(nx-c.x,nz-c.z);
    if(after>dwellerProfiles[id].radius||after>=before-1e-6)continue;
    const fresh=!c.latched&&now>=c.nextAt;
    if(fresh){c.latched=true;c.nextAt=now+FOREST_BUMP_COOLDOWN;c.impact={playerX:x,playerZ:z};}
    return {blocked:true,fresh};
  }
  return {blocked:false,fresh:false};
}
export function chooseForestRecoil(x:number,z:number,playerX:number,playerZ:number){
  const a=Math.atan2(z-playerZ,x-playerX);
  // Prefer backward, then diagonally away; keep the entire movement on the
  // surveyed trail and out of the cauldron, pool and witch.
  for(const angle of [0,.65,-.65,1.2,-1.2,1.57,-1.57]){
    const dx=Math.cos(a+angle),dz=Math.sin(a+angle);
    for(const d of [.95,.7,.45,.24]){
      let ok=true;
      for(let i=1;i<=5;i++){
        const px=x+dx*d*i/5,pz=z+dz*d*i/5;
        if(!onSouthAdventure(px,pz)||forestPropBlocked(px,pz)){ok=false;break;}
      }
      if(ok)return {x:dx*d,z:dz*d};
    }
  }
  return {x:0,z:0};
}
