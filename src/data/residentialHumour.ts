// Unique jokes by property and door. Each side shuffles independently.
export type HouseDoorSide="entrance"|"exit";
export const residentialHumour:Record<number,Record<HouseDoorSide,readonly (readonly string[])[]>>={
  1:{entrance:[["Mind the crows.","They've seen","your pockets."],["Welcome!","The crows are","the landlords."],["Knock twice.","The crows","knock back."]],exit:[["Count your","shiny things.","The crows did."],["Thanks for","visiting our","bird committee."],["No feathers?","You've done","very well."]]},
  2:{entrance:[["Welcome to","Don's Mess.","Mind the mess."],["Don cleaned","last Tuesday.","In 1987."],["Come on in.","Even the dust","pays rent."]],exit:[["If you found","the floor,","tell Don."],["Thanks for","not judging","the furniture."],["Don't worry.","The mess will","be here tomorrow."]]},
  3:{entrance:[["Billy's kids","are quiet.","Be suspicious."],["Watch your step.","Toys have","right of way."],["Welcome!","Billy's hiding","from the kids."]],exit:[["If a kid","followed you,","bring it back."],["Congratulations.","You survived","playtime."],["Next time,","bring Billy","some earplugs."]]},
};
const bags=new Map<string,number[]>(),last=new Map<string,number>();
export function nextResidentialJoke(lot:number,side:HouseDoorSide,random=Math.random):readonly string[]{
  const choices=residentialHumour[lot]?.[side];if(!choices?.length)return [];
  const key=lot+":"+side;let bag=bags.get(key);
  if(!bag?.length){bag=choices.map((_,i)=>i);for(let i=bag.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[bag[i],bag[j]]=[bag[j],bag[i]];}
    if(bag.length>1&&bag[bag.length-1]===last.get(key)){[bag[0],bag[bag.length-1]]=[bag[bag.length-1],bag[0]];}bags.set(key,bag);}
  const choice=bag.pop()!;last.set(key,choice);return choices[choice];
}
