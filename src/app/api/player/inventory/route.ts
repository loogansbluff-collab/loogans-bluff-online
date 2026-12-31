import {currentActivatedPlayerId} from "@/lib/playerAuth";
import {getPlayerInventory,collectInventoryTestItem} from "@/lib/playerDatabase";
import {validInventoryClaim,INVENTORY_TEST_ITEM} from "@/lib/playerInventory";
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
    if(!validInventoryClaim(body))return reply({error:"This item is not available."},400);
    const collected=await collectInventoryTestItem(id);
    const items=await getPlayerInventory(id);
    if(!items.some(item=>item.key===INVENTORY_TEST_ITEM.key))return reply({error:"Account unavailable."},404);
    return reply({collected,items});
  }catch{console.error("Player inventory collection failed.");return reply({error:"Could not save item. Try again."},503);}
}
