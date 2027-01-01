import {currentActivatedPlayerId} from "@/lib/playerAuth";
import {getPlayerInventory,collectInventoryItem,getNewChallengeBadges} from "@/lib/playerDatabase";
import {inventoryAttempt,inventoryToolMatches,INVENTORY_RATE_WINDOW_SECONDS} from "@/lib/playerInventory";
import {residentialPilotEnabled} from "@/data/residentialPreview";
import {playerSignupsOpen} from "@/lib/playerSignupPolicy";
export const runtime="nodejs";
export const dynamic="force-dynamic";
const headers={"Cache-Control":"private, no-store","X-Content-Type-Options":"nosniff"};
const reply=(value:unknown,status=200)=>Response.json(value,{status,headers});
export async function GET(){
  try{
    const id=await currentActivatedPlayerId();
    if(!id)return reply({error:"Sign in to collect items."},401);
    return reply({items:await getPlayerInventory(id),caveTestEnabled:!playerSignupsOpen(),residentialTestEnabled:residentialPilotEnabled()&&!playerSignupsOpen()});
  }catch{console.error("Player inventory read failed.");return reply({error:"Inventory temporarily unavailable."},503);}
}
export async function POST(request:Request){
  if(request.headers.get("origin")!==new URL(request.url).origin)return reply({error:"Invalid request origin."},403);
  if(!request.headers.get("content-type")?.startsWith("application/json"))return reply({error:"Invalid request."},415);
  if(Number(request.headers.get("content-length"))>1024)return reply({error:"Invalid item."},413);
  try{
    const id=await currentActivatedPlayerId();
    if(!id)return reply({error:"Sign in to collect items."},401);
    const body=await request.json().catch(()=>null);
    const attempt=inventoryAttempt(body);
    if(!attempt)return reply({error:"Item unavailable or invalid tool attempt."},400);
    const {item,character,side}=attempt;
    if(item.kind==="residential"&&(!residentialPilotEnabled()||playerSignupsOpen()))return reply({error:"Residential pilot unavailable."},403);
    // Even with an incorrect tool, report an existing discovery on this account.
    // This branch is read-only, so an incorrect combination can never award an item.
    if(!inventoryToolMatches(item,character,side)){
      const items=await getPlayerInventory(id);
      if(items.some(entry=>entry.key===item.key))return reply({collected:false,pointsAwarded:0,items});
      return reply({error:"That character and tool combination doesn’t work. Try another.",code:"WRONG_TOOL"},400);
    }
    const status=await collectInventoryItem(id,item.key);
    if(status==="unavailable")return reply({error:"Account unavailable."},404);
    if(status==="rate-limited")return Response.json({error:"Collecting too quickly. Please wait a moment."},{status:429,headers:{...headers,"Retry-After":String(INVENTORY_RATE_WINDOW_SECONDS)}});
    const items=await getPlayerInventory(id);
    const collected=status==="collected";
    const pointsAwarded=collected?items.find(entry=>entry.key===item.key)?.pointsAwarded:0;
    if(collected&&(!Number.isSafeInteger(pointsAwarded)||!pointsAwarded))throw new Error("Missing collection credit");
    const badges=collected?await getNewChallengeBadges(id,item.source):[];
    return reply({collected,pointsAwarded,items,badges});
  }catch{console.error("Player inventory collection failed.");return reply({error:"Could not save item. Try again."},503);}
}
