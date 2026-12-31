import {currentActivatedPlayerId} from "@/lib/playerAuth";
import {getPlayerInventory,collectInventoryItem} from "@/lib/playerDatabase";
import {validInventoryClaim,INVENTORY_RATE_WINDOW_SECONDS} from "@/lib/playerInventory";
export const runtime="nodejs";
export const dynamic="force-dynamic";
const headers={"Cache-Control":"private, no-store","X-Content-Type-Options":"nosniff"};
const reply=(value:unknown,status=200)=>Response.json(value,{status,headers});
export async function GET(){
  try{
    const id=await currentActivatedPlayerId();
    if(!id)return reply({error:"Sign in to collect items."},401);
    return reply({items:await getPlayerInventory(id)});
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
    const item=validInventoryClaim(body);
    if(!item)return reply({error:"Item unavailable or incorrect character and tool combination."},400);
    const status=await collectInventoryItem(id,item.key);
    if(status==="unavailable")return reply({error:"Account unavailable."},404);
    if(status==="rate-limited")return Response.json({error:"Collecting too quickly. Please wait a moment."},{status:429,headers:{...headers,"Retry-After":String(INVENTORY_RATE_WINDOW_SECONDS)}});
    const items=await getPlayerInventory(id);
    return reply({collected:status==="collected",items});
  }catch{console.error("Player inventory collection failed.");return reply({error:"Could not save item. Try again."},503);}
}
